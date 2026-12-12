// YouTube Shorts con la YouTube Data API v3: OAuth (se guarda el refresh token) y subida reanudable.
import fs from "node:fs";
import { ErrorRed, pedir } from "./http";

const AMBITOS = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"];

function cliente() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secreto = process.env.GOOGLE_CLIENT_SECRET;
  if (!id || !secreto) throw new ErrorRed("Faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET");
  return { id, secreto };
}

export function urlAutorizacionYoutube(redirect: string, estado: string): string {
  const q = new URLSearchParams({
    client_id: cliente().id,
    redirect_uri: redirect,
    response_type: "code",
    scope: AMBITOS.join(" "),
    access_type: "offline",
    prompt: "consent", // para que siempre devuelva refresh token
    include_granted_scopes: "true",
    state: estado,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

type Token = { access_token: string; refresh_token?: string };
const token = (params: Record<string, string>) =>
  pedir<Token>("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: cliente().id, client_secret: cliente().secreto, ...params }) }, "Google");

export async function canjearYoutube(code: string, redirect: string): Promise<{ refresh: string; canal: string }> {
  const t = await token({ code, redirect_uri: redirect, grant_type: "authorization_code" });
  if (!t.refresh_token) throw new ErrorRed("Google no devolvió refresh token: quita el acceso de altofalante en tu cuenta de Google y vuelve a conectar");
  const canales = await pedir<{ items?: { snippet: { title: string } }[] }>(
    "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
    { headers: { Authorization: `Bearer ${t.access_token}` } },
    "YouTube",
  );
  return { refresh: t.refresh_token, canal: canales.items?.[0]?.snippet.title ?? "(sin canal)" };
}

/** Sube un Short (vídeo vertical de menos de 3 min). Devuelve enlace y privacidad con la que quedó */
export async function subirShort(refresh: string, fichero: string, titulo: string, descripcion: string, etiquetas: string[]): Promise<{ enlace: string; privacidad: string }> {
  const { access_token } = await token({ refresh_token: refresh, grant_type: "refresh_token" });
  const datos = fs.readFileSync(fichero);
  const inicio = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Length": String(datos.length),
      "X-Upload-Content-Type": "video/mp4",
    },
    body: JSON.stringify({
      snippet: { title: titulo, description: descripcion, tags: etiquetas, categoryId: "19", defaultLanguage: "es" }, // 19: Viajes y eventos
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true },
    }),
  });
  const destino = inicio.headers.get("location");
  if (!inicio.ok || !destino) throw new ErrorRed(`YouTube: HTTP ${inicio.status} ${(await inicio.text()).slice(0, 300)}`);
  const video = await pedir<{ id: string; status?: { privacyStatus?: string } }>(
    destino,
    { method: "PUT", headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "video/mp4" }, body: new Uint8Array(datos), signal: AbortSignal.timeout(600_000) },
    "YouTube (subida)",
  );
  return { enlace: `https://youtube.com/shorts/${video.id}`, privacidad: video.status?.privacyStatus ?? "?" };
}
