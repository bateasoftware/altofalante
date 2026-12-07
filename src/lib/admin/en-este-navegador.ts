// «Este navegador es de quien administra»: una marca en localStorage que pone el panel al abrirse y quita la pantalla de entrar
// (al salir se llega ahí). Solo sirve para enseñar atajos como «Editar» en la ficha de un evento: no da ningún permiso.
// El atajo lleva a /admin/editar/<slug>, que comprueba la sesión de verdad (cookie) en el servidor.
// Sin "server-only": lo usa el cliente.
export const CLAVE_ADMIN = "altofalante-admin";
const EVENTO = "altofalante:admin";

export function marcarAdmin(valor: boolean): void {
  try {
    if (valor) localStorage.setItem(CLAVE_ADMIN, "1");
    else localStorage.removeItem(CLAVE_ADMIN);
  } catch {
    // sin almacenamiento
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function esAdminAqui(): boolean {
  try {
    return localStorage.getItem(CLAVE_ADMIN) === "1";
  } catch {
    return false;
  }
}

export function suscribirAdmin(cb: () => void): () => void {
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("storage", cb);
  };
}
