// Dos formas de sacar un evento por encima del resto, que no se mezclan:
//  - «Destacado»: lo elegimos nosotros porque nos parece un buen plan (iniciativa propia, no se vende).
//  - «Promocionado»: publicidad pagada por el organizador. Se identifica siempre como tal (LSSI, art. 20).
// Ninguno cambia el orden por fechas de la agenda: solo suben al principio de su día y se ven distintos.
// Los dos los pone una persona en el panel: `*_desde` (primer día, opcional: si falta, desde ya) y `*_hasta` (último día),
// ambos incluidos, para hacer una campaña de un día a otro. El destacado puede llevar texto propio (`destacado_texto`).
import { primerInicio } from "./fechas";
import type { Evento } from "./tipos";

export type Realce = "promocionado" | "destacado";
type ConRealce = Pick<Evento, "destacado_hasta" | "promocionado_hasta" | "destacado_desde" | "promocionado_desde">;

const dentro = (dia: string, desde: string | undefined, hasta: string | undefined) => !!hasta && hasta >= dia && (!desde || desde <= dia);
export const esPromocionado = (e: ConRealce, dia: string) => dentro(dia, e.promocionado_desde, e.promocionado_hasta);
export const esDestacado = (e: ConRealce, dia: string) => dentro(dia, e.destacado_desde, e.destacado_hasta);

/** El realce de un evento ese día. Si tiene los dos, manda la promoción (es lo que se ha pagado y hay que decirlo). */
export function realce(e: ConRealce, dia: string | null | undefined): Realce | null {
  if (!dia) return null;
  return esPromocionado(e, dia) ? "promocionado" : esDestacado(e, dia) ? "destacado" : null;
}

/**
 * El realce de hoy, pero solo si la campaña llega al día de la lista en que sale el evento: un destacado hasta el fin de
 * la inscripción lleva la marca ese día, no en las fechas del evento (que pueden ser semanas después).
 */
export function realceEnDia(e: ConRealce, hoy: string | null | undefined, diaLista?: string): Realce | null {
  const r = realce(e, hoy);
  const fin = r === "promocionado" ? e.promocionado_hasta : e.destacado_hasta;
  return r && (!diaLista || !fin || fin >= diaLista) ? r : null;
}

const PESO: Record<Realce | "normal", number> = { promocionado: 0, destacado: 1, normal: 2 };

/** Orden dentro de un mismo día: promocionados, destacados y luego el resto; en cada grupo, por hora */
export function ordenDelDia<T>(items: T[], evento: (x: T) => Evento, hoy: string | null | undefined, diaLista?: string): T[] {
  return [...items].sort(
    (a, b) =>
      PESO[realceEnDia(evento(a), hoy, diaLista) ?? "normal"] - PESO[realceEnDia(evento(b), hoy, diaLista) ?? "normal"] ||
      primerInicio(evento(a)).localeCompare(primerInicio(evento(b))),
  );
}
