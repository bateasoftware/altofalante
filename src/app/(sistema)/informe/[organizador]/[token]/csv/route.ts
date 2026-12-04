import { autorizado } from "@/lib/admin/sesion";
import { fechaHoraGalicia } from "@/lib/fechas";
import { tokenValido } from "@/lib/metricas/informes";
import { csv, respuestaCsv } from "@/lib/csv";
import { informeOrganizador } from "@/lib/metricas/organizador";

// Los datos del informe de un organizador en CSV (Excel, LibreOffice, Google Sheets). Mismo enlace secreto y,
// mientras el informe completo no esté a la venta, solo con sesión del panel.

export async function GET(_req: Request, ctx: RouteContext<"/informe/[organizador]/[token]/csv">) {
  const { organizador, token } = await ctx.params;
  if (!tokenValido(organizador, token) || !(await autorizado())) return new Response("No encontrado", { status: 404 });
  const inf = await informeOrganizador(organizador, fechaHoraGalicia().slice(0, 10));
  if (!inf) return new Response("No encontrado", { status: 404 });
  const filas = [
    ["Evento", "Fecha", "Concello", "Visitas", "Apariciones en la agenda", "Clics desde la agenda", "Cómo llegar", "Calendario", "Inscripción", "Compartido", "Visitas desde Instagram o Facebook"],
    ...inf.eventos.map(({ evento: e, t, redes }) => [
      e.titulo,
      e.sesiones[0]?.inicio.replace("T", " ") ?? "",
      e.concello,
      t.vista,
      t.impresion,
      t.clic,
      t["como-llegar"],
      t.calendario,
      t.inscripcion,
      t.compartir,
      redes,
    ]),
  ];
  return respuestaCsv(csv(filas), `informe-${organizador}.csv`);
}
