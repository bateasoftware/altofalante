// Publicaciones para Instagram (@hola.altofalante), nivel 1: la web prepara el carrusel y el texto y una persona
// lo sube desde el panel (/admin/instagram). Aquí va la parte pura: qué planes entran, en qué orden y el texto.
import { capitalizar, fechaLarga, hora, primerInicio, rangoFinde, sumarDias, ultimoFin } from "./fechas";
import { tituloEn } from "./i18n/contenido";
import type { Idioma } from "./i18n/idiomas";
import { esGratis, esParaNinos, planesEntre } from "./planes";
import { slugConcello } from "./slug";
import { estadoInscripcion } from "./inscripcion";
import { realce } from "./realce";
import { SITIO } from "./sitio";
import { CATEGORIAS, nombreCategoria } from "./categorias";
import type { GuionVideo, PlanVideo } from "./video-animacion";
import { enZona } from "./zona";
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

/** ¿Es gratis? Vive en planes.ts (lo usan también las páginas de concello) */
export { esGratis };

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
/** Días elegidos a mano (p. ej. solo sábado y domingo, o de sábado a lunes si hay puente): desde y hasta, ambos incluidos */
export type Rango = readonly [string, string];

/** Como mucho una semana y empezando entre `hoy` y dos semanas después; si no, no vale */
export const MAX_DIAS_RANGO = 7;
export function leerRango(desde: string | null | undefined, hasta: string | null | undefined, hoy: string): Rango | undefined {
  const fecha = /^\d{4}-\d{2}-\d{2}$/;
  if (!desde || !hasta || !fecha.test(desde) || !fecha.test(hasta)) return undefined;
  if (desde < hoy || hasta < desde || desde > sumarDias(hoy, 13) || hasta > sumarDias(desde, MAX_DIAS_RANGO - 1)) return undefined;
  return [desde, hasta];
}

/** Solo las publicaciones de varios días (finde y semana) admiten días elegidos a mano */
export const admiteRango = (tipo: TipoPublicacion) => tipo === "finde" || tipo === "semana";

/** Hay puente si los días elegidos para el finde tocan un lunes o un jueves */
export function esPuente(rango: Rango | undefined): boolean {
  if (!rango) return false;
  for (let d = rango[0]; d <= rango[1]; d = sumarDias(d, 1)) {
    const dia = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (dia === 1 || dia === 4) return true;
  }
  return false;
}

export function rangoPublicacion(tipo: TipoPublicacion, hoy: string, rango?: Rango): [string, string] {
  if (rango && admiteRango(tipo)) return [rango[0], rango[1]];
  if (tipo === "hoy") return [hoy, hoy];
  return tipo === "finde" ? rangoFinde(hoy) : [hoy, sumarDias(hoy, 6)];
}

/** `inscripcion`: entra porque ese día acaba la inscripción (el evento es más adelante) */
export type Plan = { e: Evento; dia: string; etiqueta?: string; inscripcion?: boolean };

