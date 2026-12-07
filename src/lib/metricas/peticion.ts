// Qué se acepta en /api/m: solo navegadores, desde nuestras páginas, con tipos y slugs válidos.
import { esBot, esOrigen, esVia, RE_CAMPANA, RE_RUTA, RE_USO, TIPOS, type AccionOrganizador, type Origen, type TipoMetrica, type Via } from "./modelo";

export const MAX_POR_PETICION = 80;
const RE_SLUG = /^[a-z0-9-]{1,90}$/;

export type Llegada = { origen: Origen; slug: string | null };
export type Campana = { campana: string; ruta: string | null };
export type VisitaOrganizador = { accion: AccionOrganizador; slug: string };
/** Un hit de evento: tipo, slug y, en los clics, desde dónde se abrió (lista, mapa, calendario) */
export type Par = [TipoMetrica, string] | [TipoMetrica, string, Via];

type Leido = { pares: Par[]; llegada?: Llegada; campana?: Campana; organizador?: VisitaOrganizador; pagina?: string; usos?: string[] };

/**
 * Devuelve los pares (tipo, slug[, vía]) que hay que contar y, si los hay, la llegada desde fuera
 * (`"l": ["ig-historia", "slug-o-vacío"]`), la campaña (`"c": ["email/outreach/asociacions", "/organizadores"]`)
 * la visita a la página de un organizador (`"o": ["vista" | "web", "slug"]`), la página vista (`"p": "/gl/finde"`)
 * y lo que se usó (`"u": ["filtro:concello:vigo", "apalpador:estrela"]`, hasta 10),
 * o `estado` si la petición se descarta (204: no cuenta pero no es un error; 400: cuerpo mal formado).
 */
export function leerPeticion(cab: Headers, cuerpo: string): Leido | { estado: 204 | 400 } {
  if (esBot(cab.get("user-agent"))) return { estado: 204 };
  // Solo desde nuestras propias páginas (evita que otra web infle las cifras)
  const origen = cab.get("origin") ?? cab.get("referer");
  const host = cab.get("x-forwarded-host") ?? cab.get("host");
  try {
    if (!origen || !host || new URL(origen).host !== host) return { estado: 204 };
  } catch {
    return { estado: 204 };
  }
  let e: unknown;
  let l: unknown;
  let c: unknown;
  let o: unknown;
  let pg: unknown;
  let u: unknown;
  try {
    ({ e = [], l, c, o, p: pg, u } = JSON.parse(cuerpo) as { e?: unknown; l?: unknown; c?: unknown; o?: unknown; p?: unknown; u?: unknown });
  } catch {
    return { estado: 400 };
  }
  if (!Array.isArray(e)) return { estado: 400 };
  const pares: Par[] = e
    .slice(0, MAX_POR_PETICION)
    .filter((p): p is Par => Array.isArray(p) && TIPOS.includes(p[0]) && typeof p[1] === "string" && RE_SLUG.test(p[1]))
    .map((p) => (p[0] === "clic" && esVia(p[2]) ? [p[0], p[1], p[2]] : [p[0], p[1]]));
  const r: Leido = { pares };
  if (Array.isArray(l) && esOrigen(l[0])) r.llegada = { origen: l[0], slug: typeof l[1] === "string" && RE_SLUG.test(l[1]) ? l[1] : null };
  if (Array.isArray(c) && typeof c[0] === "string" && RE_CAMPANA.test(c[0]))
    r.campana = { campana: c[0], ruta: typeof c[1] === "string" && RE_RUTA.test(c[1]) ? c[1] : null };
  if (Array.isArray(o) && (o[0] === "vista" || o[0] === "web") && typeof o[1] === "string" && RE_SLUG.test(o[1])) r.organizador = { accion: o[0], slug: o[1] };
  if (typeof pg === "string" && RE_RUTA.test(pg)) r.pagina = pg;
  if (Array.isArray(u)) {
    const usos = u.slice(0, 10).filter((x): x is string => typeof x === "string" && RE_USO.test(x));
    if (usos.length) r.usos = usos;
  }
  if (!pares.length && !r.llegada && !r.campana && !r.organizador && !r.pagina && !r.usos) return { estado: 204 };
  return r;
}
