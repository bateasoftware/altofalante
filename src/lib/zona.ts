// La zona que cubrimos: los 61 concellos de la provincia de Pontevedra en data/lugares.json (con su centro, comarca y parroquias).
// Lo de fuera son «extras»: se publican porque una persona lo decide (Navidad para el Apalpador, algo relevante que nos mandan),
// salen en la agenda general con su concello bien visible, pero sus páginas de concello no se indexan ni van al sitemap.
// Los importadores no traen extras: solo lo de la zona (`ubicar` en src/lib/importar/ubicar.ts).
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
