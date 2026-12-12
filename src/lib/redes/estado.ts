// Publicación automática en redes: qué cuentas están conectadas, qué se publica y lo ya publicado.
// Todo se guarda en la tabla `ajustes` del almacén (privada): nunca en el repositorio.
import { z } from "zod";
import { almacen } from "../almacen";
import type { TipoPublicacion } from "../instagram";

export const REDES = ["instagram", "facebook", "youtube", "tiktok"] as const;
export type Red = (typeof REDES)[number];
export const NOMBRE_RED: Record<Red, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube Shorts", tiktok: "TikTok (borradores)" };

/** Lo que se publica solo. `dias`: 0 domingo … 6 sábado (hora de Galicia) */
export const TAREAS = {
  historias: { nombre: "Historias del día", tipo: "hoy", formato: "historias", dias: [0, 1, 2, 3, 4, 5, 6], redes: ["instagram"] },
  "carrusel-semana": { nombre: "Carrusel «Próximos 7 días» (lunes)", tipo: "semana", formato: "carrusel", dias: [1], redes: ["instagram", "facebook"] },
  "video-semana": { nombre: "Vídeo de la semana (lunes)", tipo: "semana", formato: "video", dias: [1], redes: ["instagram", "facebook", "youtube", "tiktok"] },
  "carrusel-finde": { nombre: "Carrusel «Plan de finde» (jueves)", tipo: "finde", formato: "carrusel", dias: [4], redes: ["instagram", "facebook"] },
  "video-finde": { nombre: "Vídeo del finde (viernes)", tipo: "finde", formato: "video", dias: [5], redes: ["instagram", "facebook", "youtube", "tiktok"] },
} as const satisfies Record<string, { nombre: string; tipo: TipoPublicacion; formato: "historias" | "carrusel" | "video"; dias: number[]; redes: Red[] }>;
export type TareaId = keyof typeof TAREAS;
export const IDS_TAREAS = Object.keys(TAREAS) as TareaId[];

export const ConfigSchema = z.object({
  /** Interruptor general: apagado no se publica nada */
  activo: z.boolean().default(false),
  /** Sin publicar hasta esta fecha (incluida), p. ej. vacaciones */
  pausaHasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  lang: z.enum(["es", "gl"]).default("gl"),
  tareas: z.record(z.string(), z.boolean()).default({}),
  redes: z.record(z.string(), z.boolean()).default({}),
});
export type Config = z.infer<typeof ConfigSchema>;

export const ConexionesSchema = z.object({
  meta: z.object({ paginaId: z.string(), paginaNombre: z.string(), paginaToken: z.string(), igId: z.string(), igUsuario: z.string(), desde: z.string() }).optional(),
  youtube: z.object({ refresh: z.string(), canal: z.string(), desde: z.string() }).optional(),
  tiktok: z
    .object({ access: z.string(), accessCaduca: z.number(), refresh: z.string(), refreshCaduca: z.number(), usuario: z.string(), desde: z.string() })
    .optional(),
});
export type Conexiones = z.infer<typeof ConexionesSchema>;

export const ApunteSchema = z.object({
  fecha: z.string(), // YYYY-MM-DD de Galicia
  hora: z.string(), // ISO
  tarea: z.string(),
  red: z.string(),
  ok: z.boolean(),
  detalle: z.string(),
  enlace: z.string().optional(),
});
export type Apunte = z.infer<typeof ApunteSchema>;
export const MAX_HISTORIAL = 300;

const CLAVES = { config: "redes-config", conexiones: "redes-conexiones", historial: "redes-historial" };

export async function leerConfig(): Promise<Config> {
  const r = ConfigSchema.safeParse((await almacen().ajuste(CLAVES.config)) ?? {});
  return r.success ? r.data : ConfigSchema.parse({});
}
export const guardarConfig = (c: Config) => almacen().guardarAjuste(CLAVES.config, ConfigSchema.parse(c));

export async function leerConexiones(): Promise<Conexiones> {
  const r = ConexionesSchema.safeParse((await almacen().ajuste(CLAVES.conexiones)) ?? {});
  return r.success ? r.data : {};
}
export async function guardarConexion<K extends keyof Conexiones>(red: K, valor: Conexiones[K] | undefined): Promise<void> {
  const actuales = await leerConexiones();
  await almacen().guardarAjuste(CLAVES.conexiones, { ...actuales, [red]: valor });
}

export async function leerHistorial(): Promise<Apunte[]> {
  const r = z.array(ApunteSchema).safeParse((await almacen().ajuste(CLAVES.historial)) ?? []);
  return r.success ? r.data : [];
}
export async function apuntar(nuevos: Apunte[]): Promise<void> {
  if (!nuevos.length) return;
  const todos = [...nuevos, ...(await leerHistorial())].slice(0, MAX_HISTORIAL);
  await almacen().guardarAjuste(CLAVES.historial, todos);
}

/** Día de la semana (0 domingo) de una fecha YYYY-MM-DD */
export const diaSemana = (fecha: string) => new Date(`${fecha}T12:00:00Z`).getUTCDay();

/** Si una tarea está encendida (por defecto, todas) y si una red lo está (por defecto, todas) */
export const tareaActiva = (c: Config, t: TareaId) => c.tareas[t] ?? true;
export const redActiva = (c: Config, r: Red) => c.redes[r] ?? true;

/** Lo que toca publicar `hoy`, con las redes encendidas y conectadas, sin repetir lo que ya salió bien hoy */
export function planDelDia(
  hoy: string,
  c: Config,
  conectadas: Partial<Record<Red, boolean>>,
  historial: Apunte[] = [],
): { tarea: TareaId; redes: Red[] }[] {
  if (!c.activo || (c.pausaHasta && hoy <= c.pausaHasta)) return [];
  const hecho = (t: TareaId, r: Red) => historial.some((a) => a.fecha === hoy && a.tarea === t && a.red === r && a.ok);
  return IDS_TAREAS.filter((t) => tareaActiva(c, t) && (TAREAS[t].dias as readonly number[]).includes(diaSemana(hoy)))
    .map((tarea) => ({ tarea, redes: (TAREAS[tarea].redes as readonly Red[]).filter((r) => redActiva(c, r) && conectadas[r] && !hecho(tarea, r)) }))
    .filter((x) => x.redes.length > 0);
}

/** Qué redes tienen la conexión hecha (Instagram y Facebook comparten la de Meta) */
export const redesConectadas = (cx: Conexiones): Record<Red, boolean> => ({
  instagram: !!cx.meta,
  facebook: !!cx.meta,
  youtube: !!cx.youtube,
  tiktok: !!cx.tiktok && cx.tiktok.refreshCaduca > Date.now(),
});
