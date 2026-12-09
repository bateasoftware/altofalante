// Grandes salas de Santiago de Compostela (extras de fuera de la provincia, ver docs/fuentes.md, «Grandes recintos de Galicia»).
// Ninguna da datos estructurados: se lee el HTML de una sola página, sin pedir fichas.
// - Palacio de Congresos (palaciosantiago.com/eventos.html): tarjetas `max-card` con título, «19 de diciembre, 2026»
//   (sin hora), texto, imagen y botón de entradas («CANCELADO» si se cae).
// - Sala Capitol (salacapitol.com, Divi): una fila por concierto con imagen, título, texto, «12 abril · 21:00h» (sin año;
//   a veces «5, 6, 7 xaneiro» o «15 e 16 xaneiro», y «20:00h – portas / 20:30h – concertos») y la edad mínima.
// El texto de la web va en `descripcion`, como en la agenda de A Coruña; el resumen es propio.
import { fechaHoraGalicia } from "../fechas";
import type { Fuente } from "../fuentes";
import type { Categoria, EventoBorrador, Lugar } from "../tipos";
import { categoriasDe, descargar, IMPORTADORES, idiomaDe, resumenPropio, slugDe, type Candidato } from "./importadores";
import { normalizar } from "./ubicar";
import { textoPlano } from "./wordpress";

const CONCELLO = "Santiago de Compostela";
export const PALACIO_SANTIAGO: Lugar = { nombre: "Palacio de Congresos de Santiago", direccion: "Rúa de Miguel Ferro Caaveiro, s/n", lat: 42.8850853, lng: -8.512008 };
export const SALA_CAPITOL: Lugar = { nombre: "Sala Capitol", direccion: "Rúa de Concepción Arenal, 5", lat: 42.8767891, lng: -8.5432102 };

/** Meses en castellano y gallego (sin tildes) → número */
const MES: Record<string, number> = {
  enero: 1, xaneiro: 1, febrero: 2, febreiro: 2, marzo: 3, abril: 4, mayo: 5, maio: 5, junio: 6, xuno: 6, julio: 7, xullo: 7,
  agosto: 8, septiembre: 9, setiembre: 9, setembro: 9, octubre: 10, outubro: 10, noviembre: 11, novembro: 11, diciembre: 12, decembro: 12,
};
const dd = (n: number) => String(n).padStart(2, "0");

/** Sin año, el primero en que esa fecha no ha pasado (con 31 días de margen: lo de ayer sigue siendo de este año) */
export function anioPara(mes: number, dia: number, hoy: string): number {
  const y = Number(hoy.slice(0, 4));
  const fecha = Date.parse(`${y}-${dd(mes)}-${dd(dia)}T12:00:00Z`);
  return fecha < Date.parse(`${hoy}T12:00:00Z`) - 31 * 864e5 ? y + 1 : y;
}

/** Bloque de texto en líneas limpias; las de bloque separan, las de dentro de una línea no */
function lineasDe(html: string): string[] {
  const conSaltos = html.replace(/<\/?(p|div|li|h\d)\b[^>]*>|<br\s*\/?>/gi, "</p>").replace(/<(?!\/p>)[^>]+>/g, "");
  return textoPlano(conSaltos, { lineas: true }).split("\n").filter(Boolean);
}

/** Lo que puede ser un espectáculo de estas salas; «ruta», «partido» o «feira» en el texto no lo hacen deportivo ni mercado */
const ESCENICAS = new Set<Categoria>(["musica", "teatro", "infantil", "navidad", "cine"]);

/** Palacio: concierto, humor, teatro o musical; sin pistas, concierto */
export function categoriasPalacio(titulo: string, texto = ""): Categoria[] {
  const t = normalizar(`${titulo} ${texto.slice(0, 300)}`);
  const cats = categoriasDe(titulo, texto.slice(0, 300)).filter((c) => ESCENICAS.has(c));
  if (/\b(cantante|cantautor|cantautora|gira|tour|tributo)\b/.test(t) && !cats.includes("musica")) cats.push("musica");
  return cats.length ? cats.slice(0, 3) : ["musica"];
}

