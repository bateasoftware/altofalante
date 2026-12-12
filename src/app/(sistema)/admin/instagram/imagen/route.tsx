import { autorizado } from "@/lib/admin/sesion";
import { imagenInstagram } from "@/lib/instagram-imagen";

// GET /admin/instagram/imagen?tipo=finde&lang=es&hoy=2026-12-03&slugs=a,b,c&filtro=ninos&i=0 (dibujo en src/lib/instagram-imagen.tsx)
export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  return imagenInstagram(new URL(req.url).searchParams, req.url);
}
