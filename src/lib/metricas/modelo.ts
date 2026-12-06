// Métricas propias por evento: lo que se puede enseñar (y vender) a organizadores y comercios.
// Sin cookies ni datos personales: solo contadores agregados por día. No se guarda IP, ni navegador, ni identificador.
import { slugConcello } from "../slug";
import type { Evento } from "../tipos";

/** Qué se cuenta */
export const TIPOS = ["vista", "clic", "impresion", "como-llegar", "calendario", "inscripcion", "compartir"] as const;
export type TipoMetrica = (typeof TIPOS)[number];

export const NOMBRE_TIPO: Record<TipoMetrica, string> = {
  vista: "Visitas a la ficha",
  clic: "Clics desde listados",
  impresion: "Apariciones en listados",
  "como-llegar": "Pidieron cómo llegar",
  calendario: "Añadieron al calendario",
  inscripcion: "Fueron a inscribirse",
  compartir: "Compartieron",
};

/**
 * Por qué se agrega cada contador. `origen`: llegadas a la web desde fuera (clave = origen, tipo «vista»);
 * `origen-evento`: las que llegaron directamente a la ficha de un evento (clave = «origen/slug»);
 * `campana`: llegadas con `utm_*` (clave = «source/medium/campaign»); `campana-pagina`: lo mismo con la página («campaña|/ruta»);
 * `via` y `via-evento`: desde dónde se abrió la ficha (lista, mapa o calendario; clave = vía o «vía/slug», tipo «clic»);
 * `pagina-organizador`: visitas a la página pública de un organizador («vista») y clics en su web o redes («clic»).
 */
export type Ambito =
  | "total"
  | "evento"
  | "organizador"
  | "concello"
  | "categoria"
  | "segmento"
  | "origen"
  | "origen-evento"
  | "campana"
  | "campana-pagina"
  | "via"
  | "via-evento"
  | "pagina-organizador";

/** Desde dónde se abre la ficha de un evento */
export const VIAS = ["lista", "mapa", "calendario", "cerca"] as const;
export type Via = (typeof VIAS)[number];
export const esVia = (v: unknown): v is Via => typeof v === "string" && (VIAS as readonly string[]).includes(v);
export const NOMBRE_VIA: Record<Via, string> = { lista: "Lista de la agenda", mapa: "Mapa", calendario: "Calendario", cerca: "Cerca de ti" };

/**
 * De dónde llega una visita. `ig-historia` e `ig-bio` van en los enlaces que preparamos (`?de=…`);
 * `instagram` y `facebook` salen de la página anterior cuando no traen marca (enlaces de otros, mensajes…).
 */
export const ORIGENES = {
  "ig-historia": "Instagram · historias",
  "ig-bio": "Instagram · enlace de la bio",
  instagram: "Instagram · otros enlaces",
  facebook: "Facebook",
  email: "Correo (campañas)",
  buscador: "Buscadores (Google, Bing…)",
  "otra-web": "Otras webs",
} as const;
export type Origen = keyof typeof ORIGENES;
export const esOrigen = (v: unknown): v is Origen => typeof v === "string" && Object.hasOwn(ORIGENES, v);
/** Los que cuentan como «Instagram o Facebook» en los informes */
export const ORIGENES_REDES: Origen[] = ["ig-historia", "ig-bio", "instagram", "facebook"];

const RE_BUSCADOR = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|qwant\.com|startpage\.com|yandex\.[a-z.]+|search\.yahoo\.com|search\.brave\.com)$/;

/**
 * Origen de una visita: la marca `?de=` si es una de las nuestras; si no, `utm_source` (correo, Instagram, Facebook);
 * si no, la web anterior (Instagram, Facebook, un buscador u otra web). `propio`: nuestro host, que no cuenta como «otra web».
 */
export function origenDe(de: string | null, referente: string, utmSource: string | null = null, propio = ""): Origen | null {
  if (esOrigen(de)) return de;
  const utm = (utmSource ?? "").toLowerCase();
  if (/^(e-?mail|correo|newsletter|boletin)$/.test(utm)) return "email";
  if (/^(instagram|ig)$/.test(utm)) return "instagram";
  if (/^(facebook|fb)$/.test(utm)) return "facebook";
  let host = "";
  try {
    host = new URL(referente).hostname;
  } catch {
    return null;
  }
  if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host)) return "facebook";
  if (RE_BUSCADOR.test(host)) return "buscador";
  if (host && host !== propio.replace(/:\d+$/, "")) return "otra-web";
  return null;
}

/** Un trozo de `utm_*` en minúsculas, sin nada raro (para no guardar texto libre); vacío si no vale */
const limpiarUtm = (v: string | null) => {
  const x = (v ?? "").trim().toLowerCase().replace(/\s+/g, "-");
  return /^[a-z0-9_.-]{1,40}$/.test(x) ? x : "";
};

