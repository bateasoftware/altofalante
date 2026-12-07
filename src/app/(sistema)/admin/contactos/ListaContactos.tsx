"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ACCESOS,
  COMERCIAL,
  compararNombres,
  embudo,
  ESTADOS_ENTIDAD,
  normalizarTexto,
  PRIORIDADES,
  sinRespuesta,
  tocaHoy,
  TIPOS_ENTIDAD,
  ultimoContacto,
  type Entidad,
  type EstadoEntidad,
} from "@/lib/entidades";

const campo = "rounded-xl border border-[var(--linea)] bg-white px-3 py-2 text-sm";
const GUARDADO = "altofalante-contactos-filtros";

/** Colores de cada estado (los mismos que ya se reasignan en oscuro en globals.css) */
export const COLOR_ESTADO: Record<EstadoEntidad, string> = {
  "sin-contactar": "bg-gray-100 text-gray-600",
  borrador: "bg-amber-50 text-amber-800",
  contactado: "bg-sky-50 text-[var(--mar)]",
  respondio: "bg-violet-50 text-violet-900",
  colabora: "bg-emerald-50 text-emerald-800",
  descartado: "bg-gray-100 text-gray-600 line-through",
};

type Filtros = { q: string; tipo: string; concello: string; estado: string; comercial: string; prioridad: string; etiqueta: string; atencion: string; orden: string };
const VACIOS: Filtros = { q: "", tipo: "", concello: "", estado: "", comercial: "", prioridad: "", etiqueta: "", atencion: "", orden: "prioridad" };

const ATENCION = {
  hoy: "Toca hoy (próximo paso vencido)",
  insistir: "Sin respuesta hace 10 días o más",
  "sin-via": "Sin correo, teléfono ni Instagram",
  importable: "Programación importable",
} as const;

