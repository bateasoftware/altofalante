// El cartel de un evento preparado para las imágenes de Instagram (carrusel, historias y «Un plan»).
import "server-only";
import sharp from "sharp";
import { usarCartel } from "./instagram";
import { comoDatos, descargarCartel } from "./og-cartel";
import type { Evento } from "./tipos";

/** `anchoMin`: la caja se estrecha hasta ahí para que un cartel vertical la llene entero (mismo alto) */
export type Caja = { ancho: number; alto: number; anchoMin?: number; /** Recortar para llenar siempre (miniaturas del abanico de la portada) */ recortar?: boolean };

/**
 * El cartel listo para la caja, como data: URL en JPEG, y su color dominante (para el fondo de «Un plan»):
 *  - si tiene casi la forma de la caja, la llena;
 *  - si no (capturas apaisadas de una web, carteles muy alargados), va entero y centrado sobre una versión ampliada y
 *    difuminada de sí mismo, en vez de quedar como una franja con huecos vacíos.
 * Sin cartel o si falla la descarga, null (va la ilustración de la categoría).
 */
export async function cartelParaCaja(e: Evento, base: string, cajaMax: Caja): Promise<{ src: string; ancho: number; dominante: { r: number; g: number; b: number } } | null> {
  if (!usarCartel(e)) return null;
  const original = await descargarCartel(e, base);
  if (!original) return null;
  const { width = 1, height = 1 } = await sharp(original).metadata();
  const { dominant } = await sharp(original).stats();
  const ancho = cajaMax.anchoMin ? Math.round(Math.max(cajaMax.anchoMin, Math.min(cajaMax.ancho, (cajaMax.alto * width) / height))) : cajaMax.ancho;
  const caja = { ancho, alto: cajaMax.alto };
  // Al doble de tamaño, para que no se vea borroso en la imagen final
  const w = caja.ancho * 2;
  const h = caja.alto * 2;
  const proporcion = width / height / (caja.ancho / caja.alto);
  if (cajaMax.recortar || (proporcion > 0.88 && proporcion < 1.14)) return { src: await comoDatos(sharp(original).resize(w, h, { fit: "cover" })), ancho, dominante: dominant };
  const fondo = await sharp(original).resize(w, h, { fit: "cover" }).blur(40).modulate({ brightness: 0.8, saturation: 1.1 }).toBuffer();
  const margen = 40;
  const frente = await sharp(original).resize(w - margen * 2, h - margen * 2, { fit: "inside" }).toBuffer();
  return { src: await comoDatos(sharp(fondo).composite([{ input: frente, gravity: "center" }])), ancho, dominante: dominant };
}

/** Un color de fondo oscuro sacado del dominante del cartel, para que el texto blanco se lea siempre */
export function fondoOscuro({ r, g, b }: { r: number; g: number; b: number }): string {
  // Carteles blancos, negros o grises: un gris queda triste, mejor la tinta de la marca
  if (Math.max(r, g, b) - Math.min(r, g, b) < 36) return "#16181d";
  const luz = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const f = luz > 0.3 ? 0.3 / luz : 1;
  const k = (x: number) => Math.round(Math.min(255, x * f * 0.85 + 10));
  return `rgb(${k(r)}, ${k(g)}, ${k(b)})`;
}
