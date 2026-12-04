// Publicaciones para Instagram (@hola.altofalante), nivel 1: la web prepara el carrusel y el texto y una persona
// lo sube desde el panel (/admin/instagram). Aquí va la parte pura: qué planes entran, en qué orden y el texto.
import { capitalizar, fechaLarga, hora, primerInicio, rangoFinde, sumarDias, ultimoFin } from "./fechas";
import { tituloEn } from "./i18n/contenido";
import type { Idioma } from "./i18n/idiomas";
import { esParaNinos, planesEntre } from "./planes";
import { slugConcello } from "./slug";
import { estadoInscripcion } from "./inscripcion";
import { realce } from "./realce";
import { SITIO } from "./sitio";
import type { Evento } from "./tipos";

export type TipoPublicacion = "finde" | "semana" | "inscripciones" | "hoy";
export const TIPOS_PUBLICACION: TipoPublicacion[] = ["finde", "semana", "inscripciones", "hoy"];

/** «hoy» son historias (9:16, una por plan, con enlace a la ficha); el resto, carruseles del feed */
export const esHistoria = (tipo: TipoPublicacion) => tipo === "hoy";

/** Instagram muestra bien unas 10 historias seguidas: portada + 8 planes */
export const MAX_HISTORIAS = 8;

/** Formato de las historias */
export const TAMANO_HISTORIA = { width: 1080, height: 1920 };

/**
 * Temas para un carrusel: con niños, gratis, Navidad o un concello («c:baiona»). Vacío = todos.
 * Sirven para alternar publicaciones sin repetir siempre la misma.
 */
export type Filtro = "" | "ninos" | "gratis" | "navidad" | `c:${string}`;
export const FILTROS_TEMA = ["ninos", "gratis", "navidad"] as const;

export function leerFiltro(v: string): Filtro {
  if ((FILTROS_TEMA as readonly string[]).includes(v)) return v as Filtro;
  return /^c:[a-z0-9-]{1,60}$/.test(v) ? (v as Filtro) : "";
}

/** ¿Es gratis? Solo si el cartel lo dice (precio «gratis», «gratuito», «entrada libre», «de balde»…) */
export const esGratis = (e: Pick<Evento, "precio">) => /gratu[ií]t|gratis|\blibre\b|de balde|^\s*0\s*(€|euros?)?\s*$/i.test(e.precio ?? "");

export function pasaFiltro(e: Evento, f: Filtro): boolean {
  if (!f) return true;
  if (f === "ninos") return esParaNinos(e);
  if (f === "gratis") return esGratis(e);
  if (f === "navidad") return e.categorias.includes("navidad");
  return slugConcello(e.concello) === f.slice(2);
}

/** Instagram admite 20 imágenes por carrusel: portada + 18 planes + cierre */
export const MAX_PLANES = 18;

/** Formato vertical 4:5, el que más ocupa en el feed */
export const TAMANO_INSTAGRAM = { width: 1080, height: 1350 };

export const CUENTA_INSTAGRAM = SITIO.instagram;
export const URL_INSTAGRAM = `https://www.instagram.com/${CUENTA_INSTAGRAM}/`;

/**
 * El mismo cartel que se ve en la web. Los importadores (Cultura de Galicia, datos abiertos…) nunca traen imágenes:
 * si un evento tiene cartel es porque lo mandó el organizador o lo puso una persona en el panel.
 * Cualquier formato (JPG, PNG, WebP): el generador lo convierte a JPEG antes de usarlo.
 */
export const usarCartel = (e: Pick<Evento, "cartel" | "fuente">) => !!e.cartel;

/** Días que cubre la publicación: el fin de semana que viene (o en curso) o los próximos 7 días (también para las inscripciones que cierran) */
export function rangoPublicacion(tipo: TipoPublicacion, hoy: string): [string, string] {
  if (tipo === "hoy") return [hoy, hoy];
  return tipo === "finde" ? rangoFinde(hoy) : [hoy, sumarDias(hoy, 6)];
}

/** `inscripcion`: entra porque ese día acaba la inscripción (el evento es más adelante) */
export type Plan = { e: Evento; dia: string; etiqueta?: string; inscripcion?: boolean };