/** La campaña de los enlaces con `utm_*`: «source/medium/campaign» (medium y campaign pueden ir vacíos) o null */
export function campanaDe(p: URLSearchParams): string | null {
  const source = limpiarUtm(p.get("utm_source"));
  if (!source) return null;
  return `${source}/${limpiarUtm(p.get("utm_medium"))}/${limpiarUtm(p.get("utm_campaign"))}`;
}
export const RE_CAMPANA = /^[a-z0-9_.-]{1,40}\/[a-z0-9_.-]{0,40}\/[a-z0-9_.-]{0,40}$/;
/** Página de llegada de una campaña: solo rutas sencillas de la web */
export const RE_RUTA = /^\/[a-z0-9/-]{0,120}$/;

/** Filas de una llegada con campaña (y en qué página aterrizó) */
export function filasDeCampana(campana: string, ruta: string | null, dia: string): Fila[] {
  const filas: Fila[] = [{ dia, ambito: "campana", clave: campana, tipo: "vista", n: 1 }];
  if (ruta) filas.push({ dia, ambito: "campana-pagina", clave: `${campana}|${ruta}`, tipo: "vista", n: 1 });
  return filas;
}

/** Visita a la página de un organizador («vista») o clic en su web o redes («web») */
export type AccionOrganizador = "vista" | "web";
export function filasDeOrganizador(accion: AccionOrganizador, slug: string, dia: string): Fila[] {
  return [{ dia, ambito: "pagina-organizador", clave: slug, tipo: accion === "vista" ? "vista" : "clic", n: 1 }];
}

/** Filas de una llegada desde fuera (y, si fue directamente a una ficha, también para ese evento) */
export function filasDeLlegada(origen: Origen, slug: string | null, dia: string): Fila[] {
  const filas: Fila[] = [{ dia, ambito: "origen", clave: origen, tipo: "vista", n: 1 }];
  if (slug) filas.push({ dia, ambito: "origen-evento", clave: `${origen}/${slug}`, tipo: "vista", n: 1 });
  return filas;
}

/** Una fila de contador: (día, ámbito, clave, tipo) → n */
export type Fila = { dia: string; ambito: Ambito; clave: string; tipo: TipoMetrica; n: number };

export type Hit = { tipo: TipoMetrica; evento: Evento; via?: Via };

import { realce } from "../realce";

export { esDestacado, esPromocionado } from "../realce";

/** Convierte los hits de una petición en filas agregadas (una por día, ámbito, clave y tipo) */
export function filasDeHits(hits: Hit[], dia: string): Fila[] {
  const m = new Map<string, Fila>();
  const sumar = (ambito: Ambito, clave: string, tipo: TipoMetrica) => {
    const k = `${ambito}\u0000${clave}\u0000${tipo}`;
    const f = m.get(k);
    if (f) f.n++;
    else m.set(k, { dia, ambito, clave, tipo, n: 1 });
  };
  for (const { tipo, evento: e, via } of hits) {
    if (via && tipo === "clic") {
      sumar("via", via, tipo);
      sumar("via-evento", `${via}/${e.slug}`, tipo);
      // El mapa no cuenta apariciones: sus clics no entran en «clics desde listados» (estropearían la proporción)
      if (via === "mapa") continue;
    }
    sumar("total", "todo", tipo);
    sumar("evento", e.slug, tipo);
    sumar("concello", slugConcello(e.concello), tipo);
    sumar("segmento", realce(e, dia) ?? "normal", tipo);
    for (const o of new Set(e.organizadores.map(slugConcello))) if (o.replace(/-/g, "")) sumar("organizador", o, tipo);
    for (const c of new Set(e.categorias)) sumar("categoria", c, tipo);
  }
  return [...m.values()];
}

/** Navegadores automáticos, buscadores, previsualizaciones de enlaces y herramientas: no cuentan */
const RE_BOT =
  /bot|crawl|spider|slurp|scrap|preview|facebookexternalhit|whatsapp|telegram|discord|slack|skype|embedly|quora|pinterest|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|python|curl|wget|httpie|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|perl|ruby|php|postman|insomnia|vercel/i;
export const esBot = (ua: string | null) => !ua || ua.length < 20 || RE_BOT.test(ua);

/** Suma filas por una clave (p. ej. para tablas y gráficos) */
export function sumarPor<K extends string>(filas: Fila[], clave: (f: Fila) => K | null): Map<K, Record<TipoMetrica, number>> {
  const m = new Map<K, Record<TipoMetrica, number>>();
  for (const f of filas) {
    const k = clave(f);
    if (k === null) continue;
    const r = m.get(k) ?? (Object.fromEntries(TIPOS.map((t) => [t, 0])) as Record<TipoMetrica, number>);
    r[f.tipo] += f.n;
    m.set(k, r);
  }
  return m;
}
