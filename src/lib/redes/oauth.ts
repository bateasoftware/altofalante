// Conectar YouTube y TikTok desde el panel: /admin/redes/<red> manda a la red con un `state` aleatorio (en una cookie)
// y la red vuelve a la misma dirección con `code`; se canjea por los tokens y se guardan en el almacén.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { autorizado } from "../admin/sesion";
import { SITIO } from "../sitio";

/** Dirección de vuelta: tiene que coincidir con la registrada en Google y en TikTok */
export const redireccion = (red: "youtube" | "tiktok") => `${SITIO.url.replace(/\/$/, "")}/admin/redes/${red}`;

export async function flujoOAuth(
  req: Request,
  red: "youtube" | "tiktok",
  urlAutorizacion: (redirect: string, estado: string) => string,
  canjear: (code: string, redirect: string) => Promise<void>,
): Promise<Response> {
  const panel = (q: string) => NextResponse.redirect(new URL(`/admin/redes?${q}`, req.url));
  if (!(await autorizado())) return NextResponse.redirect(new URL("/admin/entrar", req.url));
  const q = new URL(req.url).searchParams;
  const galleta = `axenda_oauth_${red}`;
  const almacenGalletas = await cookies();
  if (q.get("error")) return panel(`error=${encodeURIComponent(`${red}: ${q.get("error_description") ?? q.get("error")}`)}`);
  const code = q.get("code");
  try {
    if (!code) {
      const estado = randomBytes(16).toString("hex");
      almacenGalletas.set(galleta, estado, { httpOnly: true, secure: true, sameSite: "lax", path: `/admin/redes/${red}`, maxAge: 600 });
      return NextResponse.redirect(urlAutorizacion(redireccion(red), estado));
    }
    const esperado = almacenGalletas.get(galleta)?.value ?? "";
    const dado = q.get("state") ?? "";
    if (!esperado || esperado.length !== dado.length || !timingSafeEqual(Buffer.from(esperado), Buffer.from(dado)))
      return panel(`error=${encodeURIComponent(`${red}: la conexión caducó, vuelve a intentarlo`)}`);
    almacenGalletas.delete(galleta);
    await canjear(code, redireccion(red));
    return panel(`ok=${red}`);
  } catch (err) {
    return panel(`error=${encodeURIComponent((err as Error).message)}`);
  }
}
