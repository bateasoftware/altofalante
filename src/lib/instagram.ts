// Publicaciones para Instagram (@hola.altofalante), nivel 1: la web prepara el carrusel y el texto y una persona
// lo sube desde el panel (/admin/instagram). Aquí va la parte pura: qué planes entran, en qué orden y el texto.
import { capitalizar, fechaLarga, hora, primerInicio, rangoFinde, sumarDias, ultimoFin } from "./fechas";
import { tituloEn } from "./i18n/contenido";
import type { Idioma } from "./i18n/idiomas";
import { planesEntre } from "./planes";
import { estadoInscripcion } from "./inscripcion";
import { realce } from "./realce";
import { SITIO } from "./sitio";
import type { Canal, Evento } from "./tipos";

export type TipoPublicacion = "finde" | "semana" | "inscripciones";
export const TIPOS_PUBLICACION: TipoPublicacion[] = ["finde", "semana", "inscripciones"];

/** Instagram admite 10 imágenes por carrusel: portada + 8 planes + cierre */
export const MAX_PLANES = 8;

/** Formato vertical 4:5, el que más ocupa en el feed */
export const TAMANO_INSTAGRAM = { width: 1080, height: 1350 };

export const CUENTA_INSTAGRAM = SITIO.instagram;
export const URL_INSTAGRAM = `https://www.instagram.com/${CUENTA_INSTAGRAM}/`;

/**
 * El cartel solo se publica tal cual si lo mandó el organizador (con su permiso). Los de fuentes automáticas
 * (Cultura de Galicia, datos abiertos…) salen con la ilustración de su categoría. Y solo JPG o PNG (los lee el generador).
 */
const CANALES_CON_PERMISO: Canal[] = ["whatsapp", "formulario", "email"];
export const usarCartel = (e: Pick<Evento, "cartel" | "fuente">) =>
  !!e.cartel && CANALES_CON_PERMISO.includes(e.fuente.canal) && /\.(jpe?g|png)$/i.test(e.cartel);

/** Días que cubre la publicación: el fin de semana que viene (o en curso) o los próximos 7 días (también para las inscripciones que cierran) */
export function rangoPublicacion(tipo: TipoPublicacion, hoy: string): [string, string] {
  return tipo === "finde" ? rangoFinde(hoy) : [hoy, sumarDias(hoy, 6)];
}

/** `inscripcion`: entra porque ese día acaba la inscripción (el evento es más adelante) */
export type Plan = { e: Evento; dia: string; etiqueta?: string; inscripcion?: boolean };

/** Todos los planes del rango, por día y hora (los promocionados y destacados, primero de su día) */
export function candidatos(eventos: Evento[], tipo: TipoPublicacion, hoy: string): Plan[] {
  const [desde, hasta] = rangoPublicacion(tipo, hoy);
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
    titulo: { finde: "Plan de finde", semana: "Esta semana", inscripciones: "Inscripciones que cierran" },
    zona: "en Val Miñor y Vigo",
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
    titulo: { finde: "Plan de fin de semana", semana: "Esta semana", inscripciones: "Inscricións que pechan" },
    zona: "no Val Miñor e Vigo",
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

/** Etiquetas: la zona, los concellos que salen y algún tema; no más de 12 */
export function etiquetas(planes: Plan[], tipo: TipoPublicacion, lang: Idioma): string {
  const t = TEXTOS[lang].etiquetas;
  const set = new Set<string>(["#ValMiñor"]);
  for (const p of planes) set.add(`#${p.e.concello.replace(/\s+/g, "")}`);
  if (tipo === "finde") set.add(t.fin);
  if (tipo === "inscripciones") set.add(t.inscripciones);
  if (planes.some((p) => p.e.categorias.includes("infantil"))) set.add(t.infantil);
  if (planes.some((p) => p.e.categorias.includes("navidad"))) set.add(t.navidad);
  if (planes.some((p) => p.e.categorias.includes("musica"))) set.add(t.musica);
  for (const x of ["#QueHacer", "#Galicia", "#altofalante"]) set.add(x);
  return [...set].slice(0, 12).join(" ");
}

/** El texto de la publicación, listo para pegar */
export function textoPublicacion(o: { tipo: TipoPublicacion; lang: Idioma; hoy: string; dentro: Plan[]; total: number }): string {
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
    `🗓️ ${t.titulo[o.tipo]} ${t.zona} · ${textoRango(desde, hasta, o.lang)}`,
    "",
    ...lineas,
    ...(resto > 0 ? ["", t.mas(resto)] : []),
    "",
    `${t.agenda} ${conPrefijo(o.lang, o.tipo === "finde" ? "/finde" : o.tipo === "inscripciones" ? "/inscripciones" : "")}`,
    `${t.organizas} ${conPrefijo(o.lang, "/enviar")}`,
    "",
    etiquetas(o.dentro, o.tipo, o.lang),
  ].join("\n");
}
