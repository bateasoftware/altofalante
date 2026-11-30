// Freno a probar contraseñas del panel a lo bruto: tras 5 fallos desde una IP en 15 minutos, se rechaza sin mirar la clave
// hasta que pase el cuarto de hora. En memoria: en Vercel cada instancia lleva su cuenta, así que es un freno, no un muro
// (el muro es una contraseña larga). La IP solo se usa para esto, no se guarda en ningún sitio.
const VENTANA = 15 * 60 * 1000;
export const MAX_FALLOS = 5;
const fallos = new Map<string, number[]>();

const recientes = (ip: string, ahora: number) => (fallos.get(ip) ?? []).filter((t) => ahora - t < VENTANA);

export function bloqueado(ip: string, ahora = Date.now()): boolean {
  return recientes(ip, ahora).length >= MAX_FALLOS;
}

export function anotarFallo(ip: string, ahora = Date.now()): void {
  fallos.set(ip, [...recientes(ip, ahora), ahora]);
  if (fallos.size > 5000) fallos.delete(fallos.keys().next().value!); // que no crezca sin límite
}

export function olvidar(ip: string): void {
  fallos.delete(ip);
}
