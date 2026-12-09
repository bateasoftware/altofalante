// KPIs de las estadísticas: series día a día para la gráfica interactiva del panel y el informe semanal
// (/admin/estadisticas/semana). Lógica pura, sin base de datos: recibe las filas de métricas y las fechas.
import { sumarDias } from "../fechas";
import type { Evento } from "../tipos";
import { ORIGENES_REDES, type Fila, type TipoMetrica } from "./modelo";

/** Lunes de la semana de una fecha (YYYY-MM-DD) */
export function lunesDe(fecha: string): string {
  const d = new Date(`${fecha.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Días de `desde` a `hasta`, ambos incluidos */
export function diasEntre(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) dias.push(d);
  return dias;
}

const ACCIONES: TipoMetrica[] = ["como-llegar", "calendario", "inscripcion", "compartir", "guardar", "imagen"];

/** Las cifras que se siguen. `ayuda` explica qué es cada una (sale en la gráfica y en el informe) */
export const SERIES = {
  paginas: { nombre: "Páginas vistas", ayuda: "Páginas de la web vistas (cualquier sección). Se cuentan desde el 7/12/2026." },
  vistas: { nombre: "Visitas a fichas", ayuda: "Veces que alguien abrió la página de un evento." },
  apariciones: { nombre: "Apariciones", ayuda: "Veces que una tarjeta de evento se vio en pantalla." },
  clics: { nombre: "Clics en tarjetas", ayuda: "Veces que pulsaron una tarjeta para abrir el evento." },
  acciones: { nombre: "Acciones", ayuda: "Cómo llegar, calendario, inscripción, compartir, guardar e imagen para historias." },
  llegadas: { nombre: "Llegadas desde fuera", ayuda: "Entradas desde Instagram, Facebook, buscadores, correos u otras webs." },
} as const;
export type Serie = keyof typeof SERIES;
export const LISTA_SERIES = Object.keys(SERIES) as Serie[];

/** A qué serie suma una fila (o a ninguna) */
function serieDe(f: Fila): Serie | null {
  if (f.ambito === "pagina" && f.tipo === "vista") return "paginas";
  if (f.ambito === "origen" && f.tipo === "vista") return "llegadas";
  if (f.ambito !== "total") return null;
  if (f.tipo === "vista") return "vistas";
  if (f.tipo === "impresion") return "apariciones";
  if (f.tipo === "clic") return "clics";
  return ACCIONES.includes(f.tipo) ? "acciones" : null;
}

/** Cada serie día a día en [desde, hasta] */
export function seriesDiarias(filas: Fila[], desde: string, hasta: string): { dias: string[]; valores: Record<Serie, number[]> } {
  const dias = diasEntre(desde, hasta);
  const indice = new Map(dias.map((d, i) => [d, i]));
  const valores = Object.fromEntries(LISTA_SERIES.map((s) => [s, dias.map(() => 0)])) as Record<Serie, number[]>;
  for (const f of filas) {
    const i = indice.get(f.dia);
    const s = i === undefined ? null : serieDe(f);
    if (s) valores[s][i!] += f.n;
  }
  return { dias, valores };
}

/** Agrupa una serie diaria por semanas (de lunes a domingo); la primera y la última pueden estar incompletas */
export function porSemanas(dias: string[], valores: number[]): { claves: string[]; valores: number[] } {
  const claves: string[] = [];
  const suma: number[] = [];
  dias.forEach((d, i) => {
    const l = lunesDe(d);
    if (claves.at(-1) !== l) {
      claves.push(l);
      suma.push(0);
    }
    suma[suma.length - 1] += valores[i] ?? 0;
  });
  return { claves, valores: suma };
}

export type Kpis = Record<Serie, number> & {
  /** Clics ÷ apariciones, en %, o null si hay menos de 50 apariciones */
  ctr: number | null;
  /** Acciones por cada 100 visitas a fichas, o null sin visitas */
  tasaAccion: number | null;
  /** Llegadas desde Instagram o Facebook */
  redes: number;
  /** % de páginas vistas en gallego, o null sin páginas */
  gallego: number | null;
  /** Eventos distintos que tuvieron al menos una visita */
  eventosVistos: number;
};

const redondear1 = (n: number) => Math.round(n * 10) / 10;

/** KPIs de un periodo [desde, hasta] */
export function kpis(filas: Fila[], desde: string, hasta: string): Kpis {
  const en = filas.filter((f) => f.dia >= desde && f.dia <= hasta);
  const base = Object.fromEntries(LISTA_SERIES.map((s) => [s, 0])) as Record<Serie, number>;
  let redes = 0;
  let gl = 0;
  let idiomas = 0;
  const vistos = new Set<string>();
  for (const f of en) {
    const s = serieDe(f);
    if (s) base[s] += f.n;
    if (f.ambito === "origen" && f.tipo === "vista" && (ORIGENES_REDES as string[]).includes(f.clave)) redes += f.n;
    if (f.ambito === "idioma" && f.tipo === "vista") {
      idiomas += f.n;
      if (f.clave === "gl") gl += f.n;
    }
    if (f.ambito === "evento" && f.tipo === "vista" && f.n > 0) vistos.add(f.clave);
  }
  return {
    ...base,
    ctr: base.apariciones >= 50 ? redondear1((base.clics / base.apariciones) * 100) : null,
    tasaAccion: base.vistas ? redondear1((base.acciones / base.vistas) * 100) : null,
    redes,
    gallego: idiomas ? Math.round((gl / idiomas) * 100) : null,
    eventosVistos: vistos.size,
  };
}

/** Variación en % de `antes` a `ahora` (redondeada), o null si antes era 0 */
export function variacion(ahora: number, antes: number): number | null {
  if (!antes) return null;
  return Math.round(((ahora - antes) / antes) * 100);
}

/** Eventos de la agenda que tienen alguna sesión entre `desde` y `hasta` (la oferta de esa semana) */
export function eventosEntre(eventos: Pick<Evento, "sesiones">[], desde: string, hasta: string): number {
  return eventos.filter((e) => e.sesiones.some((s) => s.inicio.slice(0, 10) <= hasta && (s.fin ?? s.inicio).slice(0, 10) >= desde)).length;
}

/** Informe de la semana que empieza en `lunes`: sus KPIs, los de la anterior y la tendencia de las `n` últimas */
export function informeSemanal(filas: Fila[], lunes: string, n = 8) {
  const domingo = sumarDias(lunes, 6);
  const tendencia = Array.from({ length: n }, (_, i) => {
    const l = sumarDias(lunes, -7 * (n - 1 - i));
    return { lunes: l, k: kpis(filas, l, sumarDias(l, 6)) };
  });
  return { lunes, domingo, actual: tendencia[n - 1].k, anterior: tendencia[n - 2]?.k ?? kpis(filas, sumarDias(lunes, -7), sumarDias(lunes, -1)), tendencia };
}

const fmt = (n: number) => n.toLocaleString("es-ES");

/** Resumen en texto de la semana, para copiar (WhatsApp, correo, una presentación). Solo cifras que se pueden enseñar */
export function resumenSemana({ desde, hasta, k, eventos, concellos }: { desde: string; hasta: string; k: Kpis; eventos: number; concellos: number }): string {
  const lineas = [
    `altofalante · semana del ${desde} al ${hasta}`,
    `• ${fmt(eventos)} eventos en la agenda, en ${fmt(concellos)} ${concellos === 1 ? "concello" : "concellos"}`,
    k.paginas ? `• ${fmt(k.paginas)} páginas vistas` : null,
    `• ${fmt(k.apariciones)} veces se vio un evento en la agenda`,
    `• ${fmt(k.vistas)} visitas a fichas de eventos${k.eventosVistos ? ` (${fmt(k.eventosVistos)} eventos distintos)` : ""}`,
    k.acciones ? `• ${fmt(k.acciones)} acciones de gente que piensa ir (cómo llegar, calendario, compartir, guardar…)` : null,
    k.llegadas ? `• ${fmt(k.llegadas)} llegadas desde fuera${k.redes ? `, ${fmt(k.redes)} desde Instagram o Facebook` : ""}` : null,
    k.gallego !== null ? `• ${k.gallego} % de las visitas, en gallego` : null,
  ];
  return lineas.filter(Boolean).join("\n");
}
