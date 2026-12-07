// Asigna concello, parroquia y coordenadas a un texto de lugar usando data/lugares.json.
import lugaresJSON from "../../../data/lugares.json";
import type { Lugar } from "../tipos";

type TablaLugares = {
  concellos: Record<string, { lat: number; lng: number; parroquias: string[] }>;
  lugares: { nombre: string; direccion?: string; concello: string; parroquia?: string; lat: number; lng: number; aprox?: boolean }[];
};

export type Ubicacion = { concello: string; parroquia?: string; lugar: Lugar };

export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** ¿Aparece la frase entera (por palabras) dentro del texto? */
const contiene = (texto: string, frase: string) => ` ${normalizar(texto)} `.includes(` ${normalizar(frase)} `);

/**
 * Busca, por este orden: un lugar conocido, una parroquia, el nombre del concello.
 * Devuelve null si el texto no es de ninguno de nuestros concellos.
 */
const PROVINCIAS = ["a coruna", "coruna", "lugo", "ourense", "pontevedra"];

/**
 * En el ICS de Cultura de Galicia el sitio va como "Lugar - Concello - Provincia". La provincia no es el concello:
 * «Museo Massó - Bueu - Pontevedra» es de Bueu, no de la ciudad de Pontevedra. Se quita la provincia y se devuelve el concello que dice.
 */
export function partesICS(texto: string): { texto: string; concello?: string } {
  const partes = texto.split(/\s+-\s+/).map((p) => p.trim()).filter(Boolean);
  if (partes.length < 3 || !PROVINCIAS.includes(normalizar(partes.at(-1)!))) return { texto };
  partes.pop();
  return { texto: partes.join(" - "), concello: partes.at(-1) };
}

export function ubicar(entrada: string | undefined, tabla: TablaLugares = lugaresJSON as TablaLugares): Ubicacion | null {
  if (!entrada?.trim()) return null;
  const { texto, concello: concelloDicho } = partesICS(entrada);
  // Si dice de qué concello es, solo vale ese: si no es de los nuestros, fuera
  const dicho = concelloDicho ? Object.keys(tabla.concellos).find((c) => normalizar(c) === normalizar(concelloDicho)) : undefined;
  if (concelloDicho && !dicho) return null;
  if (dicho) tabla = { concellos: { [dicho]: tabla.concellos[dicho] }, lugares: tabla.lugares.filter((l) => l.concello === dicho) };
  const nombreLugar = texto.split(/ - |,/)[0].trim() || texto.trim();

  // 1. Lugar conocido (el nombre más largo gana: "Auditorio Municipal de Nigrán" antes que "Nigrán")
  const conocido = [...tabla.lugares].sort((a, b) => b.nombre.length - a.nombre.length).find((l) => contiene(texto, l.nombre));
  if (conocido)
    return {
      concello: conocido.concello,
      parroquia: conocido.parroquia,
      lugar: {
        nombre: conocido.nombre,
        ...(conocido.direccion ? { direccion: conocido.direccion } : {}),
        lat: conocido.lat,
        lng: conocido.lng,
        ...(conocido.aprox ? { aprox: true } : {}),
      },
    };

  // 2. Concello por nombre (en el ICS de Cultura de Galicia: "Lugar - Concello - Provincia")
  const concellos = Object.entries(tabla.concellos);
  const porNombre = concellos.find(([nombre]) => contiene(texto, nombre));

  // 3. Parroquia (solo si no contradice al concello encontrado)
  for (const [nombre, c] of concellos) {
    if (porNombre && porNombre[0] !== nombre) continue;
    const parroquia = c.parroquias.find((p) => normalizar(p) !== normalizar(nombre) && contiene(texto, p));
    if (parroquia) return { concello: nombre, parroquia, lugar: { nombre: nombreLugar, lat: c.lat, lng: c.lng, aprox: true } };
  }

  if (porNombre) {
    const [nombre, c] = porNombre;
    return { concello: nombre, lugar: { nombre: nombreLugar, lat: c.lat, lng: c.lng, aprox: true } };
  }
  return null;
}
