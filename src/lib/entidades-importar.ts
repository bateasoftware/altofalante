// Convierte los listados de trabajo en CSV (separados por «;», los de privado/) en contactos del panel.
// Entiende los tres formatos que hemos usado: difusión a asociaciones, locales con movimiento y locales de la provincia.
import { randomUUID } from "node:crypto";
import { normalizarTexto, usuarioInstagram, type Acceso, type Entidad, type EstadoEntidad, type TipoEntidad } from "./entidades";

/** CSV con «;» y comillas dobles; quita el BOM. Devuelve una fila por objeto con las cabeceras como claves */
export function leerCsv(texto: string): Record<string, string>[] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let comillas = false;
  const t = texto.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ";") {
      fila.push(celda);
      celda = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda);
      if (fila.some((x) => x.trim())) filas.push(fila);
      fila = [];
      celda = "";
    } else celda += c;
  }
  fila.push(celda);
  if (fila.some((x) => x.trim())) filas.push(fila);
  const [cab, ...resto] = filas;
  return resto.map((f) => Object.fromEntries(cab.map((k, i) => [k.trim(), (f[i] ?? "").trim()])));
}

const TIPOS: [RegExp, TipoEntidad][] = [
  [/teatro|auditorio/, "teatro"],
  [/sala/, "sala"],
  [/\b(bar|cafe|pub|cerve)/, "bar"],
  [/concello|institucion|xunta|deputacion/, "concello"],
  [/anpa|ampa|educativa|colexio|ies\b/, "ampa"],
  [/deport|club/, "deporte"],
  [/comerci|empresa/, "comercio"],
  [/hotel|camping|rural|alberg/, "alojamiento"],
  [/libreri|bibliotec|museo/, "cultura"],
  [/escuela|escola|academia|conservatorio/, "escuela"],
  [/festival|festa|fiesta|comision/, "festival"],
  [/hosteler|restaurante/, "hosteleria"],
  [/agenda del concello/, "concello"],
];

export function tipoDe(...textos: string[]): TipoEntidad {
  const t = normalizarTexto(textos.join(" "));
  return TIPOS.find(([re]) => re.test(t))?.[1] ?? "asociacion";
}

export function accesoDe(texto: string): Acceso | undefined {
  const t = normalizarTexto(texto);
  if (!t) return undefined;
  if (/\bapi\b|ical|via cultura/.test(t)) return "api";
  if (/javascript/.test(t)) return "js";
  if (/bloquead|anti bots/.test(t)) return "bloqueada";
  if (/html/.test(t)) return "html";
  if (/sin listado|redes|instagram/.test(t)) return "redes";
  return "por-localizar";
}

/** Correo de una celda «contacto» que puede traer correo o teléfono */
const RE_CORREO = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const RE_TEL = /^[+\d][\d\s–/-]{6,}$/;

/** Mismo correo aunque cambien los puntos del usuario («concelleria.deportes» y «concelleriadeportes») */
export const mismoCorreo = (a: string, b: string) => {
  const n = (s: string) => {
    const [u, d] = s.trim().toLowerCase().split("@");
    return `${u.replace(/[._-]/g, "")}@${d}`;
  };
  return !!a && !!b && n(a) === n(b);
};

export type OpcionesImportar = {
  /** Etiqueta de campaña que se pone a todos («locales-2026-12») */
  etiqueta?: string;
  /** Correos a los que ya escribimos, con la fecha del envío */
  enviados?: { correos: string[]; fecha: string; texto: string };
  /** Fuentes de data/fuentes.json, para enlazar por nombre */
  fuentes?: { id: string; nombre: string }[];
  ahora?: string;
};

/** Una fila de cualquiera de los listados → contacto nuevo (sin id definitivo hasta fusionar) */
export function desdeFila(f: Record<string, string>, o: OpcionesImportar = {}): Entidad | null {
  const nombre = f.nombre?.trim();
  if (!nombre) return null;
  const ahora = o.ahora ?? new Date().toISOString();
  const celdaContacto = f.contacto ?? "";
  const email = (f.email || celdaContacto.match(RE_CORREO)?.[0] || "").trim() || undefined;
  const telefono = (f.telefono || (RE_TEL.test(celdaContacto) ? celdaContacto : "")).trim() || undefined;
  const enlace = f.enlace || "";
  const esFacebook = /facebook\.com/i.test(enlace);
  const web = f.web || (!esFacebook && /^https?:\/\//.test(enlace) ? enlace : "");
  const notas = [f.notas, f.como_leerla && `Cómo leer la programación: ${f.como_leerla}`, f.en_altofalante === "sí" && "Ya tiene eventos en altofalante.", f.fuente && /^https?:/.test(f.fuente) && `Datos sacados de ${f.fuente}`]
    .filter(Boolean)
    .join("\n");

  let estado: EstadoEntidad = "sin-contactar";
  const historial: Entidad["historial"] = [];
  if (/borrador en gmail/i.test(f.notas ?? "")) estado = "borrador";
  if (f.escrito_el) {
    estado = "contactado";
    if (/^\d{4}-\d{2}-\d{2}$/.test(f.escrito_el)) historial.push({ fecha: f.escrito_el, canal: "email", texto: "Correo de presentación" });
  }
  if (email && o.enviados?.correos.some((c) => mismoCorreo(c, email))) {
    estado = "contactado";
    historial.push({ fecha: o.enviados.fecha, canal: "email", texto: o.enviados.texto });
  }
  if (f.respuesta) estado = "respondio";
  // Si el borrador ya se envió, la nota «Borrador en Gmail…, sin enviar» sobra
  const notasFinales = estado === "borrador" ? notas : notas.replace(/\s*\|?\s*Borrador en Gmail \([^)]*\),? sin enviar\.?/gi, "").trim();

  const acceso = accesoDe(f.acceso ?? "");
  const fuente = o.fuentes?.find((x) => normalizarTexto(x.nombre).includes(normalizarTexto(nombre)) && normalizarTexto(nombre).length > 6)?.id;
  const prioridad = f.prioridad === "alta" || f.prioridad === "baja" ? f.prioridad : acceso === "api" ? "alta" : "media";
  const url = (v: string) => (/^https?:\/\/\S+$/.test(v) ? v : undefined);

  return {
    id: randomUUID(),
    nombre,
    tipo: tipoDe(f.tipo ?? "", nombre),
    ...(f.concello ? { concello: f.concello } : {}),
    ...(f.direccion ? { direccion: f.direccion } : {}),
    ...(f.que_hacen ? { actividad: f.que_hacen } : {}),
    ...(email ? { email } : {}),
    ...(telefono ? { telefono } : {}),
    ...(url(web) ? { web: url(web) } : {}),
    ...(usuarioInstagram(f.instagram) ? { instagram: usuarioInstagram(f.instagram) } : {}),
    ...(esFacebook && url(enlace) ? { facebook: enlace } : {}),
    ...(url(f.programacion ?? "") ? { programacion: f.programacion } : {}),
    ...(acceso ? { acceso } : {}),
    ...(fuente ? { fuente } : {}),
    prioridad,
    estado,
    comercial: "ninguno",
    etiquetas: o.etiqueta ? [o.etiqueta] : [],
    ...(notasFinales ? { notas: notasFinales } : {}),
    historial,
    creado: ahora,
    actualizado: ahora,
  };
}