/** Todos los planes del rango, por día y hora (los promocionados y destacados, primero de su día) */
export function candidatos(todos: Evento[], tipo: TipoPublicacion, hoy: string, filtro: Filtro = ""): Plan[] {
  const [desde, hasta] = rangoPublicacion(tipo, hoy);
  const eventos = todos.filter((e) => pasaFiltro(e, filtro));
  if (tipo === "inscripciones")
    // Inscripciones abiertas que cierran en los próximos 7 días, la que cierra antes primero
    return eventos
      .filter((e) => estadoInscripcion(e, hoy) === "abierta" && e.inscripcion!.hasta! <= hasta)
      .sort((a, b) => a.inscripcion!.hasta!.localeCompare(b.inscripcion!.hasta!) || primerInicio(a).localeCompare(primerInicio(b)))
      .map((e) => ({ e, dia: e.inscripcion!.hasta!, inscripcion: true }));
  const vistos = new Set<string>();
  return planesEntre(eventos, hoy, desde, hasta)
    .flatMap((g) => g.eventos.map((x) => ({ e: x.e, dia: g.dia, etiqueta: x.etiqueta, inscripcion: x.inscripcion })))
    .filter((p) => !vistos.has(p.e.slug) && !!vistos.add(p.e.slug)); // una vez cada evento
}

/**
 * Los que entran en el carrusel: si no caben todos, primero los promocionados (están pagados), luego los destacados
 * y luego el resto por fecha. En el carrusel van por fecha.
 */
export function elegir(planes: Plan[], hoy: string, quitar: string[] = [], max = MAX_PLANES): { dentro: Plan[]; fuera: Plan[] } {
  const peso = (p: Plan) => ({ promocionado: 0, destacado: 1, normal: 2 })[realce(p.e, hoy) ?? "normal"];
  const posibles = planes.filter((p) => !quitar.includes(p.e.slug));
  const prioridad = posibles.map((p, i) => ({ p, i })).sort((a, b) => peso(a.p) - peso(b.p) || a.i - b.i);
  const entran = new Set(prioridad.slice(0, max).map((x) => x.p));
  return { dentro: posibles.filter((p) => entran.has(p)), fuera: planes.filter((p) => !entran.has(p)) };
}

const TEXTOS = {
  es: {
    titulo: { finde: "Plan de finde", semana: "Esta semana", inscripciones: "Inscripciones que cierran", hoy: "Hoy" },
    tema: { ninos: "con niños", gratis: "gratis", navidad: "de Navidad" },
    en: (c: string) => `en ${c}`,
    zona: "en Val Miñor, Vigo y Pontevedra",
    enlace: "Toca el enlace para ver más",
    promocionado: "promocionado",
    inscripcion: (d: string) => `inscripción hasta el ${d}`,
    mas: (n: number) => `…y ${n} ${n === 1 ? "plan más" : "planes más"} en la web.`,
    agenda: "Toda la agenda, con mapa y calendario: enlace en la bio 👉",
    organizas: "¿Organizas algo? Mándanos el cartel por mensaje privado o en",
    desliza: "Desliza →",
    planes: (n: number) => `${n} ${n === 1 ? "plan" : "planes"}`,
    cierre: "Toda la agenda en",
    cierre2: "Fiestas, cine, deporte, mercadillos y planes con niños. Con mapa y calendario.",
    etiquetas: { infantil: "#PlanesConNiños", navidad: "#Navidad", musica: "#MúsicaEnDirecto", fin: "#FinDeSemana", inscripciones: "#Inscripciones" },
  },
  gl: {
    titulo: { finde: "Plan de fin de semana", semana: "Esta semana", inscripciones: "Inscricións que pechan", hoy: "Hoxe" },
    tema: { ninos: "con nenos", gratis: "de balde", navidad: "de Nadal" },
    en: (c: string) => `en ${c}`,
    zona: "no Val Miñor, Vigo e Pontevedra",
    enlace: "Toca a ligazón para ver máis",
    promocionado: "promocionado",
    inscripcion: (d: string) => `inscrición ata o ${d}`,
    mas: (n: number) => `…e ${n} ${n === 1 ? "plan máis" : "plans máis"} na web.`,
    agenda: "Toda a axenda, con mapa e calendario: ligazón na bio 👉",
    organizas: "Organizas algo? Mándanos o cartel por mensaxe privada ou en",
    desliza: "Desliza →",
    planes: (n: number) => `${n} ${n === 1 ? "plan" : "plans"}`,
    cierre: "Toda a axenda en",
    cierre2: "Festas, cine, deporte, mercadiños e plans con nenos. Con mapa e calendario.",
    etiquetas: { infantil: "#PlansConNenos", navidad: "#Nadal", musica: "#MúsicaEnDirecto", fin: "#FinDeSemana", inscripciones: "#Inscricións" },
  },
};
export const textosInstagram = (lang: Idioma) => TEXTOS[lang];

