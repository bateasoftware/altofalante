import "server-only";
import { organizadores, slugConcello, todosLosEventos } from "../eventos";
import { primerInicio } from "../fechas";
import type { Evento } from "../tipos";
import { almacenMetricas } from "./almacen";
import { totales, totalesVacios, type Totales } from "./informes";
import { ORIGENES_REDES } from "./modelo";

export type InformeOrganizador = {
  nombre: string;
  /** `redes`: visitas que llegaron a la ficha directamente desde Instagram o Facebook */
  eventos: { evento: Evento; t: Totales; redes: number }[];
  total: Totales;
  /** Visitas a las fichas de sus eventos en el mes de `hoy` (lo único que ve el organizador en la versión gratuita) */
  vistasMes: number;
  /** Hay base de datos de métricas */
  conDatos: boolean;
};

/** Cifras de todos los eventos (publicados ahora) de un organizador, desde el principio */
export async function informeOrganizador(slug: string, hoy: string): Promise<InformeOrganizador | null> {
  const org = (await organizadores()).find((o) => o.slug === slug);
  if (!org) return null;
  const suyos = (await todosLosEventos()).filter((e) => e.organizadores.some((o) => slugConcello(o) === slug));
  const metricas = almacenMetricas();
  const [filas, llegadas] = metricas
    ? await Promise.all([metricas.leer("0000-01-01", { ambito: "evento" }).catch(() => []), metricas.leer("0000-01-01", { ambito: "origen-evento" }).catch(() => [])])
    : [[], []];
  const esRed = (clave: string) => (ORIGENES_REDES as string[]).includes(clave.split("/")[0]);
  const redes = (s: string) => llegadas.filter((f) => f.clave.endsWith(`/${s}`) && esRed(f.clave)).reduce((n, f) => n + f.n, 0);
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  const deSusEventos = new Set(suyos.map((e) => e.slug));
  const vistasMes = filas.filter((f) => f.tipo === "vista" && f.dia >= inicioMes && deSusEventos.has(f.clave)).reduce((n, f) => n + f.n, 0);
  const eventos = suyos
    .map((e) => ({ evento: e, t: totales(filas, "evento", e.slug), redes: redes(e.slug) }))
    .sort((a, b) => primerInicio(b.evento).localeCompare(primerInicio(a.evento)));
  const total = totalesVacios();
  for (const { t } of eventos) for (const k of Object.keys(t) as (keyof Totales)[]) total[k] += t[k];
  return { nombre: org.nombre, eventos, total, vistasMes, conDatos: !!metricas };
}
