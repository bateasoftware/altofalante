// Agenda cultural del Concello da Coruña (coruna.gal/cultura). El listado de «próximos eventos» lleva schema.org en RDFa
// (startDate, recinto con latitud y longitud, precio e imagen); se pide por rango de fechas y se pagina con `argPag`
// (5 por página). Solo se importan los recintos grandes de `fuente.recintos` (Coliseum, Colón, Rosalía, Ópera): es un
// «extra» de fuera de la provincia (ver docs/fuentes.md, «Grandes recintos de Galicia»). De cada evento nuevo se lee
// además su ficha para traer la descripción completa (`descripcion`), tal como la publica el Concello.
import { fechaHoraGalicia } from "../fechas";
import type { Fuente } from "../fuentes";
import type { EventoBorrador, Lugar } from "../tipos";
import { categoriasDe, descargar, IMPORTADORES, idiomaDe, resumenPropio, slugDe, type Candidato, type Saltar } from "./importadores";
import { normalizar } from "./ubicar";
import { textoPlano } from "./wordpress";

const BASE = "https://www.coruna.gal";
/** Cuántos días hacia delante se miran */
const DIAS = 150;
/** Tope de páginas por si cambia el paginador (150 días son unas 40) */
const MAX_PAGINAS = 80;
const PAUSA_MS = 1500;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type EventoCoruna = {
  id: string;
  titulo: string;
  url: string;
  inicio: string;
  fin?: string;
  sinHora: boolean;
  recinto: string;
  direccion?: string;
  lat?: number;
  lng?: number;
  precio?: string;
  imagen?: string;
};

