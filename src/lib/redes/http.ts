// Peticiones a las APIs de las redes: errores legibles (sin tokens en los mensajes) y esperas
export class ErrorRed extends Error {}

/** Quita tokens y claves de un texto antes de guardarlo o enseñarlo */
export const sinSecretos = (t: string) =>
  t.replace(/(access_token|refresh_token|client_secret|fb_exchange_token|code)=[^&\s"]+/gi, "$1=…").replace(/(Bearer|OAuth)\s+[\w.\-~+/]+=*/g, "$1 …");

export async function pedir<T>(url: string, init: RequestInit = {}, quien = "API"): Promise<T> {
  const r = await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(120_000) });
  const texto = await r.text();
  let datos: unknown = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = texto;
  }
  if (!r.ok) {
    const d = datos as { error?: { message?: string; error_user_msg?: string } | string; error_description?: string; message?: string } | null;
    const msg =
      (typeof d?.error === "object" && (d.error.error_user_msg || d.error.message)) ||
      d?.error_description ||
      (typeof d?.error === "string" ? d.error : "") ||
      d?.message ||
      texto.slice(0, 300);
    throw new ErrorRed(sinSecretos(`${quien}: HTTP ${r.status} ${msg}`));
  }
  return datos as T;
}

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
