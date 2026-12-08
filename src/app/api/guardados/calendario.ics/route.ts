import { connection } from "next/server";
import { todosLosEventos } from "@/lib/eventos";
import { generarICSVarios, ultimoFin, dia, hoyGalicia } from "@/lib/fechas";
import { limpiarGuardados } from "@/lib/guardados";
import { SITIO } from "@/lib/sitio";

// GET /api/guardados/calendario.ics?slugs=a,b,c — los planes guardados que aún no han pasado, en un solo .ics
// (como el de cada ficha: un enlace normal, que Safari en iOS abre bien)
export async function GET(req: Request) {
  await connection();
  const slugs = limpiarGuardados((new URL(req.url).searchParams.get("slugs") ?? "").split(","));
  const hoy = hoyGalicia();
  const porSlug = new Map((await todosLosEventos()).map((e) => [e.slug, e]));
  const lista = slugs
    .map((s) => porSlug.get(s))
    .filter((e) => e !== undefined && dia(ultimoFin(e)) >= hoy)
    .map((e) => ({ e: e!, url: `${SITIO.url}/evento/${e!.slug}` }));
  if (!lista.length) return new Response("No hay planes próximos guardados", { status: 404 });
  return new Response(generarICSVarios(lista), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="altofalante-mis-planes.ics"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
