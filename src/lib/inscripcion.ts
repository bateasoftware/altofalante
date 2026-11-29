// Eventos con inscripción que cierra antes de que empiecen (campamentos, carreras, talleres…): lo urgente es apuntarse,
// así que en la agenda salen también el día que acaba la inscripción, con su aviso, además de en sus fechas.
import { dia } from "./fechas";
import type { Evento } from "./tipos";

/** Día en que acaba la inscripción, solo si es antes de que empiece el evento (si no, ya se ve en sus fechas) */
export function cierreInscripcion(e: Pick<Evento, "inscripcion" | "sesiones">): string | null {
  const h = e.inscripcion?.hasta;
  if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(h)) return null;
  return h < dia(e.sesiones[0]?.inicio ?? "") ? h : null;
}

/** ¿Cae el cierre de la inscripción en [desde, hasta] y aún no ha pasado? (`hasta` null: sin límite) */
export function cierraEntre(e: Pick<Evento, "inscripcion" | "sesiones">, hoy: string, desde: string, hasta: string | null): string | null {
  const c = cierreInscripcion(e);
  return c && c >= hoy && c >= desde && (hasta === null || c <= hasta) ? c : null;
}
