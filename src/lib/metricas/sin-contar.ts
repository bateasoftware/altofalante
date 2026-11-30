// «No contar mis visitas» en este navegador. Se guarda en localStorage (nada sale del dispositivo) y lo respetan Vercel
// Analytics, Speed Insights y las métricas propias. Se activa solo al abrir el panel (/admin), o a mano con
// «/?no-contar=1» en cualquier dispositivo («/?no-contar=0» lo vuelve a contar). Sin "server-only": lo usa el cliente.
export const CLAVE_NO_CONTAR = "altofalante-no-contar";
export const EVENTO_NO_CONTAR = "altofalante:no-contar";

export function noContar(): boolean {
  try {
    return localStorage.getItem(CLAVE_NO_CONTAR) === "1";
  } catch {
    return false;
  }
}

export function fijarNoContar(valor: boolean): void {
  try {
    localStorage.setItem(CLAVE_NO_CONTAR, valor ? "1" : "0");
  } catch {
    // sin almacenamiento: no se puede recordar
  }
  window.dispatchEvent(new Event(EVENTO_NO_CONTAR));
}

/** Al entrar al panel: se activa, salvo que alguien lo haya apagado a propósito (entonces vale «0») */
export function noContarPorDefecto(): void {
  try {
    if (localStorage.getItem(CLAVE_NO_CONTAR) === null) localStorage.setItem(CLAVE_NO_CONTAR, "1");
  } catch {
    // sin almacenamiento
  }
}

/** «?no-contar=1» o «?no-contar=0» en la dirección: lo aplica y quita el parámetro. Devuelve si lo había. */
export function aplicarParametroNoContar(): boolean {
  const url = new URL(window.location.href);
  const v = url.searchParams.get("no-contar");
  if (v !== "1" && v !== "0") return false;
  fijarNoContar(v === "1");
  url.searchParams.delete("no-contar");
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  return true;
}
