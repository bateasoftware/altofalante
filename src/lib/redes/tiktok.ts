// TikTok con la Content Posting API: el vídeo llega a los borradores (bandeja) de la app y la persona le pone el
// sonido y lo publica. Publicar directamente exige pasar la auditoría de TikTok y sus normas piden que alguien lo revise.
import fs from "node:fs";
import { ErrorRed, pedir } from "./http";
import type { Conexiones } from "./estado";

type TikTok = NonNullable<Conexiones["tiktok"]>;
const API = "https://open.tiktokapis.com/v2";

function cliente() {
  const key = process.env.TIKTOK_CLIENT_KEY;
  const secreto = process.env.TIKTOK_CLIENT_SECRET;
  if (!key || !secreto) throw new ErrorRed("Faltan TIKTOK_CLIENT_KEY y TIKTOK_CLIENT_SECRET");
  return { key, secreto };
}

export function urlAutorizacionTiktok(redirect: string, estado: string): string {
  const q = new URLSearchParams({ client_key: cliente().key, scope: "user.info.basic,video.upload", response_type: "code", redirect_uri: redirect, state: estado });
  return `https://www.tiktok.com/v2/auth/authorize/?${q}`;
}

type Token = { access_token: string; expires_in: number; refresh_token: string; refresh_expires_in: number };
async function token(params: Record<string, string>): Promise<Token> {
  const t = await pedir<Token & { error?: string; error_description?: string }>(
    `${API}/oauth/token/`,
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: cliente().key, client_secret: cliente().secreto, ...params }) },
    "TikTok",
  );
  if (!t.access_token) throw new ErrorRed(`TikTok: ${t.error_description || t.error || "sin token"}`);
  return t;
}
const aConexion = (t: Token, usuario: string, desde: string, ahora = Date.now()): TikTok => ({
  access: t.access_token,
  accessCaduca: ahora + t.expires_in * 1000,
  refresh: t.refresh_token,
  refreshCaduca: ahora + t.refresh_expires_in * 1000,
  usuario,
  desde,
});

export async function canjearTiktok(code: string, redirect: string): Promise<TikTok> {
  const t = await token({ code, grant_type: "authorization_code", redirect_uri: redirect });
  let usuario = "";
  try {
    const u = await pedir<{ data?: { user?: { display_name?: string } } }>(`${API}/user/info/?fields=display_name`, { headers: { Authorization: `Bearer ${t.access_token}` } }, "TikTok");
    usuario = u.data?.user?.display_name ?? "";
  } catch {
    // el nombre es solo para enseñarlo en el panel
  }
  return aConexion(t, usuario, new Date().toISOString());
}

/** Token al día: el de acceso dura unas horas; cada renovación trae un refresh nuevo (hay que guardarlo) */
export async function tiktokAlDia(c: TikTok): Promise<{ conexion: TikTok; cambiada: boolean }> {
  if (c.accessCaduca > Date.now() + 5 * 60_000) return { conexion: c, cambiada: false };
  const t = await token({ grant_type: "refresh_token", refresh_token: c.refresh });
  return { conexion: aConexion(t, c.usuario, c.desde), cambiada: true };
}

/** Envía el vídeo a los borradores de TikTok (llega una notificación a la app) */
export async function borradorTiktok(c: TikTok, fichero: string): Promise<string> {
  const datos = fs.readFileSync(fichero);
  // Hasta 64 MB va en un solo trozo (los nuestros pesan unos 15 MB)
  if (datos.length > 64 * 1024 * 1024) throw new ErrorRed("Vídeo demasiado grande para TikTok");
  const init = await pedir<{ data: { publish_id: string; upload_url: string }; error?: { code: string; message: string } }>(
    `${API}/post/publish/inbox/video/init/`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${c.access}`, "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ source_info: { source: "FILE_UPLOAD", video_size: datos.length, chunk_size: datos.length, total_chunk_count: 1 } }),
    },
    "TikTok",
  );
  if (init.error && init.error.code !== "ok") throw new ErrorRed(`TikTok: ${init.error.message || init.error.code}`);
  const r = await fetch(init.data.upload_url, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Range": `bytes 0-${datos.length - 1}/${datos.length}` },
    body: new Uint8Array(datos),
    signal: AbortSignal.timeout(600_000),
  });
  if (r.status !== 201 && !r.ok) throw new ErrorRed(`TikTok (subida): HTTP ${r.status}`);
  return init.data.publish_id;
}
