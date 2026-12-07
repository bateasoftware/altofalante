// Envío de métricas desde el navegador: se agrupan y se mandan con sendBeacon (no retrasa nada).
// Sin cookies ni almacenamiento: solo se evita contar dos veces lo mismo mientras la página sigue abierta.
import { campanaDe, origenDe, type AccionOrganizador, type TipoMetrica, type Via } from "./modelo";
import { noContar } from "./sin-contar";

const cola: ([TipoMetrica, string] | [TipoMetrica, string, Via])[] = [];
const yaContado = new Set<string>();
let temporizador: ReturnType<typeof setTimeout> | null = null;

function enviar() {
  if (temporizador) clearTimeout(temporizador);
  temporizador = null;
  if (!cola.length) return;
  const cuerpo = JSON.stringify({ e: cola.splice(0, 80) });
  const ok = typeof navigator !== "undefined" && navigator.sendBeacon?.("/api/m", new Blob([cuerpo], { type: "text/plain" }));
  if (!ok) fetch("/api/m", { method: "POST", body: cuerpo, keepalive: true }).catch(() => {});
  if (cola.length) enviar();
}

let escuchando = false;
function alSalir() {
  if (escuchando || typeof window === "undefined") return;
  escuchando = true;
  // Al cerrar o cambiar de pestaña se manda lo que quede
  addEventListener("pagehide", enviar);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && enviar());
}

/** Manda algo suelto al momento (llegadas, organizador) */
function mandar(cuerpo: object) {
  const texto = JSON.stringify({ e: [], ...cuerpo });
  if (!navigator.sendBeacon?.("/api/m", new Blob([texto], { type: "text/plain" }))) fetch("/api/m", { method: "POST", body: texto, keepalive: true }).catch(() => {});
}

/**
 * Registra una métrica. Las vistas e impresiones se cuentan una vez por página abierta;
 * las acciones (cómo llegar, calendario…), cada vez. En los clics, `via` dice desde dónde se abrió la ficha.
 */
export function medir(tipo: TipoMetrica, slug: string, via?: Via) {
  if (typeof window === "undefined" || navigator.webdriver || noContar()) return;
  if (tipo === "vista" || tipo === "impresion") {
    const k = `${tipo}:${slug}:${location.pathname}`;
    if (yaContado.has(k)) return;
    yaContado.add(k);
  }
  alSalir();
  cola.push(tipo === "clic" && via ? [tipo, slug, via] : [tipo, slug]);
  // Las acciones salen enseguida (suelen llevar a otra página); las impresiones, en grupo
  if (tipo !== "impresion" || cola.length >= 40) enviar();
  else temporizador ??= setTimeout(enviar, 4000);
}

let llegadaContada = false;

const MARCAS = ["de", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

/**
 * Una vez por página cargada: si se llega desde fuera (marca `?de=` de nuestros enlaces, `utm_*` de las campañas
 * o la página anterior: Instagram, Facebook, un buscador u otra web), se cuenta, y las marcas se quitan de la
 * dirección para que no se copien al compartir.
 */
export function medirLlegada() {
  if (typeof window === "undefined" || llegadaContada) return;
  llegadaContada = true;
  const url = new URL(location.href);
  const marcas = new URLSearchParams(url.search);
  if (MARCAS.some((m) => url.searchParams.has(m))) {
    for (const m of MARCAS) url.searchParams.delete(m);
    history.replaceState(history.state, "", url);
  }
  if (navigator.webdriver || noContar()) return;
  const origen = origenDe(marcas.get("de"), document.referrer, marcas.get("utm_source"), location.host);
  const campana = campanaDe(marcas);
  if (!origen && !campana) return;
  const slug = /^\/(?:gl\/)?evento\/([a-z0-9-]+)\/?$/.exec(url.pathname)?.[1] ?? "";
  mandar({ ...(origen && { l: [origen, slug] }), ...(campana && { c: [campana, url.pathname.replace(/\/$/, "") || "/"] }) });
}

const organizadorContado = new Set<string>();

/** Visita a la página de un organizador (una vez por página abierta) o clic en su web o redes */
export function medirOrganizador(accion: AccionOrganizador, slug: string) {
  if (typeof window === "undefined" || navigator.webdriver || noContar()) return;
  if (accion === "vista") {
    if (organizadorContado.has(slug)) return;
    organizadorContado.add(slug);
  }
  mandar({ o: [accion, slug] });
}

/** Una página vista (sección e idioma; la dirección exacta no se guarda). En Analitica, a cada cambio de página */
export function medirPagina(ruta: string) {
  if (typeof window === "undefined" || navigator.webdriver || noContar()) return;
  mandar({ p: ruta.replace(/\/$/, "") || "/" });
}

/** Algo que se usó: un filtro de la agenda («filtro:concello:vigo») o un botón del Apalpador («apalpador:estrela») */
export function medirUso(clave: string) {
  if (typeof window === "undefined" || navigator.webdriver || noContar()) return;
  mandar({ u: [clave] });
}
