"use client";

import { useActionState, useTransition, type ReactNode } from "react";
import { ACCESOS, CANALES_CONTACTO, COMERCIAL, ESTADOS_ENTIDAD, PRIORIDADES, TIPOS_ENTIDAD, type Entidad } from "@/lib/entidades";
import { anotar, borrarContacto, guardarContacto, quitarNota, type EstadoContacto } from "../acciones";

const campo = "w-full rounded-xl border border-[var(--linea)] bg-white px-3 py-2 text-[15px]";
const boton = "rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 text-sm hover:border-[var(--tinta)]";
const INICIAL: EstadoContacto = { tipo: "inicial" };

function Campo({ etiqueta, children, ancho }: { etiqueta: string; children: ReactNode; ancho?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${ancho ? "sm:col-span-2" : ""}`}>
      <span className="text-[var(--gris)]">{etiqueta}</span>
      {children}
    </label>
  );
}

function Opciones({ o }: { o: Record<string, string> }) {
  return Object.entries(o).map(([k, v]) => (
    <option key={k} value={k}>
      {v}
    </option>
  ));
}

function Aviso({ estado }: { estado: EstadoContacto }) {
  if (estado.tipo === "inicial") return null;
  return (
    <p role="status" className={`rounded-xl px-3 py-2 text-sm ${estado.tipo === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
      {estado.mensaje}
    </p>
  );
}

/** Móvil español (6xx/7xx) → enlace de WhatsApp */
const whatsapp = (tel?: string) => {
  const n = tel?.split(/[–/,]/)[0].replace(/\D/g, "").replace(/^34/, "");
  return n && /^[67]\d{8}$/.test(n) ? `https://wa.me/34${n}` : null;
};

export default function FichaContacto({
  entidad: e,
  hoy,
  concellos,
  lugares,
  organizadores,
  fuentes,
  etiquetas,
}: {
  entidad: Entidad | null;
  hoy: string;
  concellos: string[];
  lugares: string[];
  organizadores: { slug: string; nombre: string }[];
  fuentes: { id: string; nombre: string }[];
  etiquetas: string[];
}) {
  const [estado, guardar, guardando] = useActionState(guardarContacto, INICIAL);
  const [estadoNota, anotarNota, anotando] = useActionState(anotar, INICIAL);
  const [borrando, empezar] = useTransition();
  const wa = whatsapp(e?.telefono);

  return (
    <div className="mt-4 space-y-6">
      {e && (
        <div className="flex flex-wrap gap-2 text-sm">
          {e.email && (
            <a href={`mailto:${e.email}`} className={boton}>
              ✉️ {e.email}
            </a>
          )}
          {e.telefono && (
            <a href={`tel:${e.telefono.split(/[–/,]/)[0].replace(/\s/g, "")}`} className={boton}>
              📞 {e.telefono}
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className={boton}>
              💬 WhatsApp
            </a>
          )}
          {e.instagram && (
            <a href={`https://instagram.com/${e.instagram}`} target="_blank" rel="noreferrer" className={boton}>
              📸 @{e.instagram}
            </a>
          )}
          {e.web && (
            <a href={e.web} target="_blank" rel="noreferrer" className={boton}>
              🌐 Web
            </a>
          )}
          {e.programacion && (
            <a href={e.programacion} target="_blank" rel="noreferrer" className={boton}>
              🗓️ Programación
            </a>
          )}
        </div>
      )}

      {/* La clave cambia con cada guardado o nota: el formulario se vuelve a montar con los datos nuevos. Si no, los
          desplegables se quedan con el valor de antes y, al guardar después de anotar, se pisaría el estado nuevo */}
      <form key={e?.actualizado ?? "nuevo"} action={guardar} className="space-y-5">
        <input type="hidden" name="id" value={e?.id ?? ""} />
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">Ficha</legend>
          <Campo etiqueta="Nombre *">
            <input name="nombre" required defaultValue={e?.nombre} className={campo} />
          </Campo>
          <Campo etiqueta="Tipo">
            <select name="tipo" defaultValue={e?.tipo ?? "sala"} className={campo}>
              <Opciones o={TIPOS_ENTIDAD} />
            </select>
          </Campo>
          <Campo etiqueta="Concello">
            <input name="concello" list="concellos" defaultValue={e?.concello} className={campo} />
          </Campo>
          <Campo etiqueta="Dirección">
            <input name="direccion" defaultValue={e?.direccion} className={campo} />
          </Campo>
          <Campo etiqueta="Qué hacen" ancho>
            <input name="actividad" defaultValue={e?.actividad} placeholder="Conciertos casi cada semana, teatro, torneos…" className={campo} />
          </Campo>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">Contacto</legend>
          <Campo etiqueta="Persona de contacto">
            <input name="persona" defaultValue={e?.persona} className={campo} />
          </Campo>
          <Campo etiqueta="Correo">
            <input name="email" type="email" defaultValue={e?.email} className={campo} />
          </Campo>
          <Campo etiqueta="Teléfono">
            <input name="telefono" type="tel" defaultValue={e?.telefono} className={campo} />
          </Campo>
          <Campo etiqueta="Instagram (usuario o enlace)">
            <input name="instagram" defaultValue={e?.instagram} placeholder="teatro_ensalle" className={campo} />
          </Campo>
          <Campo etiqueta="Web">
            <input name="web" defaultValue={e?.web} className={campo} />
          </Campo>
          <Campo etiqueta="Facebook">
            <input name="facebook" defaultValue={e?.facebook} className={campo} />
          </Campo>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">Su programación</legend>
          <Campo etiqueta="Dónde la publican">
            <input name="programacion" defaultValue={e?.programacion} placeholder="https://…/programacion/" className={campo} />
          </Campo>
          <Campo etiqueta="¿Podemos leerla?">
            <select name="acceso" defaultValue={e?.acceso ?? ""} className={campo}>
              <option value="">—</option>
              <Opciones o={ACCESOS} />
            </select>
          </Campo>
          <Campo etiqueta="Fuente en data/fuentes.json">
            <select name="fuente" defaultValue={e?.fuente ?? ""} className={campo}>
              <option value="">—</option>
              {fuentes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Lugar habitual (en la web)">
            <input name="lugar" list="lugares" defaultValue={e?.lugar} className={campo} />
          </Campo>
          <Campo etiqueta="Su página de organizador" ancho>
            <select name="organizador" defaultValue={e?.organizador ?? ""} className={campo}>
              <option value="">—</option>
              {e?.organizador && !organizadores.some((o) => o.slug === e.organizador) && <option value={e.organizador}>{e.organizador} (sin eventos)</option>}
              {organizadores.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.nombre}
                </option>
              ))}
            </select>
          </Campo>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">Seguimiento y negocio</legend>
          <Campo etiqueta="Estado">
            <select name="estado" defaultValue={e?.estado ?? "sin-contactar"} className={campo}>
              <Opciones o={ESTADOS_ENTIDAD} />
            </select>
          </Campo>
          <Campo etiqueta="Prioridad">
            <select name="prioridad" defaultValue={e?.prioridad ?? "media"} className={campo}>
              <Opciones o={PRIORIDADES} />
            </select>
          </Campo>
          <Campo etiqueta="Negocio">
            <select name="comercial" defaultValue={e?.comercial ?? "ninguno"} className={campo}>
              <Opciones o={{ ...COMERCIAL, ninguno: "Sin interés comercial (de momento)" }} />
            </select>
          </Campo>
          <Campo etiqueta="Importe (€/mes)">
            <input name="importe" inputMode="decimal" defaultValue={e?.importe} className={campo} />
          </Campo>
          <Campo etiqueta="Qué les ofrecemos" ancho>
            <input name="oferta" defaultValue={e?.oferta} placeholder="Promocionado 25 €/semana, widget, informe completo…" className={campo} />
          </Campo>
          <Campo etiqueta="Próximo paso">
            <input name="proximo_paso" defaultValue={e?.proximo_paso} placeholder="Escribir por Instagram si no contestan" className={campo} />
          </Campo>
          <Campo etiqueta="Para cuándo">
            <input name="proximo_fecha" type="date" defaultValue={e?.proximo_fecha} className={campo} />
          </Campo>
          <Campo etiqueta="Etiquetas (separadas por comas)" ancho>
            <input name="etiquetas" list="etiquetas" defaultValue={e?.etiquetas.join(", ")} placeholder="locales-2026-12" className={campo} />
          </Campo>
          <Campo etiqueta="Notas" ancho>
            <textarea name="notas" rows={4} defaultValue={e?.notas} className={campo} />
          </Campo>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button disabled={guardando} className="rounded-full bg-[var(--tinta)] px-5 py-2 text-white disabled:opacity-60">
            {guardando ? "Guardando…" : e ? "Guardar cambios" : "Crear contacto"}
          </button>
          <Aviso estado={estado} />
        </div>
      </form>

      {e && (
        <section className="rounded-2xl border border-[var(--linea)] bg-white p-4">
          <h2 className="font-semibold">Historial</h2>
          <form action={anotarNota} className="mt-3 grid gap-2 sm:grid-cols-4">
            <input type="hidden" name="id" value={e.id} />
            <input name="fecha" type="date" defaultValue={hoy} className={campo} aria-label="Fecha" />
            <select name="canal" defaultValue="email" className={campo} aria-label="Canal">
              <Opciones o={CANALES_CONTACTO} />
            </select>
            <select name="estado" defaultValue="" className={`${campo} sm:col-span-2`} aria-label="Cambiar estado">
              <option value="">Estado: {e.estado === "sin-contactar" || e.estado === "borrador" ? "pasa a «Contactado»" : "sin cambios"}</option>
              <Opciones o={ESTADOS_ENTIDAD} />
            </select>
            <textarea name="texto" rows={2} required placeholder="Qué les dijimos o qué contestaron" className={`${campo} sm:col-span-4`} aria-label="Qué pasó" />
            <input name="proximo_paso" placeholder="Próximo paso (opcional)" className={`${campo} sm:col-span-2`} aria-label="Próximo paso" />
            <input name="proximo_fecha" type="date" className={campo} aria-label="Para cuándo" />
            <button disabled={anotando} className="rounded-full bg-[var(--tinta)] px-4 py-2 text-sm text-white disabled:opacity-60">
              {anotando ? "Anotando…" : "Anotar"}
            </button>
          </form>
          <div className="mt-2">
            <Aviso estado={estadoNota} />
          </div>
          <ol className="mt-3 space-y-2">
            {e.historial.map((n, i) => (
              <li key={`${n.fecha}-${i}`} className="flex gap-3 text-sm">
                <span className="shrink-0 text-[var(--gris)]">
                  {n.fecha.split("-").reverse().join("/")} · {CANALES_CONTACTO[n.canal]}
                </span>
                <span className="flex-1 whitespace-pre-line">{n.texto}</span>
                <button
                  onClick={() => confirm("¿Quitar esta nota?") && empezar(() => quitarNota(e.id, i))}
                  className="shrink-0 text-[var(--gris)] hover:text-red-700"
                  aria-label="Quitar nota"
                >
                  ✕
                </button>
              </li>
            ))}
            {!e.historial.length && <li className="text-sm text-[var(--gris)]">Todavía no hay nada anotado.</li>}
          </ol>
        </section>
      )}

      {e && (
        <button
          disabled={borrando}
          onClick={() => confirm(`¿Borrar «${e.nombre}» y todo su historial? No se puede deshacer.`) && empezar(() => borrarContacto(e.id))}
          className="text-sm text-red-700 hover:underline"
        >
          Borrar contacto
        </button>
      )}

      <datalist id="concellos">
        {concellos.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="lugares">
        {lugares.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <datalist id="etiquetas">
        {etiquetas.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
    </div>
  );
}
