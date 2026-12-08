// Selección de eventos para las páginas «Qué hacer este fin de semana en X» y «Planes con niños en X».
// Reciben «hoy» por parámetro (en el servidor, en cada petición), nunca lo calculan.
import { dia, primerInicio, rangoFinde, sumarDias, ultimoFin } from "./fechas";
import { colocarLarga, esLargaDuracion, NOMBRE_MOMENTO } from "./larga-duracion";
import { ordenDelDia } from "./realce";
import { cierraEntre } from "./inscripcion";
import type { Evento } from "./tipos";

/** ¿Es gratis? Solo si el cartel lo dice (precio «gratis», «gratuito», «entrada libre», «de balde»…) */
export const esGratis = (e: Pick<Evento, "precio">) => /gratu[ií]t|gratis|\blibre\b|de balde|^\s*0\s*(€|euros?)?\s*$/i.test(e.precio ?? "");

/** `inscripcion`: está ese día porque acaba la inscripción (el evento es más adelante) */
export type EventoDia = { e: Evento; etiqueta?: string; inscripcion?: boolean };
export type GrupoDia = { dia: string; eventos: EventoDia[] };

/** ¿Es un plan para ir con niños? Por categoría, o porque el cartel lo dice en «para quién» */
export function esParaNinos(e: Pick<Evento, "categorias" | "publico">): boolean {
  if (e.categorias.includes("infantil")) return true;
  return /\bni[ñn]os?\b|\binfantil|\bfamili|\bnen[oa]s?\b|\bpequen|\bcativ/i.test(e.publico ?? "");
}

function agrupar(items: (EventoDia & { d: string })[], hoy: string): GrupoDia[] {
  const m = new Map<string, EventoDia[]>();
  for (const { d, ...x } of items) m.set(d, [...(m.get(d) ?? []), x]);
  return [...m]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([d, eventos]) => ({ dia: d, eventos: ordenDelDia(eventos, (x) => x.e, hoy, d) }));
}

/** Lo que pasa entre `desde` y `hasta` (incluidos), por día. Las exposiciones largas solo el día que abren o en sus últimos días. */
export function planesEntre(eventos: Evento[], hoy: string, desde: string, hasta: string): GrupoDia[] {
  const items: (EventoDia & { d: string })[] = [];
  for (const e of eventos) {
    const cierre = cierraEntre(e, hoy, desde, hasta);
    if (cierre) items.push({ e, d: cierre, inscripcion: true });
    if (esLargaDuracion(e)) {
      const sitio = colocarLarga(e, hoy, desde, hasta);
      if (sitio) items.push({ e, d: sitio.dia, etiqueta: NOMBRE_MOMENTO[sitio.momento] });
      continue;
    }
    if (dia(primerInicio(e)) <= hasta && dia(ultimoFin(e)) >= desde && dia(ultimoFin(e)) >= hoy) {
      // Un evento de varios días que ya empezó se coloca en el primer día del rango que aún queda
      const base = desde < hoy ? hoy : desde;
      items.push({ e, d: dia(primerInicio(e)) < base ? base : dia(primerInicio(e)) });
    }
  }
  return agrupar(items, hoy);
}

/** Lo que pasa el fin de semana (viernes a domingo) que contiene o sigue a `hoy`, y lo que viene después */
export function planesFinde(eventos: Evento[], hoy: string): { desde: string; hasta: string; dias: GrupoDia[]; siguientes: Evento[] } {
  const [desde, hasta] = rangoFinde(hoy);
  const siguientes = eventos
    .filter((e) => !esLargaDuracion(e) && dia(primerInicio(e)) > hasta)
    .sort((a, b) => primerInicio(a).localeCompare(primerInicio(b)))
    .slice(0, 6);
  return { desde, hasta, dias: planesEntre(eventos, hoy, desde, hasta), siguientes };
}

/** Planes con niños que aún no han terminado, por día (los que ya empezaron salen en «hoy») */
export function planesNinos(eventos: Evento[], hoy: string): GrupoDia[] {
  return agrupar(
    eventos
      .filter((e) => esParaNinos(e) && dia(ultimoFin(e)) >= hoy)
      .map((e) => ({ e, d: dia(primerInicio(e)) < hoy ? hoy : dia(primerInicio(e)) })),
    hoy,
  );
}

/** Cifras de la semana de un concello (o de toda la zona) para la frase de arriba y las preguntas frecuentes de su página */
export type ResumenSemana = {
  /** Planes distintos de hoy a dentro de 6 días */
  semana: number;
  hoy: Evento[];
  finde: number;
  ninos: number;
  gratis: number;
  /** Si hoy no hay nada: lo siguiente que viene (sin contar exposiciones largas) */
  proximo?: Evento;
};

const unicos = (dias: GrupoDia[]) => [...new Map(dias.flatMap((g) => g.eventos.map((x) => [x.e.slug, x.e] as const))).values()];

export function resumenSemana(eventos: Evento[], hoy: string): ResumenSemana {
  const semana = unicos(planesEntre(eventos, hoy, hoy, sumarDias(hoy, 6)));
  const deHoy = unicos(planesEntre(eventos, hoy, hoy, hoy)).filter((e) => !esLargaDuracion(e) || dia(primerInicio(e)) === hoy);
  const proximo = deHoy.length
    ? undefined
    : eventos.filter((e) => !esLargaDuracion(e) && dia(primerInicio(e)) > hoy).sort((a, b) => primerInicio(a).localeCompare(primerInicio(b)))[0];
  return {
    semana: semana.length,
    hoy: deHoy,
    finde: unicos(planesFinde(eventos, hoy).dias).length,
    ninos: semana.filter(esParaNinos).length,
    gratis: semana.filter(esGratis).length,
    proximo,
  };
}
