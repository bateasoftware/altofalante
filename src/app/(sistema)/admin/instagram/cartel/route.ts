import sharp from "sharp";
import { autorizado } from "@/lib/admin/sesion";
import { todosLosEventos } from "@/lib/eventos";
import { descargarCartel } from "@/lib/og-cartel";

// GET /admin/instagram/cartel?slug=… — el cartel de un evento en JPEG (máx. 1200 px), desde nuestra propia web, para
// pintarlo en el vídeo (un canvas con imágenes de otro dominio no se puede grabar). Solo con sesión del panel.
export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const slug = new URL(req.url).searchParams.get("slug");
  const e = (await todosLosEventos()).find((x) => x.slug === slug);
  if (!e) return new Response("No existe", { status: 404 });
  const original = await descargarCartel(e, req.url);
  if (!original) return new Response("Sin cartel", { status: 404 });
  const jpeg = await sharp(original).resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } });
}