const dominio = () => SITIO.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
const conPrefijo = (lang: Idioma, path: string) => `${dominio()}${lang === "gl" ? "/gl" : ""}${path}`;

/** «viernes 5» */
export const diaCorto = (iso: string, lang: Idioma) => fechaLarga(iso, lang).replace(/ de .*/, "");

/** «5–7 de diciembre» o «29 de noviembre – 5 de diciembre» */
export function textoRango(desde: string, hasta: string, lang: Idioma): string {
  const [, a] = fechaLarga(desde, lang).split(" de ");
  const [, b] = fechaLarga(hasta, lang).split(" de ");
  const d1 = Number(desde.slice(8, 10));
  const d2 = Number(hasta.slice(8, 10));
  if (desde === hasta) return `${d1} de ${a}`;
  return a === b ? `${d1}–${d2} de ${a}` : `${d1} de ${a} – ${d2} de ${b}`;
}

/** «Plan de finde con niños», «Esta semana en Baiona»… El concello va con su nombre tal cual (`nombreConcello`). */
export function tituloPublicacion(tipo: TipoPublicacion, lang: Idioma, filtro: Filtro = "", nombreConcello?: string): string {
  const t = TEXTOS[lang];
  if (!filtro) return t.titulo[tipo];
  if (filtro.startsWith("c:")) return `${t.titulo[tipo]} ${t.en(nombreConcello ?? filtro.slice(2))}`;
  return `${t.titulo[tipo]} ${t.tema[filtro as keyof typeof t.tema]}`;
}

/** Zona de la portada: con un concello elegido, ya va en el título */
export const zonaPublicacion = (lang: Idioma, filtro: Filtro = "") => (filtro.startsWith("c:") ? "" : TEXTOS[lang].zona);

/**
 * Enlace con la marca de dónde viene la visita (`?de=ig-historia`, `?de=ig-bio`). La web la cuenta en Estadísticas
 * (sin cookies) y la quita de la barra de direcciones al llegar.
 */
