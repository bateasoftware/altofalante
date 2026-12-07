// Descargar el cartel de un evento para montarlo en una imagen generada (carrusel de Instagram, historia de la ficha).
// El generador de imágenes no lee WebP y no siempre puede pedir la imagen él mismo, así que se baja aquí y se trata con sharp.
import sharp, { type Sharp } from "sharp";
import type { Evento } from "./tipos";

/** El cartel ya girado según su EXIF, o null si no tiene o falla (entonces va la ilustración de la categoría) */
export async function descargarCartel(e: Pick<Evento, "cartel" | "slug">, base: string): Promise<Buffer | null> {
  if (!e.cartel) return null;
  try {
    const r = await fetch(new URL(e.cartel, base), { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await sharp(Buffer.from(await r.arrayBuffer())).rotate().toBuffer();
  } catch (err) {
    console.error(`[imagen] no se pudo usar el cartel de ${e.slug} (${e.cartel}):`, (err as Error).message);
    return null;
  }
}

/** Una imagen como data: URL en JPEG, para un <img> dentro de ImageResponse */
export const comoDatos = async (imagen: Sharp) => `data:image/jpeg;base64,${(await imagen.jpeg({ quality: 85 }).toBuffer()).toString("base64")}`;