/** Todos los planes del rango, por día y hora (los promocionados y destacados, primero de su día) */
export function candidatos(todos: Evento[], tipo: TipoPublicacion, hoy: string, filtro: Filtro = "", rango?: Rango): Plan[] {
  const [desde, hasta] = rangoPublicacion(tipo, hoy, rango);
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
    puente: "Plan de puente",
    dias: "Estos días",
    tema: { ninos: "con niños", gratis: "gratis", navidad: "de Navidad" },
    en: (c: string) => `en ${c}`,
    zona: "en la provincia de Pontevedra",
    zonaMixta: "en Pontevedra y los grandes de Galicia",
    zonaFuera: "en Galicia",
    enlace: "Toca el enlace para ver más",
    promocionado: "promocionado",
    inscripcion: (d: string) => `inscripción hasta el ${d}`,
    mas: (n: number) => `…y ${n} ${n === 1 ? "plan más" : "planes más"} en la web.`,
    agenda: "Toda la agenda, con mapa y calendario: enlace en la bio 👉",
    organizas: "¿Organizas algo? Mándanos el cartel por mensaje privado o en",
    desliza: "Desliza →",
    planes: (n: number) => `${n} ${n === 1 ? "plan" : "planes"}`,
    cierre: "Toda la agenda en",
    cierre2: "Fiestas, conciertos y planes con niños de toda la provincia de Pontevedra, y los grandes eventos de Galicia.",
    guarda: "Guárdalo para no perdértelo",
    manda: "¿Organizas algo? Mándanoslo",
    lema: "Todo lo que pasa cerca de ti",
    etiquetas: { infantil: "#PlanesConNiños", navidad: "#Navidad", musica: "#MúsicaEnDirecto", fin: "#FinDeSemana", inscripciones: "#Inscripciones" },
  },
  gl: {
    titulo: { finde: "Plan de fin de semana", semana: "Esta semana", inscripciones: "Inscricións que pechan", hoy: "Hoxe" },
    puente: "Plan de ponte",
    dias: "Estes días",
    tema: { ninos: "con nenos", gratis: "de balde", navidad: "de Nadal" },
    en: (c: string) => `en ${c}`,
    zona: "na provincia de Pontevedra",
    zonaMixta: "en Pontevedra e os grandes de Galicia",
    zonaFuera: "en Galicia",
    enlace: "Toca a ligazón para ver máis",
    promocionado: "promocionado",
    inscripcion: (d: string) => `inscrición ata o ${d}`,
    mas: (n: number) => `…e ${n} ${n === 1 ? "plan máis" : "plans máis"} na web.`,
    agenda: "Toda a axenda, con mapa e calendario: ligazón na bio 👉",
    organizas: "Organizas algo? Mándanos o cartel por mensaxe privada ou en",
    desliza: "Desliza →",
    planes: (n: number) => `${n} ${n === 1 ? "plan" : "plans"}`,
    cierre: "Toda a axenda en",
    cierre2: "Festas, concertos e plans con nenos de toda a provincia de Pontevedra, e os grandes eventos de Galicia.",
    guarda: "Gárdao para non perdelo",
    manda: "Organizas algo? Mándanolo",
    lema: "Todo o que pasa preto de ti",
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

/** «Plan de finde», o «Plan de puente» si los días elegidos tocan lunes o jueves; «Estos días» si en la semana se eligen días sueltos */
export function tituloBase(tipo: TipoPublicacion, lang: Idioma, rango?: Rango): string {
  const t = TEXTOS[lang];
  if (rango && tipo === "finde" && esPuente(rango)) return t.puente;
  if (rango && tipo === "semana") return t.dias;
  return t.titulo[tipo];
}

/** «Plan de finde con niños», «Esta semana en Baiona»… El concello va con su nombre tal cual (`nombreConcello`). */
export function tituloPublicacion(tipo: TipoPublicacion, lang: Idioma, filtro: Filtro = "", nombreConcello?: string, rango?: Rango): string {
  const t = TEXTOS[lang];
  const base = tituloBase(tipo, lang, rango);
  if (!filtro) return base;
  if (filtro.startsWith("c:")) return `${base} ${t.en(nombreConcello ?? filtro.slice(2))}`;
  return `${base} ${t.tema[filtro as keyof typeof t.tema]}`;
}

/**
 * Zona de la portada: con un concello elegido, ya va en el título. Si entran planes de fuera de la provincia
 * (los grandes de Galicia), se dice; sin planes, la provincia.
 */
export function zonaPublicacion(lang: Idioma, filtro: Filtro = "", planes: { e: Pick<Evento, "concello"> }[] = []): string {
  if (filtro.startsWith("c:")) return "";
  const t = TEXTOS[lang];
  const dentro = planes.filter((p) => enZona(p.e.concello)).length;
  if (dentro === planes.length) return t.zona;
  return dentro ? t.zonaMixta : t.zonaFuera;
}

/**
 * Enlace con la marca de dónde viene la visita (`?de=ig-historia`, `?de=ig-bio`). La web la cuenta en Estadísticas
 * (sin cookies) y la quita de la barra de direcciones al llegar.
 */
export function enlaceConOrigen(path: string, de: "ig-historia" | "ig-bio" | "tt-bio", lang: Idioma = "es"): string {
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
  const set = new Set<string>();
  if (planes.some((p) => enZona(p.e.concello))) set.add("#RíasBaixas");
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
export function textoPublicacion(o: { tipo: TipoPublicacion; lang: Idioma; hoy: string; dentro: Plan[]; total: number; filtro?: Filtro; nombreConcello?: string; rango?: Rango }): string {
  const t = TEXTOS[o.lang];
  const [desde, hasta] = rangoPublicacion(o.tipo, o.hoy, o.rango);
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
    `🗓️ ${[tituloPublicacion(o.tipo, o.lang, o.filtro, o.nombreConcello, o.rango), zonaPublicacion(o.lang, o.filtro, o.dentro)].filter(Boolean).join(" ")} · ${textoRango(desde, hasta, o.lang)}`,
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

// --- «Un plan»: un solo evento, para etiquetar a quien lo organiza o actúa (colaboración o mención) ---
// Las invitaciones a colaborar en carruseles con muchos planes no las acepta nadie: no quieren en su perfil una
// publicación con planes de otros. Con un post o una historia solo de lo suyo es más fácil que acepten o lo compartan.

/** Días hacia delante entre los que se elige el plan */
export const DIAS_UN_PLAN = 30;

/** Máximo de colaboradores que deja invitar Instagram en una publicación */
export const MAX_COLABORADORES = 5;

/** Cuentas de Instagram escritas a mano («@sala, grupo» → ["sala", "grupo"]): solo las válidas, sin repetir */
export function leerColaboradores(v: string): string[] {
  const cuentas = v
    .split(/[\s,;]+/)
    .map((x) => x.replace(/^@/, "").trim())
    .filter((x) => /^[A-Za-z0-9._]{1,30}$/.test(x));
  return [...new Set(cuentas.map((x) => x.toLowerCase()))].slice(0, MAX_COLABORADORES);
}

/** Los eventos que se pueden elegir para «Un plan»: con alguna sesión entre hoy y DIAS_UN_PLAN días, por fecha */
export function eventosUnPlan(todos: Evento[], hoy: string): Plan[] {
  return planesEntre(todos, hoy, hoy, sumarDias(hoy, DIAS_UN_PLAN - 1))
    .flatMap((g) => g.eventos.map((x) => ({ e: x.e, dia: g.dia, etiqueta: x.etiqueta, inscripcion: x.inscripcion })))
    .filter((p, i, l) => !p.inscripcion && l.findIndex((q) => q.e.slug === p.e.slug) === i);
}

const EMOJI: Partial<Record<string, string>> = { musica: "🎶", teatro: "🎭", infantil: "🧸", navidad: "🎄", fiestas: "🎉", cine: "🎬", deporte: "🏅", mercadillo: "🛍️", gastronomia: "🍽️", solidario: "🤝" };

const TEXTOS_UNO = {
  es: { titular: "No te lo pierdas", con: "Con", info: "Toda la info, cómo llegar y más planes en", bio: "(enlace en la bio)" },
  gl: { titular: "Non o perdas", con: "Con", info: "Toda a info, como chegar e máis plans en", bio: "(ligazón na bio)" },
};
export const titularUnPlan = (lang: Idioma) => TEXTOS_UNO[lang].titular;

/** «Viernes 12 de diciembre · 21:00» */
export function cuandoUnPlan(e: Evento, dia: string, lang: Idioma): string {
  const h = hora(primerInicio(e));
  return `${capitalizar(fechaLarga(dia, lang))}${h && dia === primerInicio(e).slice(0, 10) ? ` · ${h}` : ""}`;
}

/** Unas pocas frases de la descripción (hasta ~280 letras, cortando por una frase o una palabra) */
export function resumenDescripcion(texto: string | undefined, max = 280): string {
  const t = (texto ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max);
  const punto = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf("! "), corte.lastIndexOf("? "));
  if (punto > max * 0.5) return corte.slice(0, punto + 1);
  return `${corte.slice(0, corte.lastIndexOf(" ")).replace(/[\s,.;:·–-]+$/, "")}…`;
}

/** El texto de la publicación de «Un plan», listo para pegar, con los colaboradores mencionados */
export function textoUnPlan(o: { e: Evento; dia: string; lang: Idioma; hoy: string; colaboradores: string[] }): string {
  const { e, lang } = o;
  const t = TEXTOS_UNO[lang];
  const emoji = EMOJI[e.categorias[0] ?? ""] ?? "✨";
  const lugar = [e.lugares[0]?.nombre, e.concello].filter(Boolean).join(", ");
  const promo = realce(e, o.hoy) === "promocionado" ? ` (${TEXTOS[lang].promocionado})` : "";
  const descripcion = resumenDescripcion(e.descripcion);
  const tags = new Set([`#${e.concello.replace(/\s+/g, "")}`]);
  if (e.categorias.includes("musica")) tags.add(TEXTOS[lang].etiquetas.musica);
  if (e.categorias.includes("infantil")) tags.add(TEXTOS[lang].etiquetas.infantil);
  if (e.categorias.includes("navidad")) tags.add(TEXTOS[lang].etiquetas.navidad);
  if (enZona(e.concello)) tags.add("#RíasBaixas");
  for (const x of ["#QueHacer", "#Galicia", "#altofalante"]) tags.add(x);
  return [
    `${emoji} ${tituloEn(e, lang)}${promo}`,
    "",
    `🗓️ ${cuandoUnPlan(e, o.dia, lang)}`,
    `📍 ${lugar}`,
    ...(descripcion ? ["", descripcion] : []),
    ...(o.colaboradores.length ? ["", `🙌 ${t.con} ${o.colaboradores.map((c) => `@${c}`).join(" ")}`] : []),
    "",
    `${t.info} ${conPrefijo(lang, `/evento/${e.slug}`)} ${t.bio}`,
    "",
    [...tags].join(" "),
  ].join("\n");
}

// --- Vídeos verticales (TikTok, Reels, Shorts): el guion que anima Video.tsx con video-animacion.ts ---

/** Un plan, con lo que necesita el vídeo (el cartel, servido desde el panel para poder grabarlo) */
export function planParaVideo(p: Plan, lang: Idioma, hoy: string): PlanVideo {
  const { e } = p;
  const t = TEXTOS[lang];
  const inicio = primerInicio(e);
  const cat = e.categorias[0] ?? "cultura";
  const r = realce(e, hoy);
  return {
    titulo: tituloEn(e, lang),
    cuando: p.inscripcion
      ? capitalizar(t.inscripcion(diaCorto(p.dia, lang)))
      : `${capitalizar(diaCorto(p.dia, lang))}${hora(inicio) && p.dia === inicio.slice(0, 10) ? ` · ${hora(inicio)}` : ""}`,
    lugar: e.lugares[0]?.nombre && e.lugares[0].nombre !== e.concello ? e.lugares[0].nombre : "",
    concello: e.concello,
    cartel: e.cartel ? `/admin/instagram/cartel?slug=${encodeURIComponent(e.slug)}` : null,
    color: CATEGORIAS[cat]?.color ?? "#16181d",
    categoria: nombreCategoria(cat, lang),
    marca: r === "promocionado" ? t.promocionado : r === "destacado" ? `★ ${e.destacado_etiqueta?.trim() || "Destacado"}` : undefined,
  };
}

const cierreVideo = (lang: Idioma) => ({
  antes: TEXTOS[lang].cierre,
  web: dominio(),
  lema: TEXTOS[lang].lema,
  cuenta: `@${CUENTA_INSTAGRAM}`,
  guarda: TEXTOS[lang].guarda,
});

/** Vídeo de una publicación de planes (finde, semana, inscripciones u hoy): portada, un plan por escena y cierre */
export function guionPlanes(o: { tipo: TipoPublicacion; lang: Idioma; hoy: string; dentro: Plan[]; filtro?: Filtro; nombreConcello?: string; rango?: Rango }): GuionVideo {
  const t = TEXTOS[o.lang];
  const filtro = o.filtro ?? "";
  const [desde, hasta] = rangoPublicacion(o.tipo, o.hoy, o.rango);
  const planes = o.dentro.slice(0, 8);
  const base = tituloBase(o.tipo, o.lang, o.rango);
  const concello = filtro.startsWith("c:");
  return {
    modo: "planes",
    portada: {
      titulo: concello ? `${base} en` : base,
      resaltado: !filtro ? undefined : concello ? (o.nombreConcello ?? filtro.slice(2)) : t.tema[filtro as keyof typeof t.tema],
      zona: zonaPublicacion(o.lang, filtro, planes),
      fechas: o.tipo === "hoy" ? capitalizar(diaCorto(o.hoy, o.lang)) : textoRango(desde, hasta, o.lang),
      cuantos: t.planes(planes.length),
      fondo: filtro === "ninos" ? "sol" : filtro === "gratis" ? "ceo" : filtro === "navidad" ? "tinta" : "rojo",
    },
    planes: planes.map((p) => planParaVideo(p, o.lang, o.hoy)),
    titular: titularUnPlan(o.lang),
    cierre: cierreVideo(o.lang),
  };
}

/** Vídeo de «Un plan»: el cartel grande con zoom lento, la fecha, el título y el cierre */
export function guionUnPlan(p: Plan, lang: Idioma, hoy: string): GuionVideo {
  return {
    modo: "uno",
    portada: { titulo: "", zona: "", fechas: "", cuantos: "", fondo: "tinta" },
    planes: [{ ...planParaVideo(p, lang, hoy), cuando: cuandoUnPlan(p.e, p.dia, lang) }],
    titular: titularUnPlan(lang),
    cierre: cierreVideo(lang),
  };
}

/** Cortinilla de la marca (4 s): para empezar o acabar cualquier vídeo, o como presentación del perfil */
export function guionMarca(lang: Idioma): GuionVideo {
  return { modo: "marca", portada: { titulo: "", zona: "", fechas: "", cuantos: "", fondo: "rojo" }, planes: [], titular: "", cierre: cierreVideo(lang) };
}
