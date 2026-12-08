// «Guardar planes»: los eventos que alguien guarda se quedan solo en su navegador (localStorage), sin cuentas ni
// cookies, y nunca van al servidor (al pedir sus datos solo viajan los slugs, que son públicos). /guardados los enseña.
const CLAVE = "altofalante-guardados";
const EVENTO = "altofalante-guardados";
/** Tope para que la lista (y la petición de sus datos) no crezca sin fin */
export const MAX_GUARDADOS = 100;
const RE_SLUG = /^[a-z0-9-]{1,120}$/;

/** Limpia lo leído de localStorage: solo slugs válidos, sin repetidos, como mucho MAX_GUARDADOS (los últimos) */
export function limpiarGuardados(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((s): s is string => typeof s === "string" && RE_SLUG.test(s)))].slice(-MAX_GUARDADOS);
}

let cache: { raw: string | null; lista: string[] } = { raw: null, lista: [] };

/** La lista guardada en este navegador (la misma referencia mientras no cambie, para useSyncExternalStore) */
export function leerGuardados(): string[] {
  if (typeof window === "undefined") return [];
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CLAVE);
  } catch {
    return cache.lista;
  }
  if (raw === cache.raw) return cache.lista;
  let lista: string[] = [];
  try {
    lista = limpiarGuardados(JSON.parse(raw ?? "[]"));
  } catch {
    lista = [];
  }
  cache = { raw, lista };
  return lista;
}

function escribir(lista: string[]) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(limpiarGuardados(lista)));
  } catch {
    // Navegación privada o sin espacio: no se guarda, sin romper nada
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Guarda o quita un evento; devuelve si queda guardado */
export function alternarGuardado(slug: string): boolean {
  const lista = leerGuardados();
  const esta = lista.includes(slug);
  escribir(esta ? lista.filter((s) => s !== slug) : [...lista, slug]);
  return !esta;
}

export function quitarGuardados(slugs: string[]) {
  escribir(leerGuardados().filter((s) => !slugs.includes(s)));
}

/** Avisa de cambios en esta pestaña y en otras */
export function suscribirGuardados(aviso: () => void): () => void {
  window.addEventListener(EVENTO, aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener(EVENTO, aviso);
    window.removeEventListener("storage", aviso);
  };
}
