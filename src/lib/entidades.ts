// Contactos del panel (/admin/contactos): salas, teatros, concellos, asociaciones, comercios… con quién hablamos,
// cómo leer su programación y en qué punto está la relación (también la comercial). Privado: solo en la base de datos
// (o en privado/contactos.json en local), nunca en git. Son datos de entidades, pero pueden llevar el nombre o el
// teléfono de una persona de contacto: no salen del panel.
import { z } from "zod";

export const TIPOS_ENTIDAD = {
  sala: "Sala de conciertos",
  teatro: "Teatro o auditorio",
  bar: "Bar o café con música",
  concello: "Concello o institución",
  asociacion: "Asociación",
  ampa: "ANPA o centro educativo",
  deporte: "Club deportivo",
  comercio: "Comercio o empresa",
  hosteleria: "Hostelería",
  alojamiento: "Hotel, camping o casa rural",
  cultura: "Librería, biblioteca o museo",
  escuela: "Escuela o academia",
  festival: "Festival o comisión de fiestas",
  medio: "Medio o agregador",
  otro: "Otro",
} as const;
export type TipoEntidad = keyof typeof TIPOS_ENTIDAD;

/** En qué punto está la relación, de menos a más */
export const ESTADOS_ENTIDAD = {
  "sin-contactar": "Sin contactar",
  borrador: "Correo preparado",
  contactado: "Contactado",
  respondio: "Respondió",
  colabora: "Colabora (manda o comparte)",
  descartado: "Descartado",
} as const;
export type EstadoEntidad = keyof typeof ESTADOS_ENTIDAD;

/** Negocio: de «nada» a «cliente» */
export const COMERCIAL = {
  ninguno: "—",
  posible: "Posible cliente",
  propuesta: "Propuesta hecha",
  cliente: "Cliente",
  perdido: "No interesa",
} as const;
export type Comercial = keyof typeof COMERCIAL;

/** ¿Podemos leer su programación nosotros? */
export const ACCESOS = {
  "por-localizar": "Por localizar",
  api: "API o calendario (importable)",
  html: "Página web (revisión manual)",
  js: "Solo en el navegador",
  redes: "Solo en redes",
  bloqueada: "Bloqueada",
  ninguna: "No publica",
} as const;
export type Acceso = keyof typeof ACCESOS;

export const CANALES_CONTACTO = { email: "Correo", instagram: "Instagram", telefono: "Teléfono", whatsapp: "WhatsApp", presencial: "En persona", otro: "Otro" } as const;
export type CanalContacto = keyof typeof CANALES_CONTACTO;

export const PRIORIDADES = { alta: "Alta", media: "Media", baja: "Baja" } as const;

const claves = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const RE_DIA = /^\d{4}-\d{2}-\d{2}$/;
const url = z
  .string()
  .regex(/^https?:\/\/\S+$/, "Tiene que empezar por http:// o https://")
  .optional();

export const NotaSchema = z.strictObject({
  fecha: z.string().regex(RE_DIA),
  canal: z.enum(claves(CANALES_CONTACTO)),
  texto: z.string().min(1).max(2000),
});
export type Nota = z.infer<typeof NotaSchema>;

export const EntidadSchema = z.strictObject({
  id: z.string().min(1),
  nombre: z.string().min(1).max(200),
  tipo: z.enum(claves(TIPOS_ENTIDAD)),
  concello: z.string().max(80).optional(),
  direccion: z.string().max(200).optional(),
  /** Qué hacen (conciertos, teatro, torneos…) */
  actividad: z.string().max(300).optional(),
  // Contacto
  persona: z.string().max(120).optional(),
  email: z.string().max(200).optional(),
  telefono: z.string().max(80).optional(),
  web: url,
  instagram: z.string().max(60).optional(),
  facebook: url,
  // Programación
  programacion: url,
  acceso: z.enum(claves(ACCESOS)).optional(),
  // Vínculos con la web
  /** Nombre de un lugar habitual (/admin/lugares) */
  lugar: z.string().max(120).optional(),
  /** Slug de su página de organizador */
  organizador: z.string().max(120).optional(),
  /** id en data/fuentes.json */
  fuente: z.string().max(80).optional(),
  // Seguimiento
  prioridad: z.enum(claves(PRIORIDADES)),
  estado: z.enum(claves(ESTADOS_ENTIDAD)),
  comercial: z.enum(claves(COMERCIAL)),
  /** Qué le podemos vender u ofrecer (promocionado, widget, informe…) */
  oferta: z.string().max(300).optional(),
  /** €/mes que paga o podría pagar */
  importe: z.number().min(0).max(100000).optional(),
  proximo_paso: z.string().max(300).optional(),
  proximo_fecha: z.string().regex(RE_DIA).optional(),
  /** Campañas o listas: «locales-2026-12», «asociaciones-2026-12»… */
  etiquetas: z.array(z.string().max(40)).max(20),
  notas: z.string().max(5000).optional(),
  /** Lo que hablamos, lo más reciente primero */
  historial: z.array(NotaSchema),
  creado: z.string(),
  actualizado: z.string(),
});
export type Entidad = z.infer<typeof EntidadSchema>;