export function enlaceConOrigen(path: string, de: "ig-historia" | "ig-bio", lang: Idioma = "es"): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${SITIO.url.replace(/\/$/, "")}${lang === "gl" ? "/gl" : ""}${path}${sep}de=${de}`;
}

/** Para las historias: el enlace de cada una, para pegar en el sticker de enlace */
export function textoHistorias(o: { lang: Idioma; dentro: Plan[] }): string {
  const lineas = o.dentro.map((p, i) => `${i + 2}. ${tituloEn(p.e, o.lang)}\n   ${enlaceConOrigen(`/evento/${p.e.slug}`, "ig-historia", o.lang)}`);
  return [`1. Portada\n   ${enlaceConOrigen("/", "ig-historia", o.lang)}`, ...lineas].join("\n\n");
}

/** Máximo de letras que dejamos en el texto del sticker «Enlace» (Instagram corta los largos) */
export const MAX_TEXTO_STICKER = 30;

/** Texto propio del sticker «Enlace» de cada historia: el título, cortado por una palabra si no cabe */
export function textoSticker(titulo: string): string {
  const t = titulo.replace(/\s+/g, " ").trim();
  if (t.length <= MAX_TEXTO_STICKER) return t;
  const corte = t.slice(0, MAX_TEXTO_STICKER - 1);
  const espacio = corte.lastIndexOf(" ");
  return `${(espacio > 12 ? corte.slice(0, espacio) : corte).replace(/[\s,.;:·–-]+$/, "")}…`;
}

/** Sticker de la portada de las historias: lleva a la web */
export const TEXTO_STICKER_PORTADA: Record<Idioma, string> = { es: "Todos los planes", gl: "Todos os plans" };

/** Etiquetas: la zona, los concellos que salen y algún tema; no más de 12 */
export function etiquetas(planes: Plan[], tipo: TipoPublicacion, lang: Idioma, filtro: Filtro = ""): string {
  const t = TEXTOS[lang].etiquetas;
  const set = new Set<string>(["#ValMiñor"]);
  if (filtro === "ninos") set.add(t.infantil);
  if (filtro === "navidad") set.add(t.navidad);
  for (const p of planes) set.add(`#${p.e.concello.replace(/\s+/g, "")}`);
  if (tipo === "finde") set.add(t.fin);
  if (tipo === "inscripciones") set.add(t.inscripciones);
  if (planes.some((p) => p.e.categorias.includes("infantil"))) set.add(t.infantil);
  if (planes.some((p) => p.e.categorias.includes("navidad"))) set.add(t.navidad);
  if (planes.some((p) => p.e.categorias.includes("musica"))) set.add(t.musica);
  for (const x of ["#QueHacer", "#Galicia", "#altofalante"]) set.add(x);
  return [...set].slice(0, 12).join(" ");
}

/** La página de la web que mejor corresponde a la publicación (para el texto y el enlace de la bio) */
export function paginaWeb(tipo: TipoPublicacion, filtro: Filtro = ""): string {
  const concello = filtro.startsWith("c:") ? `/concello/${filtro.slice(2)}` : "";
  if (tipo === "inscripciones") return "/inscripciones";
  if (filtro === "ninos") return `${concello}/ninos`;
  if (tipo === "finde") return `${concello}/finde`;
  return concello;
}

/** El texto de la publicación, listo para pegar */
export function textoPublicacion(o: { tipo: TipoPublicacion; lang: Idioma; hoy: string; dentro: Plan[]; total: number; filtro?: Filtro; nombreConcello?: string }): string {
  const t = TEXTOS[o.lang];
  const [desde, hasta] = rangoPublicacion(o.tipo, o.hoy);
  const lineas = o.dentro.map(({ e, dia, inscripcion }) => {
    if (inscripcion) {
      // Entra por la inscripción: se dice cuándo es el evento y hasta cuándo apuntarse
      const lugar = [e.lugares[0]?.nombre, e.concello].filter(Boolean).join(", ");
      return `▸ ${tituloEn(e, o.lang)} (${t.inscripcion(diaCorto(dia, o.lang))})\n   🗓️ ${capitalizar(textoRango(primerInicio(e).slice(0, 10), ultimoFin(e).slice(0, 10), o.lang))} · 📍 ${lugar}`;
    }
    const h = hora(primerInicio(e));
    const lugar = [e.lugares[0]?.nombre, e.concello].filter(Boolean).join(", ");
    const promo = realce(e, o.hoy) === "promocionado" ? ` (${t.promocionado})` : "";
    return `▸ ${capitalizar(diaCorto(dia, o.lang))}${h && dia === primerInicio(e).slice(0, 10) ? ` · ${h}` : ""} — ${tituloEn(e, o.lang)}${promo}\n   📍 ${lugar}`;
  });
  const resto = o.total - o.dentro.length;
  return [
    `🗓️ ${[tituloPublicacion(o.tipo, o.lang, o.filtro, o.nombreConcello), zonaPublicacion(o.lang, o.filtro)].filter(Boolean).join(" ")} · ${textoRango(desde, hasta, o.lang)}`,
    "",
    ...lineas,
    ...(resto > 0 ? ["", t.mas(resto)] : []),
    "",
    `${t.agenda} ${conPrefijo(o.lang, paginaWeb(o.tipo, o.filtro))}`,
    `${t.organizas} ${conPrefijo(o.lang, "/enviar")}`,
    "",
    etiquetas(o.dentro, o.tipo, o.lang, o.filtro),
  ].join("\n");
}
