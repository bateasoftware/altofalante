// Qué se acepta en /api/m: solo navegadores, desde nuestras páginas, con tipos y slugs válidos.
import { esBot, esOrigen, TIPOS, type Origen, type TipoMetrica } from "./modelo";

export const MAX_POR_PETICION = 80;
const RE_SLUG = /^[a-z0-9-]{1,90}$/;

export type Llegada = { origen: Origen; slug: string | null };

/**
 * Devuelve los pares (tipo, slug) que hay que contar y, si la hay, la llegada desde fuera
 * (`"l": ["ig-historia", "slug-o-vacío"]`), o `estado` si la petición se descarta
 * (204: no cuenta pero no es un error; 400: cuerpo mal formado).
 */
export function leerPeticion(cab: Headers, cuerpo: string): { pares: [TipoMetrica, string][]; llegada?: Llegada } | { estado: 204 | 400 } {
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
  try {
    ({ e = [], l } = JSON.parse(cuerpo) as { e?: unknown; l?: unknown });
  } catch {
    return { estado: 400 };
  }
  if (!Array.isArray(e)) return { estado: 400 };
  const pares = e
    .slice(0, MAX_POR_PETICION)
    .filter((p): p is [TipoMetrica, string] => Array.isArray(p) && TIPOS.includes(p[0]) && typeof p[1] === "string" && RE_SLUG.test(p[1]));
  const llegada: Llegada | undefined =
    Array.isArray(l) && esOrigen(l[0]) ? { origen: l[0], slug: typeof l[1] === "string" && RE_SLUG.test(l[1]) ? l[1] : null } : undefined;
  if (!pares.length && !llegada) return { estado: 204 };
  return llegada ? { pares, llegada } : { pares };
}
