// Buscar lugares habituales mientras se escribe el sitio de un evento (desplegable del formulario de revisión).
// Cada palabra escrita tiene que estar al principio de alguna palabra del nombre, el concello, la parroquia o la dirección:
// «audi nigr» encuentra «Auditorio Municipal de Nigrán». Primero los del concello del evento, después los que empiezan
// por lo escrito y luego por orden alfabético. Sin dependencias: se usa en el navegador.
import type { LugarConocido } from "./lugares";

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function buscarLugares(texto: string, concello: string, lista: LugarConocido[], max = 8): LugarConocido[] {
  const q = normalizar(texto);
  if (!q) return [];
  const terminos = q.split(" ");
  const suyo = normalizar(concello);
  return lista
    .map((l) => {
      const nombre = normalizar(l.nombre);
      const palabras = normalizar(`${l.nombre} ${l.concello} ${l.parroquia ?? ""} ${l.direccion ?? ""}`).split(" ");
      if (!terminos.every((t) => palabras.some((p) => p.startsWith(t)))) return null;
      // 0 = mismo concello; luego, si el nombre empieza por lo escrito
      return { l, mismo: suyo && normalizar(l.concello) === suyo ? 0 : 1, empieza: nombre.startsWith(q) ? 0 : 1 };
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.mismo - b.mismo || a.empieza - b.empieza || a.l.nombre.localeCompare(b.l.nombre, "es") || a.l.concello.localeCompare(b.l.concello, "es"))
    .slice(0, max)
    .map((x) => x.l);
}

/** «Vigo · Bouzas» */
export const dondeEsta = (l: Pick<LugarConocido, "concello" | "parroquia">) => (l.parroquia && l.parroquia !== l.concello ? `${l.concello} · ${l.parroquia}` : l.concello);