/** Capitol: sala de conciertos (para mayores de 16); teatro si es cabaré, humor o teatro; Navidad si lo dice el título */
export function categoriasCapitol(titulo: string, subtitulo = "", texto = ""): Categoria[] {
  const t = normalizar(`${titulo} ${subtitulo}`);
  const cats: Categoria[] = [];
  if (/\b(nadal|navidad|christmas)\b/.test(normalizar(titulo))) cats.push("navidad");
  if (/\b(cabare|cabaret|teatro|humor|monologo|comedia)\b/.test(t) || /\b(cabare|cabaret|monologo)\b/.test(normalizar(texto.slice(0, 300)))) cats.push("teatro");
  else cats.push("musica");
  return cats;
}

const esAviso = (t: string) => /\b(cancelad[oa]|cancelaci[oó]n|suspendid[oa]|aplazad[oa]|aprazad[oa])\b/i.test(t);

function candidato(
  fuente: Fuente,
  lugar: Lugar,
  d: { uid: string; titulo: string; dias: string[]; hora?: string; descripcion?: string; imagen?: string; publico?: string; inferido?: string[]; categorias: Categoria[] },
  recibido: string,
): Candidato {
  const cats = d.categorias;
  const idioma = idiomaDe(`${d.titulo} ${d.descripcion ?? ""}`);
  const inferido = ["resumen", "categorías", ...(d.inferido ?? [])];
  if (!d.hora) inferido.push("hora: la fuente no la da");
  if (d.titulo === d.titulo.toUpperCase() && /[A-Z]/.test(d.titulo)) inferido.push("título en mayúsculas, como en la fuente");
  const inicio = (dia: string) => (d.hora ? `${dia}T${d.hora}` : dia);
  const evento: EventoBorrador = {
    slug: slugDe(d.titulo, d.dias[0]),
    titulo: d.titulo,
    resumen: resumenPropio(cats, lugar.nombre, CONCELLO),
    ...(d.descripcion ? { descripcion: d.descripcion } : {}),
    sesiones: d.dias.map((dia) => ({ inicio: inicio(dia) })),
    lugares: [{ ...lugar }],
    concello: CONCELLO,
    organizadores: [],
    categorias: cats,
    ...(d.publico ? { publico: d.publico } : {}),
    idioma,
    fuente: { canal: "datos-abiertos", recibido, id_fuente: fuente.id, uid: d.uid, url: fuente.url },
    inferido,
    confianza: 0.7,
  };
  return { uid: d.uid, evento, ...(d.imagen && /^https?:\/\//.test(d.imagen) ? { cartel: d.imagen } : {}) };
}

// ── Palacio de Congresos ──────────────────────────────────────────────────────

export function leerPalacioSantiago(html: string, fuente: Fuente, recibido = fechaHoraGalicia()): Candidato[] {
  const salida: Candidato[] = [];
  for (const it of html.split('<div class="max-card"').slice(1)) {
    const titulo = textoPlano(it.match(/<span class="title">([\s\S]*?)<\/span>/)?.[1] ?? "").replace(/([«"“])\s+/g, "$1").replace(/\s+/g, " ").trim();
    const fecha = normalizar(textoPlano(it.match(/<span class="title date">([\s\S]*?)<\/span>/)?.[1] ?? "")).match(/^(\d{1,2}) de ([a-z]+),? (\d{4})/);
    const boton = textoPlano(it.match(/<a class="btn[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? "");
    const copy = it.match(/<p class="copy">([\s\S]*?)<\/p>\s*<\/div>/)?.[1] ?? "";
    if (!titulo || !fecha || !MES[fecha[2]] || esAviso(boton) || esAviso(textoPlano(copy))) continue;
    const dia = `${fecha[3]}-${dd(MES[fecha[2]])}-${dd(Number(fecha[1]))}`;
    // «Ver vídeo del concierto» es un enlace, no texto del evento
    const descripcion = lineasDe(copy).filter((l) => !/^ver v[ií]deo/i.test(l)).join("\n");
    const imagen = it.match(/<img[^>]*src="([^"]+)"/)?.[1];
    salida.push(candidato(fuente, PALACIO_SANTIAGO, { uid: `${normalizar(titulo).replace(/ /g, "-")}-${dia}`, titulo, dias: [dia], descripcion, imagen, categorias: categoriasPalacio(titulo, descripcion) }, recibido));
  }
  return salida;
}

// ── Sala Capitol ─────────────────────────────────────────────────────────────

/** «5, 6, 7 xaneiro · 22:00h», «15 e 16 xaneiro», «19 decembro · 22.00h» → días y hora (sin año) */
export function fechasCapitol(texto: string): { dias: { dia: number; mes: number }[]; hora?: string } | null {
  const t = normalizar(texto);
  // `normalizar` quita las comas: «5, 6 e 7 xaneiro» → «5 6 e 7 xaneiro»
  const m = t.match(/((?:\d{1,2}\s+(?:[ey]\s+)?)*\d{1,2})\s+(?:de\s+)?([a-z]+)/);
  if (!m || !MES[m[2]]) return null;
  const dias = m[1].split(/\s+(?:[ey]\s+)?/).map(Number).filter((n) => n >= 1 && n <= 31).map((dia) => ({ dia, mes: MES[m[2]] }));
  // La hora del concierto, no la de abrir puertas
  const horas = [...texto.matchAll(/(\d{1,2})[:.](\d{2})\s*h?(?:\s*[–-]\s*([^\n|]+))?/gi)].filter((h) => Number(h[1]) < 24);
  const buena = horas.find((h) => !/portas|puertas/i.test(h[3] ?? "")) ?? horas[0];
  return dias.length ? { dias, ...(buena ? { hora: `${dd(Number(buena[1]))}:${buena[2]}` } : {}) } : null;
}

/** Títulos en mayúsculas «LOS REBELDES + Mad Martín Trío»: tal cual, los arregla una persona */
export function leerCapitol(html: string, fuente: Fuente, hoy = fechaHoraGalicia().slice(0, 10), recibido = fechaHoraGalicia()): Candidato[] {
  const salida: Candidato[] = [];
  for (const fila of html.split(/<div class="et_pb_with_border et_pb_row /).slice(1)) {
    const tituloHtml = fila.match(/class="et_pb_toggle_title">([\s\S]*?)<\/h2>/)?.[1];
    if (!tituloHtml) continue;
    const titulo = textoPlano(tituloHtml);
    const imagen = fila.match(/<img[^>]*src="([^"]+)"/)?.[1];
    const textos = [...fila.matchAll(/class="et_pb_text_inner">([\s\S]*?)<\/div>/g)].map((x) => lineasDe(x[1]));
    const datos = textos.find((ls) => ls.some((l) => fechasCapitol(l))) ?? [];
    const fechas = datos.map(fechasCapitol).find(Boolean);
    const todo = [titulo, ...datos].join(" ");
    if (!titulo || !fechas || esAviso(todo) || /cancelado/i.test(imagen ?? "") || />>>\s*comunicado/i.test(todo)) continue;
    // Con varias horas en líneas separadas («20:00h – portas», «20:30h – concertos») la buena es la del concierto
    const horaLinea = datos.map((l) => l.match(/^(\d{1,2})[:.](\d{2})\s*h?\s*[–-]\s*(.+)$/)).find((h) => h && !/portas|puertas/i.test(h[3]));
    const hora = horaLinea ? `${dd(Number(horaLinea[1]))}:${horaLinea[2]}` : fechas.hora;
    const dias = fechas.dias.map(({ dia, mes }) => `${anioPara(mes, dia, hoy)}-${dd(mes)}-${dd(dia)}`);
    const descripcion = lineasDe(fila.match(/class="et_pb_toggle_content[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "").join("\n");
    const edad = textos.flat().map((l) => normalizar(l).match(/menores de (\d{1,2}) anos/)?.[1]).find(Boolean);
    salida.push(
      candidato(
        fuente,
        SALA_CAPITOL,
        {
          uid: `${normalizar(titulo).replace(/ /g, "-")}-${dias[0]}`,
          titulo,
          dias,
          hora,
          descripcion: descripcion || undefined,
          imagen,
          categorias: categoriasCapitol(titulo, datos.slice(0, 2).join(" "), descripcion),
          ...(edad ? { publico: `Mayores de ${edad} años` } : {}),
          inferido: ["año: la fuente no lo da", ...(dias.length > 1 ? ["varias funciones con la misma hora"] : [])],
        },
        recibido,
      ),
    );
  }
  return salida;
}

IMPORTADORES["palacio-santiago"] = async (f) => leerPalacioSantiago(await (await descargar(f.url_datos!)).text(), f);
IMPORTADORES["sala-capitol"] = async (f) => leerCapitol(await (await descargar(f.url_datos!)).text(), f);
