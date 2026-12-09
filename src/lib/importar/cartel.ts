// El cartel de un evento tomado de la web de su fuente, solo en las fuentes marcadas con `carteles: true` en
// data/fuentes.json (decisión de quien lleva altofalante para cada fuente; ver docs/fuentes.md). Se guarda como JPEG
// de 1600 px como mucho, igual que los carteles que nos mandan.
import sharp from "sharp";
import type { ImagenCartel } from "../almacen/tipos";
import { descargar } from "./importadores";

/** Más grande que esto no es un cartel (o no lo queremos bajar) */
const MAX_BYTES = 8 * 1024 * 1024;

export async function cartelDeLaFuente(url: string): Promise<ImagenCartel | null> {
  if (!/^https?:\/\//.test(url)) return null;
  const res = await descargar(url);
  if (!/^image\/(jpeg|png|webp|gif|avif)/.test(res.headers.get("content-type") ?? "")) return null;
  const datos = Buffer.from(await res.arrayBuffer());
  if (datos.length > MAX_BYTES) return null;
  const jpeg = await sharp(datos).rotate().flatten({ background: "#ffffff" }).resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
  return { datos: jpeg, tipo: "image/jpeg" };
}
