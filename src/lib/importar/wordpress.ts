// Importadores de programaciones en WordPress que no publican un calendario completo:
// - Auditorio Mar de Vigo (Modern Events Calendar): la API da la lista; la fecha y la hora, la ficha de cada evento.
// - Cultura Pontevedra (EventON): la API da la lista y el texto; en los conciertos de bares la fecha va en el texto
//   («Data: 06/12/2026 … Hora inicio: 17:30 … Nome do establecemento: …») y en el resto, en la ficha (data-time, en UTC).
// Solo se leen los publicados más recientes y no se vuelve a pedir la ficha de lo que ya llegó. Nunca se copia la descripción.
import { fechaHoraGalicia } from "../fechas";
import type { Fuente } from "../fuentes";
import type { EventoBorrador, Lugar } from "../tipos";
import { categoriasDe, descargar, IMPORTADORES, idiomaDe, resumenPropio, slugDe, type Candidato, type Saltar } from "./importadores";
import { ubicar } from "./ubicar";

/** Cuántos de los últimos publicados se miran cada día */
const RECIENTES = 40;
/** Pausa entre fichas, para no cargar la web de nadie */
const PAUSA_MS = 600;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ENTIDADES: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", euro: "€",
  laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", iexcl: "¡", iquest: "¿", ordf: "ª", ordm: "º", middot: "·",
};
// Letras con tilde, diéresis, eñe y cedilla: «&oacute;», «&Ntilde;», «&uuml;»…
const MARCAS: Record<string, string> = { acute: "\u0301", grave: "\u0300", uml: "\u0308", tilde: "\u0303", cedil: "\u0327", circ: "\u0302" };
const letraConMarca = (n: string) => {
  const m = n.match(/^([a-zA-Z])(acute|grave|uml|tilde|cedil|circ)$/);
  return m ? (m[1] + MARCAS[m[2]]).normalize("NFC") : undefined;
};
/** HTML → texto plano. Con `lineas`, cada párrafo o <br> queda en su línea */
export function textoPlano(html: string, { lineas = false } = {}): string {
  const t = html
    .replace(lineas ? /<\/p>|<br\s*\/?>/gi : /$^/, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n.toLowerCase()] ?? letraConMarca(n) ?? m);
  if (!lineas) return t.replace(/\s+/g, " ").trim();
  return t
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** Entrada de la API de WordPress (/wp-json/wp/v2/<tipo>) */
export type EntradaWP = {
  id: number;
  date?: string;
  link: string;
  title: { rendered: string };
  content?: { rendered: string };
  _embedded?: { "wp:featuredmedia"?: { source_url?: string; media_details?: { sizes?: Record<string, { source_url?: string }> } }[] };
};

/** La imagen destacada de una entrada (pedida con `_embed=wp:featuredmedia`): la «large» o, si no hay, la original */
export function imagenDestacada(e: EntradaWP): string | undefined {
  const m = e._embedded?.["wp:featuredmedia"]?.[0];
  const url = m?.media_details?.sizes?.large?.source_url ?? m?.source_url;
  return url && /^https?:\/\/\S+$/.test(url) ? url : undefined;
}

type Datos = { inicio: string; fin?: string; sinHora: boolean; lugar?: string; direccion?: string; nota?: string };

function candidato(e: EntradaWP, d: Datos, fuente: Fuente, lugar: Lugar, concello: string, parroquia: string | undefined, recibido: string): Candidato {
  const titulo = textoPlano(e.title.rendered).replace(/\s*[–-]\s*$/, "");
  const cats = categoriasDe(titulo, textoPlano(e.content?.rendered ?? "").slice(0, 300));
  const idioma = idiomaDe(`${titulo} ${textoPlano(e.content?.rendered ?? "").slice(0, 400)}`);
  const inferido = ["resumen", "categorías"];
  if (idioma === "gl") inferido.push("título en castellano (está en gallego)");
  if (lugar.aprox) inferido.push("coordenadas");
  if (d.sinHora) inferido.push("hora: la fuente no la da");
  if (titulo === titulo.toUpperCase()) inferido.push("título en mayúsculas, como en la fuente");
  if (d.nota) inferido.push(d.nota);
  const uid = String(e.id);
  const evento: EventoBorrador = {
    slug: slugDe(titulo, d.inicio),
    titulo,
    ...(idioma === "gl" ? { titulo_gl: titulo } : {}),
    resumen: resumenPropio(cats, lugar.nombre, concello),
    sesiones: [{ inicio: d.inicio, ...(d.fin ? { fin: d.fin } : {}) }],
    lugares: [lugar],
    concello,
    ...(parroquia ? { parroquia } : {}),
    organizadores: [],
    categorias: cats,
    idioma,
    fuente: { canal: "datos-abiertos", recibido, id_fuente: fuente.id, uid, url: e.link, ...(fuente.atribucion ? { atribucion: fuente.atribucion } : {}) },
    inferido,
    confianza: 0.7,
  };
  return { uid, evento };
}

