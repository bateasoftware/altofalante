// «Cerca de ti»: planes a menos de X km de un punto, para hoy, dos días o una semana.
// Lógica pura: recibe «ahora» ("YYYY-MM-DDTHH:MM", hora de Galicia) por parámetro; la página lo calcula en el navegador.
// La ubicación nunca sale del navegador: ni a la URL ni al servidor.
import { dia, haTerminado, primerInicio, sinHora, sumarDias, sumarHoras, ultimoFin } from "./fechas";
import { esLargaDuracion } from "./larga-duracion";
import type { Evento, Sesion } from "./tipos";

export type Punto = { lat: number; lng: number };

export const RADIOS = [2, 5, 10, 25] as const;
export type Radio = (typeof RADIOS)[number];
export const RADIO_INICIAL: Radio = 10;
export const esRadio = (v: unknown): v is Radio => RADIOS.includes(Number(v) as Radio);

export const PERIODOS = ["hoy", "2dias", "semana"] as const;
export type Periodo = (typeof PERIODOS)[number];
export const esPeriodo = (v: unknown): v is Periodo => typeof v === "string" && (PERIODOS as readonly string[]).includes(v);

/** Una sesión con hora y sin fin se da por terminada a las 2 horas de empezar */
export const DURACION_SUPUESTA_H = 2;

/** Distancia en km entre dos puntos (haversine) */
export function distanciaKm(a: Punto, b: Punto): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Distancia al lugar más cercano del evento */
export function kmAlEvento(e: Pick<Evento, "lugares">, p: Punto): number {
  return Math.min(...e.lugares.map((l) => distanciaKm(p, l)));
}

/** Cuándo acaba una sesión: su fin; si no tiene, al acabar el día (sin hora) o a las 2 horas (con hora) */
export function finSesion(s: Sesion): string {
  if (s.fin) return s.fin;
  return sinHora(s.inicio) ? s.inicio : sumarHoras(s.inicio, DURACION_SUPUESTA_H);
}

/** Último día (incluido) que entra en el periodo */
export function hastaDelPeriodo(hoy: string, periodo: Periodo): string {
  return sumarDias(hoy, periodo === "hoy" ? 0 : periodo === "2dias" ? 1 : 6);
}

/** Primera sesión que aún no ha terminado y empieza dentro del periodo */
export function proximaSesion(e: Pick<Evento, "sesiones">, ahora: string, hasta: string): Sesion | null {
  return e.sesiones.find((s) => !haTerminado(finSesion(s), ahora) && dia(s.inicio) <= hasta) ?? null;
}

/** ¿Está pasando ya? Ha empezado (con hora, o un día anterior) y no ha terminado */
export function estaEnCurso(s: Sesion, ahora: string): boolean {
  if (haTerminado(finSesion(s), ahora)) return false;
  return sinHora(s.inicio) ? s.inicio < dia(ahora) : s.inicio <= ahora;
}

export type PlanCerca = { e: Evento; km: number; sesion: Sesion; enCurso: boolean };

/**
 * Planes a menos de `radio` km de `p` entre ahora y el final del periodo, por hora y luego por cercanía.
 * Lo que ya terminó hoy no sale. Las exposiciones y eventos largos van aparte (`abiertas`), por cercanía.
 * `masCercano`: la distancia al plan más próximo fuera del radio, para sugerir ampliarlo si no hay nada.
 */
export function planesCerca(
  eventos: Evento[],
  p: Punto,
  radio: number,
  periodo: Periodo,
  ahora: string,
): { planes: PlanCerca[]; abiertas: { e: Evento; km: number }[]; masCercano: number | null } {
  const hoy = dia(ahora);
  const hasta = hastaDelPeriodo(hoy, periodo);
  const planes: PlanCerca[] = [];
  const abiertas: { e: Evento; km: number }[] = [];
  let masCercano: number | null = null;
  for (const e of eventos) {
    if (!e.lugares.length) continue;
    const largo = esLargaDuracion(e);
    const sesion = largo ? null : proximaSesion(e, ahora, hasta);
    const abiertaLarga = largo && dia(primerInicio(e)) <= hasta && !haTerminado(ultimoFin(e), ahora);
    if (!sesion && !abiertaLarga) continue;
    const km = kmAlEvento(e, p);
    if (km > radio) {
      masCercano = masCercano === null ? km : Math.min(masCercano, km);
      continue;
    }
    if (sesion) planes.push({ e, km, sesion, enCurso: estaEnCurso(sesion, ahora) });
    else abiertas.push({ e, km });
  }
  // Lo que ya está pasando, primero; después por hora de inicio (los de todo el día, al principio de su día) y por cercanía
  const clave = (x: PlanCerca) => (x.enCurso ? "0" : x.sesion.inicio);
  planes.sort((a, b) => clave(a).localeCompare(clave(b)) || a.km - b.km);
  abiertas.sort((a, b) => a.km - b.km);
  return { planes, abiertas, masCercano: planes.length || abiertas.length ? null : masCercano };
}

/** "850 m", "1,2 km", "12 km" */
export function textoKm(km: number, lang: "es" | "gl" = "es"): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  const n = km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
  return `${n.toLocaleString(lang === "gl" ? "gl-ES" : "es-ES")} km`;
}