export const normalizarTexto = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Orden alfabético igual en el servidor y en el navegador (localeCompare cambia según el ICU de cada uno) */
export function compararNombres(a: string, b: string): number {
  const x = normalizarTexto(a);
  const y = normalizarTexto(b);
  return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0;
}

/** Misma entidad si coinciden nombre y concello (sin tildes ni mayúsculas) */
export const claveEntidad = (e: Pick<Entidad, "nombre" | "concello">) => `${normalizarTexto(e.concello ?? "")}|${normalizarTexto(e.nombre)}`;

/** «https://instagram.com/teatro_ensalle/», «@teatro_ensalle» → «teatro_ensalle» */
export function usuarioInstagram(v: string | undefined): string | undefined {
  if (!v?.trim()) return undefined;
  const m = v.trim().match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9_.]+)/i) ?? v.trim().match(/^@?([A-Za-z0-9_.]{1,30})$/);
  return m?.[1].toLowerCase();
}

/** Última vez que hablamos con ellos (por el historial) */
export const ultimoContacto = (e: Pick<Entidad, "historial">) => e.historial.reduce<string | undefined>((m, n) => (!m || n.fecha > m ? n.fecha : m), undefined);

/** ¿Toca hacer algo? Próximo paso con fecha de hoy o pasada */
export const tocaHoy = (e: Pick<Entidad, "proximo_fecha" | "estado">, hoy: string) => !!e.proximo_fecha && e.proximo_fecha <= hoy && e.estado !== "descartado";

/** Contactados hace más de `dias` días sin respuesta: hay que insistir (por otro canal) */
export function sinRespuesta(e: Entidad, hoy: string, dias = 10): boolean {
  if (e.estado !== "contactado") return false;
  const u = ultimoContacto(e);
  return !!u && Date.parse(hoy) - Date.parse(u) >= dias * 864e5;
}

/** Cuenta por estado, para el embudo de la cabecera */
export function embudo(lista: Entidad[]): Record<EstadoEntidad, number> {
  const r = Object.fromEntries(Object.keys(ESTADOS_ENTIDAD).map((k) => [k, 0])) as Record<EstadoEntidad, number>;
  for (const e of lista) r[e.estado]++;
  return r;
}

/** Filas para el CSV de /admin/contactos/csv */
export function filasCsv(lista: Entidad[]): (string | number)[][] {
  const cab = ["nombre", "tipo", "concello", "prioridad", "estado", "comercial", "importe_mes", "persona", "email", "telefono", "web", "instagram", "facebook", "programacion", "acceso", "direccion", "actividad", "lugar", "organizador", "fuente", "oferta", "proximo_paso", "proximo_fecha", "ultimo_contacto", "etiquetas", "notas", "historial"];
  return [
    cab,
    ...lista.map((e) => [
      e.nombre,
      TIPOS_ENTIDAD[e.tipo],
      e.concello ?? "",
      e.prioridad,
      ESTADOS_ENTIDAD[e.estado],
      COMERCIAL[e.comercial],
      e.importe ?? "",
      e.persona ?? "",
      e.email ?? "",
      e.telefono ?? "",
      e.web ?? "",
      e.instagram ?? "",
      e.facebook ?? "",
      e.programacion ?? "",
      e.acceso ? ACCESOS[e.acceso] : "",
      e.direccion ?? "",
      e.actividad ?? "",
      e.lugar ?? "",
      e.organizador ?? "",
      e.fuente ?? "",
      e.oferta ?? "",
      e.proximo_paso ?? "",
      e.proximo_fecha ?? "",
      ultimoContacto(e) ?? "",
      e.etiquetas.join(", "),
      e.notas ?? "",
      e.historial.map((n) => `${n.fecha} (${CANALES_CONTACTO[n.canal]}): ${n.texto}`).join(" | "),
    ]),
  ];
}

/**
 * Junta lo que llega (de una importación) con lo que ya hay: rellena lo vacío, suma etiquetas e historial,
 * y el estado solo avanza (nunca se pierde un «respondió» por volver a importar una lista vieja).
 */
export function fusionar(actual: Entidad, nueva: Entidad): Entidad {
  const orden = Object.keys(ESTADOS_ENTIDAD);
  const r: Entidad = { ...actual };
  for (const [k, v] of Object.entries(nueva) as [keyof Entidad, unknown][]) {
    if (["id", "creado", "actualizado", "historial", "etiquetas", "estado", "notas"].includes(k)) continue;
    if (r[k] === undefined || r[k] === "") (r as Record<string, unknown>)[k] = v;
  }
  if (actual.estado !== "descartado" && orden.indexOf(nueva.estado) > orden.indexOf(actual.estado) && nueva.estado !== "descartado") r.estado = nueva.estado;
  r.etiquetas = [...new Set([...actual.etiquetas, ...nueva.etiquetas])];
  const vistas = new Set(actual.historial.map((n) => `${n.fecha}|${n.texto}`));
  r.historial = [...actual.historial, ...nueva.historial.filter((n) => !vistas.has(`${n.fecha}|${n.texto}`))].sort((a, b) => b.fecha.localeCompare(a.fecha));
  if (nueva.notas && !(actual.notas ?? "").includes(nueva.notas)) r.notas = [actual.notas, nueva.notas].filter(Boolean).join("\n");
  return r;
}
