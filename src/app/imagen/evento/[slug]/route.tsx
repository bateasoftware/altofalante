import { eventoPorSlug, todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaLarga, hora, primerInicio } from "@/lib/fechas";
import { imagenOG } from "@/lib/og";

// GET /imagen/evento/<slug>: imagen (1200×630) de un evento sin cartel, con su título, fecha y lugar.
// La usan los datos estructurados (Google pide "image") y la vista previa al compartir. Se genera en el build.
export async function generateStaticParams() {
  return (await todosLosEventos()).map((e) => ({ slug: e.slug }));
}

export async function GET(_req: Request, ctx: RouteContext<"/imagen/evento/[slug]">) {
  const { slug } = await ctx.params;
  const e = await eventoPorSlug(slug);
  if (!e) return new Response("No encontrado", { status: 404 });
  const inicio = primerInicio(e);
  const cuando = `${capitalizar(fechaLarga(inicio))}${hora(inicio) ? ` · ${hora(inicio)}` : ""}`;
  const titulo = e.titulo.length > 70 ? `${e.titulo.slice(0, 69).trimEnd()}…` : e.titulo;
  return imagenOG(titulo, `${cuando} · ${[e.lugares[0]?.nombre, e.concello].filter(Boolean).join(", ")}`);
}
