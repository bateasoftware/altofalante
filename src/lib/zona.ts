// La zona que cubrimos: los concellos de data/lugares.json (con su centro y parroquias).
// Lo de fuera son «extras»: se publican porque una persona lo decide (Navidad para el Apalpador, algo relevante que nos mandan),
// salen en la agenda general con su concello bien visible, pero sus páginas de concello no se indexan ni van al sitemap.
// Los importadores no traen extras: solo lo de la zona (`ubicar` en src/lib/importar/ubicar.ts).
import lugares from "../../data/lugares.json";
import { slugConcello } from "./slug";

export const CONCELLOS_ZONA: string[] = Object.keys(lugares.concellos);
const SLUGS_ZONA = new Set(CONCELLOS_ZONA.map(slugConcello));

/** ¿Es un concello de la zona? Por nombre o por slug, sin importar tildes ni mayúsculas */
export const enZona = (concello: string | undefined) => !!concello && SLUGS_ZONA.has(slugConcello(concello));
