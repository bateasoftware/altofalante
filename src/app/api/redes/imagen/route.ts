import sharp from "sharp";
import { imagenInstagram } from "@/lib/instagram-imagen";
import { firmaValida } from "@/lib/redes/firma";

// GET /api/redes/imagen?<los de /admin/instagram/imagen>&caduca=…&firma=… → JPEG (la API de Instagram solo acepta JPEG).
// Solo con enlace firmado por la publicación automática (src/lib/redes/firma.ts); caduca en un día.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!firmaValida(q)) return new Response("Enlace no válido o caducado", { status: 403 });
  const png = await imagenInstagram(q, req.url);
  if (!png.ok) return png;
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", "X-Robots-Tag": "noindex" },
  });
}
