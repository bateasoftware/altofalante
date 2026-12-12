// Enlaces firmados para que Instagram y Facebook descarguen las imágenes de las publicaciones (la API pide una URL
// pública) sin abrir el panel: la firma (HMAC con REDES_FIRMA) cubre todos los parámetros y la caducidad.
import { createHmac, timingSafeEqual } from "node:crypto";

export const claveFirma = () => process.env.REDES_FIRMA ?? "";

const canonica = (q: URLSearchParams) => {
  const c = new URLSearchParams([...q].filter(([k]) => k !== "firma").sort(([a], [b]) => a.localeCompare(b)));
  return c.toString();
};

function firma(q: URLSearchParams, clave: string): string {
  return createHmac("sha256", clave).update(canonica(q)).digest("hex");
}

/** Añade `caduca` (ms) y `firma` a los parámetros */
export function firmar(params: Record<string, string> | URLSearchParams, horas = 24, ahora = Date.now(), clave = claveFirma()): URLSearchParams {
  if (!clave) throw new Error("Falta REDES_FIRMA");
  const q = new URLSearchParams(params);
  q.delete("firma");
  q.set("caduca", String(ahora + horas * 3600_000));
  q.set("firma", firma(q, clave));
  return q;
}

/** ¿Firma correcta y sin caducar? */
export function firmaValida(q: URLSearchParams, ahora = Date.now(), clave = claveFirma()): boolean {
  const dada = q.get("firma") ?? "";
  const caduca = Number(q.get("caduca"));
  if (!clave || !/^[0-9a-f]{64}$/.test(dada) || !Number.isFinite(caduca) || caduca < ahora) return false;
  return timingSafeEqual(Buffer.from(dada, "hex"), Buffer.from(firma(q, clave), "hex"));
}