export default function ListaContactos({ entidades, hoy }: { entidades: Entidad[]; hoy: string }) {
  const [f, setF] = useState<Filtros>(VACIOS);
  // Los filtros se recuerdan en esta pestaña: al volver de una ficha siguen puestos
  useEffect(() => {
    const g = sessionStorage.getItem(GUARDADO);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage solo existe en el cliente
    if (g) setF({ ...VACIOS, ...JSON.parse(g) });
  }, []);
  const cambiar = (k: keyof Filtros, v: string) =>
    setF((x) => {
      const n = { ...x, [k]: v };
      sessionStorage.setItem(GUARDADO, JSON.stringify(n));
      return n;
    });

  const concellos = useMemo(() => [...new Set(entidades.map((e) => e.concello).filter(Boolean) as string[])].sort(compararNombres), [entidades]);
  const etiquetas = useMemo(() => [...new Set(entidades.flatMap((e) => e.etiquetas))].sort(compararNombres), [entidades]);
  const avisos = useMemo(() => ({ hoy: entidades.filter((e) => tocaHoy(e, hoy)).length, insistir: entidades.filter((e) => sinRespuesta(e, hoy)).length }), [entidades, hoy]);
  const clientes = entidades.filter((e) => e.comercial === "cliente");
  const ingresos = clientes.reduce((s, e) => s + (e.importe ?? 0), 0);

  const lista = useMemo(() => {
    const q = normalizarTexto(f.q);
    const pr = { alta: 0, media: 1, baja: 2 };
    return entidades
      .filter((e) => {
        if (f.tipo && e.tipo !== f.tipo) return false;
        if (f.concello && e.concello !== f.concello) return false;
        if (f.estado && e.estado !== f.estado) return false;
        if (f.comercial && e.comercial !== f.comercial) return false;
        if (f.prioridad && e.prioridad !== f.prioridad) return false;
        if (f.etiqueta && !e.etiquetas.includes(f.etiqueta)) return false;
        if (f.atencion === "hoy" && !tocaHoy(e, hoy)) return false;
        if (f.atencion === "insistir" && !sinRespuesta(e, hoy)) return false;
        if (f.atencion === "sin-via" && (e.email || e.telefono || e.instagram)) return false;
        if (f.atencion === "importable" && e.acceso !== "api") return false;
        if (q) {
          const t = normalizarTexto([e.nombre, e.concello, e.persona, e.email, e.instagram, e.actividad, e.notas, e.etiquetas.join(" ")].filter(Boolean).join(" "));
          if (!q.split(" ").every((p) => t.includes(p))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (f.orden === "proximo") return (a.proximo_fecha ?? "9999").localeCompare(b.proximo_fecha ?? "9999") || compararNombres(a.nombre, b.nombre);
        if (f.orden === "reciente") return (ultimoContacto(b) ?? "").localeCompare(ultimoContacto(a) ?? "") || compararNombres(a.nombre, b.nombre);
        if (f.orden === "nombre") return compararNombres(a.nombre, b.nombre);
        return pr[a.prioridad] - pr[b.prioridad] || compararNombres(a.nombre, b.nombre);
      });
  }, [entidades, f, hoy]);

  const cuenta = embudo(entidades);
  const hayFiltros = JSON.stringify({ ...f, orden: "" }) !== JSON.stringify({ ...VACIOS, orden: "" });

  return (
    <div className="mt-4">
      {/* Embudo: cuántos hay en cada punto. Clic para filtrar */}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(ESTADOS_ENTIDAD) as EstadoEntidad[]).map((k) => (
          <button
            key={k}
            onClick={() => cambiar("estado", f.estado === k ? "" : k)}
            aria-pressed={f.estado === k}
            className={`rounded-full px-3 py-1 text-sm ${COLOR_ESTADO[k]} ${f.estado === k ? "ring-2 ring-[var(--tinta)]" : ""}`}
          >
            {ESTADOS_ENTIDAD[k]} <strong>{cuenta[k]}</strong>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {avisos.hoy > 0 && (
          <button onClick={() => cambiar("atencion", "hoy")} className="font-semibold text-red-700 hover:underline">
            ⏰ {avisos.hoy} con el próximo paso para hoy o atrasado
          </button>
        )}
        {avisos.insistir > 0 && (
          <button onClick={() => cambiar("atencion", "insistir")} className="text-amber-800 hover:underline">
            ↻ {avisos.insistir} sin respuesta hace 10 días o más
          </button>
        )}
        <span className="text-[var(--gris)]">
          💶 {clientes.length} {clientes.length === 1 ? "cliente" : "clientes"}
          {ingresos > 0 && ` · ${ingresos.toLocaleString("es-ES")} €/mes`}
        </span>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input type="search" value={f.q} onChange={(e) => cambiar("q", e.target.value)} placeholder="Buscar nombre, correo, Instagram, notas…" className={`${campo} sm:col-span-2`} aria-label="Buscar" />
        <select value={f.tipo} onChange={(e) => cambiar("tipo", e.target.value)} className={campo} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {Object.entries(TIPOS_ENTIDAD).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={f.concello} onChange={(e) => cambiar("concello", e.target.value)} className={campo} aria-label="Concello">
          <option value="">Todos los concellos</option>
          {concellos.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={f.comercial} onChange={(e) => cambiar("comercial", e.target.value)} className={campo} aria-label="Negocio">
          <option value="">Negocio: todos</option>
          {Object.entries(COMERCIAL).map(([k, v]) => (
            <option key={k} value={k}>
              {k === "ninguno" ? "Sin interés comercial" : v}
            </option>
          ))}
        </select>
        <select value={f.prioridad} onChange={(e) => cambiar("prioridad", e.target.value)} className={campo} aria-label="Prioridad">
          <option value="">Cualquier prioridad</option>
          {Object.entries(PRIORIDADES).map(([k, v]) => (
            <option key={k} value={k}>
              Prioridad {v.toLowerCase()}
            </option>
          ))}
        </select>
        <select value={f.etiqueta} onChange={(e) => cambiar("etiqueta", e.target.value)} className={campo} aria-label="Etiqueta">
          <option value="">Todas las etiquetas</option>
          {etiquetas.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select value={f.atencion} onChange={(e) => cambiar("atencion", e.target.value)} className={campo} aria-label="Atención">
          <option value="">Sin filtro de seguimiento</option>
          {Object.entries(ATENCION).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--gris)]">
        <span>
          {lista.length} de {entidades.length}
          {hayFiltros && (
            <button onClick={() => (setF({ ...VACIOS, orden: f.orden }), sessionStorage.setItem(GUARDADO, JSON.stringify({ ...VACIOS, orden: f.orden })))} className="ml-2 underline">
              Quitar filtros
            </button>
          )}
        </span>
        <label className="flex items-center gap-2">
          Orden
          <select value={f.orden} onChange={(e) => cambiar("orden", e.target.value)} className={campo}>
            <option value="prioridad">Prioridad</option>
            <option value="proximo">Próximo paso</option>
            <option value="reciente">Último contacto</option>
            <option value="nombre">Nombre</option>
          </select>
        </label>
      </div>

      <ul className="mt-3 divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
        {lista.map((e) => {
          const ultimo = ultimoContacto(e);
          return (
            <li key={e.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <Link href={`/admin/contactos/${e.id}`} className="font-semibold hover:underline">
                  {e.nombre}
                </Link>
                {e.prioridad === "alta" && <span className="ml-1.5 text-xs text-red-700">● alta</span>}
                <p className="text-sm text-[var(--gris)]">
                  {TIPOS_ENTIDAD[e.tipo]}
                  {e.concello && ` · ${e.concello}`}
                  {e.persona && ` · ${e.persona}`}
                </p>
                {e.proximo_paso && (
                  <p className={`text-sm ${tocaHoy(e, hoy) ? "font-semibold text-red-700" : ""}`}>
                    → {e.proximo_paso}
                    {e.proximo_fecha && ` (${e.proximo_fecha.split("-").reverse().join("/")})`}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className={`rounded-full px-2 py-0.5 ${COLOR_ESTADO[e.estado]}`}>{ESTADOS_ENTIDAD[e.estado]}</span>
                {e.comercial !== "ninguno" && (
                  <span className={`rounded-full px-2 py-0.5 ${e.comercial === "cliente" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                    {COMERCIAL[e.comercial]}
                    {e.importe ? ` · ${e.importe} €` : ""}
                  </span>
                )}
                {e.acceso === "api" && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[var(--mar)]" title={ACCESOS.api}>📅 importable</span>}
                {ultimo && <span className="text-[var(--gris)]">último: {ultimo.split("-").reverse().join("/")}</span>}
              </div>
              <div className="flex w-full gap-3 text-sm sm:w-auto">
                {e.email && (
                  <a href={`mailto:${e.email}`} title={e.email} className="hover:underline">
                    ✉️
                  </a>
                )}
                {e.telefono && (
                  <a href={`tel:${e.telefono.split(/[–/,]/)[0].replace(/\s/g, "")}`} title={e.telefono} className="hover:underline">
                    📞
                  </a>
                )}
                {e.instagram && (
                  <a href={`https://instagram.com/${e.instagram}`} target="_blank" rel="noreferrer" title={`@${e.instagram}`} className="hover:underline">
                    📸
                  </a>
                )}
                {e.web && (
                  <a href={e.web} target="_blank" rel="noreferrer" title={e.web} className="hover:underline">
                    🌐
                  </a>
                )}
                {e.programacion && (
                  <a href={e.programacion} target="_blank" rel="noreferrer" title="Programación" className="hover:underline">
                    🗓️
                  </a>
                )}
              </div>
            </li>
          );
        })}
        {!lista.length && <li className="px-4 py-6 text-center text-[var(--gris)]">Ningún contacto con estos filtros.</li>}
      </ul>
    </div>
  );
}
