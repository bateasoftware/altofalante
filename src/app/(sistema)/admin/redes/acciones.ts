"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirAdmin } from "@/lib/admin/sesion";
import { conectarMeta } from "@/lib/redes/meta";
import { ConfigSchema, guardarConexion, guardarConfig, IDS_TAREAS, leerConfig, REDES, type Conexiones } from "@/lib/redes/estado";

const volver = (q: string) => redirect(`/admin/redes?${q}`);

/** Interruptor, pausa, idioma y qué tareas y redes se publican */
export async function guardarAjustesRedes(f: FormData): Promise<void> {
  await exigirAdmin();
  const actual = await leerConfig();
  const pausa = String(f.get("pausaHasta") ?? "");
  await guardarConfig(
    ConfigSchema.parse({
      ...actual,
      activo: f.get("activo") === "on",
      pausaHasta: /^\d{4}-\d{2}-\d{2}$/.test(pausa) ? pausa : undefined,
      lang: f.get("lang") === "es" ? "es" : "gl",
      tareas: Object.fromEntries(IDS_TAREAS.map((t) => [t, f.get(`tarea-${t}`) === "on"])),
      redes: Object.fromEntries(REDES.map((r) => [r, f.get(`red-${r}`) === "on"])),
    }),
  );
  revalidatePath("/admin/redes");
  volver("ok=ajustes");
}

/** Instagram y Facebook: con el token del Explorador de la Graph API se guarda el de la página (no caduca) */
export async function conectarMetaAccion(f: FormData): Promise<void> {
  await exigirAdmin();
  const token = String(f.get("token") ?? "").trim();
  if (!token) volver("error=" + encodeURIComponent("Pega el token del Explorador de la Graph API"));
  let error = "";
  try {
    await guardarConexion("meta", await conectarMeta(token));
  } catch (err) {
    error = (err as Error).message;
  }
  revalidatePath("/admin/redes");
  volver(error ? `error=${encodeURIComponent(error)}` : "ok=meta");
}

export async function desconectarRed(f: FormData): Promise<void> {
  await exigirAdmin();
  const red = String(f.get("red")) as keyof Conexiones;
  if (red === "meta" || red === "youtube" || red === "tiktok") await guardarConexion(red, undefined);
  revalidatePath("/admin/redes");
  volver("ok=desconectado");
}
