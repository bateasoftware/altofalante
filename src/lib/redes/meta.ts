// Instagram (cuenta profesional vinculada a una página de Facebook) y la página de Facebook, con la Graph API de Meta.
// Un solo token: el de la página, que no caduca si sale de un token de usuario de larga duración.
import fs from "node:fs";
import { ErrorRed, esperar, pedir } from "./http";
import type { Conexiones } from "./estado";

type Meta = NonNullable<Conexiones["meta"]>;
const VERSION = () => process.env.META_VERSION || "v24.0";
const GRAPH = () => `https://graph.facebook.com/${VERSION()}`;

async function graph<T>(ruta: string, params: Record<string, string>, metodo: "GET" | "POST" = "POST"): Promise<T> {
  const q = new URLSearchParams(params);
  return metodo === "GET"
    ? pedir<T>(`${GRAPH()}/${ruta}?${q}`, {}, "Meta")
    : pedir<T>(`${GRAPH()}/${ruta}`, { method: "POST", body: q }, "Meta");
}

/**
 * Del token de usuario que da el Explorador de la Graph API (dura una hora) a la conexión guardada: token de larga
 * duración y, con él, el de la página que tiene Instagram vinculado (ese no caduca).
 */
export async function conectarMeta(tokenCorto: string, ahora = new Date()): Promise<Meta> {
  const id = process.env.META_APP_ID;
  const secreto = process.env.META_APP_SECRET;
  if (!id || !secreto) throw new ErrorRed("Faltan META_APP_ID y META_APP_SECRET en Vercel");
  const largo = await graph<{ access_token: string }>(
    "oauth/access_token",
    { grant_type: "fb_exchange_token", client_id: id, client_secret: secreto, fb_exchange_token: tokenCorto.trim() },
    "GET",
  );
  const paginas = await graph<{ data: { id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } }[] }>(
    "me/accounts",
    { fields: "id,name,access_token,instagram_business_account{id,username}", access_token: largo.access_token },
    "GET",
  );
  const p = paginas.data.find((x) => x.instagram_business_account);
  if (!p) throw new ErrorRed("Ninguna de tus páginas de Facebook tiene una cuenta de Instagram profesional vinculada (o faltan permisos al generar el token)");
  return {
    paginaId: p.id,
    paginaNombre: p.name,
    paginaToken: p.access_token,
    igId: p.instagram_business_account!.id,
    igUsuario: p.instagram_business_account!.username ?? "",
    desde: ahora.toISOString(),
  };
}

/** Espera a que Instagram procese un contenedor (las imágenes, segundos; los vídeos, hasta minutos) */
async function listo(m: Meta, contenedor: string, maxMin = 10): Promise<void> {
  const hasta = Date.now() + maxMin * 60_000;
  for (;;) {
    const { status_code, status } = await graph<{ status_code: string; status?: string }>(contenedor, { fields: "status_code,status", access_token: m.paginaToken }, "GET");
    if (status_code === "FINISHED" || status_code === "PUBLISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new ErrorRed(`Instagram no pudo procesarlo (${status_code}${status ? `: ${status}` : ""})`);
    if (Date.now() > hasta) throw new ErrorRed("Instagram tarda demasiado en procesarlo");
    await esperar(8000);
  }
}

async function publicarContenedor(m: Meta, contenedor: string): Promise<string> {
  await listo(m, contenedor);
  const { id } = await graph<{ id: string }>(`${m.igId}/media_publish`, { creation_id: contenedor, access_token: m.paginaToken });
  try {
    const { permalink } = await graph<{ permalink?: string }>(id, { fields: "permalink", access_token: m.paginaToken }, "GET");
    return permalink ?? id;
  } catch {
    return id;
  }
}

/** Carrusel (2 a 20 imágenes JPEG con URL pública). Devuelve el enlace */
export async function carruselInstagram(m: Meta, urls: string[], texto: string): Promise<string> {
  const hijos: string[] = [];
  for (const image_url of urls.slice(0, 20)) {
    const { id } = await graph<{ id: string }>(`${m.igId}/media`, { image_url, is_carousel_item: "true", access_token: m.paginaToken });
    hijos.push(id);
  }
  for (const h of hijos) await listo(m, h);
  const { id } = await graph<{ id: string }>(`${m.igId}/media`, { media_type: "CAROUSEL", children: hijos.join(","), caption: texto, access_token: m.paginaToken });
  return publicarContenedor(m, id);
}

/** Una historia por imagen, en orden. Devuelve cuántas salieron */
export async function historiasInstagram(m: Meta, urls: string[]): Promise<number> {
  let n = 0;
  for (const image_url of urls) {
    const { id } = await graph<{ id: string }>(`${m.igId}/media`, { media_type: "STORIES", image_url, access_token: m.paginaToken });
    await publicarContenedor(m, id);
    n++;
  }
  return n;
}

/** Reel desde un fichero local (subida reanudable: no hace falta alojar el vídeo) */
export async function reelInstagram(m: Meta, fichero: string, texto: string): Promise<string> {
  const { id, uri } = await graph<{ id: string; uri?: string }>(`${m.igId}/media`, {
    media_type: "REELS",
    upload_type: "resumable",
    caption: texto,
    share_to_feed: "true",
    access_token: m.paginaToken,
  });
  const datos = fs.readFileSync(fichero);
  await pedir(
    uri ?? `https://rupload.facebook.com/ig-api-upload/${VERSION()}/${id}`,
    { method: "POST", headers: { Authorization: `OAuth ${m.paginaToken}`, offset: "0", file_size: String(datos.length) }, body: new Uint8Array(datos) },
    "Instagram (subida)",
  );
  return publicarContenedor(m, id);
}

/** Publicación con varias fotos en la página de Facebook */
export async function fotosFacebook(m: Meta, urls: string[], texto: string): Promise<string> {
  const ids: string[] = [];
  for (const url of urls) {
    const { id } = await graph<{ id: string }>(`${m.paginaId}/photos`, { url, published: "false", access_token: m.paginaToken });
    ids.push(id);
  }
  const params: Record<string, string> = { message: texto, access_token: m.paginaToken };
  ids.forEach((id, i) => (params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id })));
  const { id } = await graph<{ id: string }>(`${m.paginaId}/feed`, params);
  return `https://www.facebook.com/${id}`;
}

/** Vídeo en la página de Facebook desde un fichero local */
export async function videoFacebook(m: Meta, fichero: string, texto: string): Promise<string> {
  const form = new FormData();
  form.set("access_token", m.paginaToken);
  form.set("description", texto);
  form.set("source", new Blob([new Uint8Array(fs.readFileSync(fichero))], { type: "video/mp4" }), "video.mp4");
  const { id } = await pedir<{ id: string }>(`https://graph-video.facebook.com/${VERSION()}/${m.paginaId}/videos`, { method: "POST", body: form }, "Facebook");
  return `https://www.facebook.com/${m.paginaId}/videos/${id}`;
}
