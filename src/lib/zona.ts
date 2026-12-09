// La zona que cubrimos: los 61 concellos de la provincia de Pontevedra en data/lugares.json (con su centro, comarca y parroquias).
// Lo de fuera son «extras»: se publican porque una persona lo decide (Navidad para el Apalpador, algo relevante que nos mandan),
// salen en la agenda general con su concello bien visible, pero sus páginas de concello no se indexan ni van al sitemap.
// Los importadores no traen extras (`ubicar` en src/lib/importar/ubicar.ts), salvo las fuentes con `extra: true` y solo de
// sus `recintos` grandes (agenda de A Coruña): entran como pendientes y una persona decide.
import lugares from "../../data/lugares.json";
import { slugConcello } from "./slug";

export const CONCELLOS_ZONA: string[] = Object.keys(lugares.concellos);
const SLUGS_ZONA = new Set(CONCELLOS_ZONA.map(slugConcello));

/** ¿Es un concello de la zona? Por nombre o por slug, sin importar tildes ni mayúsculas */
export const enZona = (concello: string | undefined) => !!concello && SLUGS_ZONA.has(slugConcello(concello));

/** Comarcas en el orden en que se enseñan (de sur a norte, empezando por donde nació altofalante) */
export const COMARCAS = ["Vigo", "O Baixo Miño", "O Condado", "A Paradanta", "O Morrazo", "Pontevedra", "O Salnés", "Caldas", "Tabeirós-Terra de Montes", "O Deza"] as const;

const COMARCA_DE = new Map(Object.entries(lugares.concellos as Record<string, { comarca?: string }>).map(([n, c]) => [slugConcello(n), c.comarca ?? ""]));

/** La comarca de un concello de la zona (vacío si es un extra) */
export const comarcaDe = (concello: string | undefined) => (concello ? (COMARCA_DE.get(slugConcello(concello)) ?? "") : "");

/** Agrupa por comarca, en el orden de COMARCAS; lo que no tiene comarca (extras) no sale */
export function porComarca<T>(lista: T[], concello: (x: T) => string): { comarca: string; items: T[] }[] {
  return COMARCAS.map((comarca) => ({ comarca: comarca as string, items: lista.filter((x) => comarcaDe(concello(x)) === comarca) })).filter((g) => g.items.length);
}

/** Los concellos de la zona más cercanos a uno (por la distancia entre sus centros), del más cercano al más lejano */
export function concellosCercanos(concello: string, n = 6): { nombre: string; km: number }[] {
  const todos = lugares.concellos as Record<string, { lat: number; lng: number }>;
  const propio = Object.entries(todos).find(([nombre]) => slugConcello(nombre) === slugConcello(concello))?.[1];
  if (!propio) return [];
  const km = (p: { lat: number; lng: number }) => {
    const x = (p.lng - propio.lng) * Math.cos((((p.lat + propio.lat) / 2) * Math.PI) / 180);
    return Math.hypot(x, p.lat - propio.lat) * 111.2;
  };
  return Object.entries(todos)
    .filter(([nombre]) => slugConcello(nombre) !== slugConcello(concello))
    .map(([nombre, c]) => ({ nombre, km: Math.round(km(c)) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}
