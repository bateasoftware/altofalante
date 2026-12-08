import { connection } from "next/server";
import { todosLosEventos } from "@/lib/eventos";
import { limpiarGuardados } from "@/lib/guardados";

// GET /api/guardados?slugs=a,b,c — los datos de los planes guardados en un navegador (/guardados).
// Solo viajan slugs (públicos): la lista sigue sin salir de ese navegador. Los que ya no están publicados no vuelven.
export async function GET(req: Request) {
  await connection();
  const slugs = limpiarGuardados((new URL(req.url).searchParams.get("slugs") ?? "").split(","));
  const porSlug = new Map((await todosLosEventos()).map((e) => [e.slug, e]));
  const eventos = slugs.map((s) => porSlug.get(s)).filter((e) => e !== undefined);
  return Response.json({ eventos }, { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