async function recientes(fuente: Fuente): Promise<EntradaWP[]> {
  const url = new URL(fuente.url_datos!);
  url.searchParams.set("per_page", String(RECIENTES));
  url.searchParams.set("_fields", "id,date,link,title,content,_links,_embedded");
  url.searchParams.set("_embed", "wp:featuredmedia");
  return (await (await descargar(url.toString())).json()) as EntradaWP[];
}

/* ───────── Auditorio Mar de Vigo ───────── */

/** La imagen principal de una ficha (og:image o la `image` del JSON-LD), si es una dirección http(s) */
export function imagenFicha(html: string): string | undefined {
  const og = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/)?.[1] ?? html.match(/"@type"\s*:\s*"Event"[\s\S]*?"image"\s*:\s*"([^"]+)"/)?.[1];
  const url = og?.replace(/&amp;/g, "&").trim();
  return url && /^https?:\/\/\S+$/.test(url) ? url : undefined;
}

/**
 * Auditorio Mar de Vigo (Avenida de Beiramar 59), con el mismo nombre que en /admin/lugares: al importar toma de allí
 * las coordenadas revisadas (si cambias el nombre del lugar habitual, cámbialo también aquí)
 */
export const MAR_DE_VIGO: Lugar = { nombre: "Auditorio Palacio de Congresos Mar de Vigo", direccion: "Avenida de Beiramar, 59", lat: 42.231438, lng: -8.734437 };

/** «5:00 pm» → «17:00» */
export function hora12(t: string): string | null {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})\s*([ap])\.?\s*m\.?$/i);
  if (!m) return /^\d{1,2}:\d{2}$/.test(t.trim()) ? t.trim().padStart(5, "0") : null;
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "p") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/**
 * Ficha de Modern Events Calendar → fechas. El día sale del JSON-LD (Event.startDate/endDate) y la hora del bloque
 * «Hora» de la página («5:00 pm» o «5:00 pm - 7:00 pm»). Su iCal pone la hora local con «Z», así que no se usa.
 */
