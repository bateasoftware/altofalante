"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { almacen } from "@/lib/almacen";
import { exigirAdmin } from "@/lib/admin/sesion";
import { CANALES_CONTACTO, claveEntidad, EntidadSchema, ESTADOS_ENTIDAD, usuarioInstagram, type CanalContacto, type Entidad, type EstadoEntidad } from "@/lib/entidades";
import { fechaHoraGalicia } from "@/lib/fechas";

export type EstadoContacto = { tipo: "inicial" } | { tipo: "error"; mensaje: string } | { tipo: "ok"; mensaje: string };

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opcional = (f: FormData, k: string) => texto(f, k) || undefined;
/** «web.com» → «https://web.com» */
const enlace = (f: FormData, k: string) => {
  const v = texto(f, k);
  return v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : undefined;
};

/** Crea o cambia la ficha de un contacto (el historial se añade aparte, con «Anotar») */
export async function guardarContacto(_previo: EstadoContacto, f: FormData): Promise<EstadoContacto> {
  await exigirAdmin();
  const a = almacen();
  const lista = await a.entidades();
  const id = texto(f, "id");
  const anterior = id ? lista.find((e) => e.id === id) : undefined;
  if (id && !anterior) return { tipo: "error", mensaje: "Ese contacto ya no existe (¿se borró en otra pestaña?)." };
  const ahora = new Date().toISOString();
  const importe = texto(f, "importe").replace(",", ".");
  const datos = {
    id: anterior?.id ?? randomUUID(),
    nombre: texto(f, "nombre"),
    tipo: texto(f, "tipo"),
    concello: opcional(f, "concello"),
    direccion: opcional(f, "direccion"),
    actividad: opcional(f, "actividad"),
    persona: opcional(f, "persona"),
    email: opcional(f, "email"),
    telefono: opcional(f, "telefono"),
    web: enlace(f, "web"),
    instagram: usuarioInstagram(texto(f, "instagram")),
    facebook: enlace(f, "facebook"),
    programacion: enlace(f, "programacion"),
    acceso: opcional(f, "acceso"),
    lugar: opcional(f, "lugar"),
    organizador: opcional(f, "organizador"),
    fuente: opcional(f, "fuente"),
    prioridad: texto(f, "prioridad") || "media",
    estado: texto(f, "estado") || "sin-contactar",
    comercial: texto(f, "comercial") || "ninguno",
    oferta: opcional(f, "oferta"),
    importe: importe ? Number(importe) : undefined,
    proximo_paso: opcional(f, "proximo_paso"),
    proximo_fecha: opcional(f, "proximo_fecha"),
    etiquetas: [...new Set(texto(f, "etiquetas").split(",").map((t) => t.trim()).filter(Boolean))],
    notas: opcional(f, "notas"),
    historial: anterior?.historial ?? [],
    creado: anterior?.creado ?? ahora,
    actualizado: ahora,
  };
  if (!datos.nombre) return { tipo: "error", mensaje: "Escribe el nombre." };
  if (texto(f, "instagram") && !datos.instagram) return { tipo: "error", mensaje: "Instagram: pon el usuario (sin espacios) o el enlace a su perfil." };
  const r = EntidadSchema.safeParse(datos);
  if (!r.success) {
    const i = r.error.issues[0];
    return { tipo: "error", mensaje: `${i.path.join(".") || "Ficha"}: ${i.message}` };
  }
  const repetido = lista.find((e) => e.id !== r.data.id && claveEntidad(e) === claveEntidad(r.data));
  if (repetido) return { tipo: "error", mensaje: `Ya hay un contacto «${repetido.nombre}»${repetido.concello ? ` en ${repetido.concello}` : ""}.` };
  await a.guardarEntidad(r.data);
  revalidatePath("/admin/contactos");
  if (!anterior) redirect(`/admin/contactos/${r.data.id}?nuevo=1`);
  return { tipo: "ok", mensaje: "Guardado." };
}

/** Añade al historial lo que hablamos y, si se elige, cambia el estado y el próximo paso */
export async function anotar(_previo: EstadoContacto, f: FormData): Promise<EstadoContacto> {
  await exigirAdmin();
  const a = almacen();
  const e = (await a.entidades()).find((x) => x.id === texto(f, "id"));
  if (!e) return { tipo: "error", mensaje: "Ese contacto ya no existe." };
  const nota = { fecha: texto(f, "fecha") || fechaHoraGalicia().slice(0, 10), canal: texto(f, "canal") as CanalContacto, texto: texto(f, "texto") };
  if (!nota.texto) return { tipo: "error", mensaje: "Escribe qué pasó." };
  if (!(nota.canal in CANALES_CONTACTO)) return { tipo: "error", mensaje: "Elige el canal." };
  const estado = texto(f, "estado");
  const nuevo: Entidad = {
    ...e,
    historial: [nota, ...e.historial].sort((x, y) => y.fecha.localeCompare(x.fecha)),
    // Escribirles por primera vez los pasa a «contactado» si no se dice otra cosa
    estado: estado in ESTADOS_ENTIDAD ? (estado as EstadoEntidad) : e.estado === "sin-contactar" || e.estado === "borrador" ? "contactado" : e.estado,
    ...(texto(f, "proximo_paso") ? { proximo_paso: texto(f, "proximo_paso") } : {}),
    ...(texto(f, "proximo_fecha") ? { proximo_fecha: texto(f, "proximo_fecha") } : {}),
    actualizado: new Date().toISOString(),
  };
  const r = EntidadSchema.safeParse(nuevo);
  if (!r.success) return { tipo: "error", mensaje: r.error.issues[0].message };
  await a.guardarEntidad(r.data);
  revalidatePath("/admin/contactos");
  revalidatePath(`/admin/contactos/${e.id}`);
  return { tipo: "ok", mensaje: "Anotado." };
}

/** Quita una nota del historial (por su posición) */
export async function quitarNota(id: string, indice: number): Promise<void> {
  await exigirAdmin();
  const a = almacen();
  const e = (await a.entidades()).find((x) => x.id === id);
  if (!e) return;
  await a.guardarEntidad({ ...e, historial: e.historial.filter((_, i) => i !== indice), actualizado: new Date().toISOString() });
  revalidatePath(`/admin/contactos/${id}`);
}

export async function borrarContacto(id: string): Promise<void> {
  await exigirAdmin();
  await almacen().borrarEntidad(id);
  revalidatePath("/admin/contactos");
  redirect("/admin/contactos");
}