/** Corta en la última palabra entera y pone «…» */
const recortar = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`);

const ddmmaaaa = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** «21.00 h», «20:30 h» → «21:00»; la primera hora que aparezca */
function horaDe(texto: string): string | undefined {
  const m = texto.match(/\b(\d{1,2})[.:](\d{2})\s*h/);
  return m && Number(m[1]) < 24 ? `${m[1].padStart(2, "0")}:${m[2]}` : undefined;
}

/** Un listado de la agenda → eventos */
export function leerListadoCoruna(html: string): EventoCoruna[] {
  const salida: EventoCoruna[] = [];
  for (const it of html.split('class="listadoEvento"').slice(1)) {
    const enlace = it.match(/property="name"><a href='([^']+)'>([\s\S]*?)<\/a>/);
    const dia = it.match(/property="startDate" content="(\d{4}-\d{2}-\d{2})/)?.[1];
    const id = enlace?.[1].match(/\/suceso\/(\d+)/)?.[1];
    if (!enlace || !dia || !id) continue;
    const finDia = it.match(/property="endDate" content="(\d{4}-\d{2}-\d{2})/)?.[1];
    const horario = it.match(/<div class="horario"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    // «(apertura de portas: 19.30 h)» no es la hora del evento
    const hora = horaDe(textoPlano(horario).replace(/\(?\s*apertura[^)]*\)?/gi, ""));
    const lat = Number(it.match(/property='latitude' content='(-?[\d.]+)'/)?.[1]);
    const lng = Number(it.match(/property='longitude' content='(-?[\d.]+)'/)?.[1]);
    const precio = it.match(/<div class="preciosuceso"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    const imagen = it.match(/class="imagen"[\s\S]*?<meta property="url" content='([^']+)'/)?.[1];
    salida.push({
      id,
      titulo: textoPlano(enlace[2]),
      url: new URL(enlace[1], BASE).toString(),
      inicio: hora ? `${dia}T${hora}` : dia,
      ...(finDia && finDia > dia ? { fin: finDia } : {}),
      sinHora: !hora,
      recinto: textoPlano(it.match(/<span property='name'>([^<]+)<\/span>/)?.[1] ?? ""),
      ...(textoPlano(it.match(/property='streetAddress'>([^<]+)</)?.[1] ?? "") ? { direccion: textoPlano(it.match(/property='streetAddress'>([^<]+)</)![1]).replace(/\.\s*$/, "") } : {}),
      ...(Number.isFinite(lat) && Number.isFinite(lng) && lat && lng ? { lat, lng } : {}),
      ...(precio && textoPlano(precio) ? { precio: recortar(textoPlano(precio, { lineas: true }).replace(/\n/g, " · "), 160) } : {}),
      ...(imagen && /^https?:\/\//.test(imagen) ? { imagen } : {}),
    });
  }
  return salida;
}

/**
 * Descripción completa de la ficha de un evento (`<div class="cuerpo" property='description'>`), en texto plano con un
 * párrafo por línea. Sin ficha o vacía, undefined.
 */
export function descripcionCoruna(html: string): string | undefined {
  const cuerpo = html.match(/<div class="cuerpo" property='description'\s*>([\s\S]*?)<\/div><\/section>/)?.[1];
  if (!cuerpo) return undefined;
  // Las etiquetas de bloque separan párrafos; las de dentro de una línea (<strong>, <a>…) no separan palabras
  const conSaltos = cuerpo.replace(/<\/?(p|div|li|h\d)\b[^>]*>|<br\s*\/?>/gi, "</p>").replace(/<(?!\/p>)[^>]+>/g, "");
  const texto = textoPlano(conSaltos, { lineas: true })
    .split("\n")
    // «Venda de localidades:» sin nada detrás: era una lista de enlaces que en texto plano se pierde
    .filter((l, i, ls) => !(i === ls.length - 1 && /:\s*$/.test(l)))
    .join("\n")
    .trim();
  return texto || undefined;
}

/** Número de páginas que dice el paginador («20 Páxinas») */
export const paginasCoruna = (html: string) => Number(html.match(/class="numPags">(\d+)/)?.[1] ?? 1);

/** Avisos que llegan como eventos («Cancelación - …», «Aprazamento do concerto de …») */
const AVISO = /^\s*(cancelaci[oó]n|cancelado|aprazamento|aplazamiento|suspendido|suspensi[oó]n)\b/i;

export function candidatoCoruna(e: EventoCoruna, fuente: Fuente, recibido = fechaHoraGalicia()): Candidato | null {
  if (AVISO.test(e.titulo)) return null;
  // Ciclos y temporadas de meses («Colón Cinema», «Ciclo Concertos de Cámara»): no son una función
  if (e.fin && Date.parse(e.fin) - Date.parse(e.inicio.slice(0, 10)) > 14 * 864e5) return null;
  const recintos = (fuente.recintos ?? []).map(normalizar);
  if (recintos.length && !recintos.some((r) => normalizar(e.recinto).startsWith(r))) return null;
  if (e.lat === undefined || e.lng === undefined) return null;
  const titulo = e.titulo.replace(/^concerto de\s+/i, "");
  const cats = categoriasDe(e.titulo);
  const idioma = idiomaDe(titulo);
  const lugar: Lugar = { nombre: e.recinto, ...(e.direccion ? { direccion: e.direccion } : {}), lat: e.lat, lng: e.lng };
  const inferido = ["resumen", "categorías"];
  if (e.sinHora) inferido.push("hora: la fuente no la da");
  if (titulo === titulo.toUpperCase()) inferido.push("título en mayúsculas, como en la fuente");
  if (e.fin) inferido.push("varios días: ¿es un ciclo con funciones sueltas?");
  const evento: EventoBorrador = {
    slug: slugDe(titulo, e.inicio),
    titulo,
    ...(idioma === "gl" ? { titulo_gl: titulo } : {}),
    resumen: resumenPropio(cats, lugar.nombre, "A Coruña"),
    sesiones: [{ inicio: e.inicio, ...(e.fin ? { fin: e.fin } : {}) }],
    lugares: [lugar],
    concello: "A Coruña",
    organizadores: [],
    categorias: cats,
    ...(e.precio ? { precio: e.precio } : {}),
    idioma,
    fuente: { canal: "datos-abiertos", recibido, id_fuente: fuente.id, uid: e.id, url: e.url },
    inferido,
    confianza: 0.7,
  };
  return { uid: e.id, evento, ...(e.imagen ? { cartel: e.imagen } : {}) };
}

export async function importarCoruna(fuente: Fuente, saltar: Saltar = async () => false, hoy = fechaHoraGalicia().slice(0, 10)): Promise<Candidato[]> {
  const hasta = new Date(Date.parse(`${hoy}T12:00:00Z`) + DIAS * 864e5).toISOString().slice(0, 10);
  const url = new URL(fuente.url_datos!);
  url.searchParams.set("categoriaTipo", "Suceso");
  url.searchParams.set("DateRange_fechaIni", ddmmaaaa(hoy));
  url.searchParams.set("DateRange_fechaFin", ddmmaaaa(hasta));
  const salida: Candidato[] = [];
  let paginas = 1;
  for (let n = 1; n <= Math.min(paginas, MAX_PAGINAS); n++) {
    url.searchParams.set("argPag", String(n));
    if (n > 1) await esperar(PAUSA_MS);
    const html = await (await descargar(url.toString())).text();
    if (n === 1) paginas = paginasCoruna(html);
    for (const e of leerListadoCoruna(html)) {
      const c = candidatoCoruna(e, fuente);
      if (!c) continue;
      // La ficha solo de lo que no llegó antes, con pausa entre peticiones
      if (!(await saltar(c.uid))) {
        await esperar(PAUSA_MS);
        try {
          const descripcion = descripcionCoruna(await (await descargar(e.url)).text());
          if (descripcion) c.evento.descripcion = descripcion;
        } catch (err) {
          console.error(`[coruna-cultura] ${e.url}: ${(err as Error).message}`);
        }
      }
      salida.push(c);
    }
  }
  return salida;
}

IMPORTADORES["coruna-cultura"] = (f, saltar) => importarCoruna(f, saltar);