export function fechasMEC(html: string): Datos | null {
  const ini = html.match(/"startDate"\s*:\s*"(\d{4}-\d{2}-\d{2})/)?.[1];
  if (!ini) return null;
  const finDia = html.match(/"endDate"\s*:\s*"(\d{4}-\d{2}-\d{2})/)?.[1];
  const bloque = html.match(/class="mec-single-event-time"[\s\S]*?<abbr class="mec-events-abbr">([^<]*)<\/abbr>/)?.[1] ?? "";
  const [h1, h2] = bloque.split(/\s+-\s+/).map((t) => hora12(t));
  const varios = finDia && finDia > ini;
  if (!h1) return { inicio: ini, ...(varios ? { fin: finDia } : {}), sinHora: true };
  const fin = varios ? `${finDia}${h2 ? `T${h2}` : ""}` : h2 && h2 > h1 ? `${ini}T${h2}` : undefined;
  return { inicio: `${ini}T${h1}`, ...(fin ? { fin } : {}), sinHora: false };
}

export async function importarMarDeVigo(fuente: Fuente, saltar: Saltar = async () => false, recibido = fechaHoraGalicia()): Promise<Candidato[]> {
  const u = ubicar("Vigo")!;
  const salida: Candidato[] = [];
  for (const e of await recientes(fuente)) {
    if (await saltar(String(e.id))) continue;
    await esperar(PAUSA_MS);
    try {
      const html = await (await descargar(e.link)).text();
      const d = fechasMEC(html);
      const cartel = imagenFicha(html) ?? imagenDestacada(e);
      if (d) salida.push({ ...candidato(e, d, fuente, MAR_DE_VIGO, "Vigo", u.parroquia, recibido), ...(cartel ? { cartel } : {}) });
    } catch (err) {
      console.error(`[mar-de-vigo] ${e.link}: ${(err as Error).message}`);
    }
  }
  return salida;
}

/* ───────── Cultura Pontevedra ───────── */

/** En gallego, empezando en domingo como getUTCDay */
const DIAS_SEMANA = ["domingo", "luns", "martes", "mércores", "xoves", "venres", "sábado"];
const diaSemana = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();

/**
 * Cabecera que el Concello pone a los conciertos en bares:
 * «Data: 06/12/2026 (domingo)», «Hora inicio: 17:30», «Hora remate: 20:30», «Nome do establecemento: Nasantiña», «Enderezo: Rúa Santiña nº35»,
 * cada cosa en su línea (texto sacado con `textoPlano(html, { lineas: true })`)
 */
export function cabeceraPontevedra(texto: string, publicado?: string): Datos | null {
  const f = texto.match(/Data\s*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(?:\((\p{L}+)\))?/u);
  if (!f) return null;
  let dia = `${f[3]}-${f[2].padStart(2, "0")}-${f[1].padStart(2, "0")}`;
  // A veces se equivocan de año («03/12/2027 (xoves)», publicado en noviembre de 2026): si la fecha queda a más de
  // seis meses de la publicación y con el año anterior cuadra el día de la semana, se corrige. Si no cuadra, solo se avisa.
  let nota: string | undefined;
  const semana = f[4] ? DIAS_SEMANA.indexOf(f[4].toLowerCase()) : -1;
  if (semana >= 0 && diaSemana(dia) !== semana) {
    const anterior = `${Number(f[3]) - 1}${dia.slice(4)}`;
    const lejos = publicado && Date.parse(dia) - Date.parse(publicado.slice(0, 10)) > 183 * 864e5;
    if (lejos && diaSemana(anterior) === semana && anterior >= publicado.slice(0, 10)) {
      nota = `fecha: la fuente dice ${dia.slice(0, 4)}, pero «${f[4]}» cuadra con ${anterior.slice(0, 4)}`;
      dia = anterior;
    } else nota = `fecha: la fuente dice «${f[4]}» y no cuadra con el día`;
  }
  const hi = texto.match(/Hora inicio\s*:\s*(\d{1,2}[:.]\d{2})/)?.[1].replace(".", ":").padStart(5, "0");
  const hf = texto.match(/Hora remate\s*:\s*(\d{1,2}[:.]\d{2})/)?.[1].replace(".", ":").padStart(5, "0");
  const lugar = texto.match(/Nome do establecemento\s*:[ \t]*(.+)/)?.[1].trim();
  const direccion = texto.match(/Enderezo\s*:[ \t]*(.+)/)?.[1].trim().replace(/[.,]?\s*Pontevedra$/i, "");
  // Remate a medianoche o antes de empezar: acaba al día siguiente, se deja sin fin
  const fin = hi && hf && hf > hi ? `${dia}T${hf}` : undefined;
  return { inicio: hi ? `${dia}T${hi}` : dia, ...(fin ? { fin } : {}), sinHora: !hi, lugar, direccion: direccion?.slice(0, 120), ...(nota ? { nota } : {}) };
}

/** Ficha de EventON → fechas. `data-time="inicio-fin"` en segundos UTC; el lugar, en el enlace a Google Calendar */
export function fechasEventON(html: string): Datos | null {
  const m = html.match(/data-time="(\d+)-(\d+)"/);
  if (!m) return null;
  const inicio = fechaHoraGalicia(new Date(Number(m[1]) * 1000));
  const fin = fechaHoraGalicia(new Date(Number(m[2]) * 1000));
  const lugar = html.match(/[?&]location=([^&'"]+)/)?.[1];
  return {
    inicio,
    ...(fin > inicio ? { fin } : {}),
    sinHora: false,
    lugar: lugar ? decodeURIComponent(lugar.replace(/\+/g, " ")).trim() || undefined : undefined,
    nota: "fecha tomada de la ficha: comprobar (puede ser un programa con varias fechas)",
  };
}

export async function importarCulturaPontevedra(fuente: Fuente, saltar: Saltar = async () => false, recibido = fechaHoraGalicia()): Promise<Candidato[]> {
  const salida: Candidato[] = [];
  for (const e of await recientes(fuente)) {
    if (await saltar(String(e.id))) continue;
    let d = cabeceraPontevedra(textoPlano(e.content?.rendered ?? "", { lineas: true }), e.date);
    if (!d) {
      await esperar(PAUSA_MS);
      try {
        d = fechasEventON(await (await descargar(e.link)).text());
      } catch (err) {
        console.error(`[cultura-pontevedra] ${e.link}: ${(err as Error).message}`);
      }
    }
    if (!d) continue;
    const u = (d.lugar && ubicar(`${d.lugar} - Pontevedra`)) || ubicar("Pontevedra")!;
    // Si no es un lugar conocido, el nombre que da la fuente (con la dirección) y el centro de la ciudad, aproximado
    const lugar: Lugar = u.lugar.aprox && d.lugar ? { ...u.lugar, nombre: d.lugar.slice(0, 80), ...(d.direccion ? { direccion: d.direccion } : {}) } : u.lugar;
    const cartel = imagenDestacada(e);
    salida.push({ ...candidato(e, d, fuente, lugar, u.concello, u.parroquia, recibido), ...(cartel ? { cartel } : {}) });
  }
  return salida;
}

IMPORTADORES["mar-de-vigo"] = (f, saltar) => importarMarDeVigo(f, saltar);
IMPORTADORES["cultura-pontevedra"] = (f, saltar) => importarCulturaPontevedra(f, saltar);
