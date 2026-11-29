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

export type EstadoInscripcion = "abierta" | "proxima" | "sin-fecha";

const tieneInscripcion = (e: Pick<Evento, "inscripcion">) => !!e.inscripcion && Object.values(e.inscripcion).some(Boolean);

/**
 * Cómo está la inscripción `hoy`: «abierta» (con fecha de cierre), «proxima» (aún no se abrió) o «sin-fecha»
 * (se pide apuntarse pero no se sabe hasta cuándo). null si no hay inscripción, ya cerró o el evento ya empezó.
 */
export function estadoInscripcion(e: Pick<Evento, "inscripcion" | "sesiones">, hoy: string): EstadoInscripcion | null {
  if (!tieneInscripcion(e)) return null;
  const inicio = dia(e.sesiones[0]?.inicio ?? "");
  if (!inicio || inicio < hoy) return null;
  const { desde, hasta } = e.inscripcion!;
  if (hasta && hasta < hoy) return null;
  if (desde && desde > hoy) return "proxima";
  return hasta ? "abierta" : "sin-fecha";
}

/** Para /inscripciones: abiertas (la que cierra antes, primero), las que abren pronto y las que no dicen hasta cuándo */
export function repartirInscripciones<E extends Pick<Evento, "inscripcion" | "sesiones">>(eventos: E[], hoy: string) {
  const con = (estado: EstadoInscripcion) => eventos.filter((e) => estadoInscripcion(e, hoy) === estado);
  const porInicio = (a: E, b: E) => (a.sesiones[0]?.inicio ?? "").localeCompare(b.sesiones[0]?.inicio ?? "");
  return {
    abiertas: con("abierta").sort((a, b) => a.inscripcion!.hasta!.localeCompare(b.inscripcion!.hasta!) || porInicio(a, b)),
    proximas: con("proxima").sort((a, b) => a.inscripcion!.desde!.localeCompare(b.inscripcion!.desde!) || porInicio(a, b)),
    sinFecha: con("sin-fecha").sort(porInicio),
  };
}

/** Días que quedan para que cierre (0 = cierra hoy) */
export function diasParaCierre(hasta: string, hoy: string): number {
  const t = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((t(hasta) - t(hoy)) / 86_400_000);
}
