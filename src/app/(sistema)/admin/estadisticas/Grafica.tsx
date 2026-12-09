"use client";

// Gráfica interactiva de la evolución: eliges la cifra, por días o por semanas, y al pasar el ratón (o tocar una barra)
// sale el valor de ese día y el del periodo anterior. La raya oscura de cada barra es el mismo día del periodo anterior.
import { useState } from "react";
import { fechaCorta } from "@/lib/fechas";
import { porSemanas, SERIES, type Serie } from "@/lib/metricas/kpis";

const fmt = (n: number) => n.toLocaleString("es-ES");

export default function Grafica({
  dias,
  valores,
  anteriores,
  inicial = "vistas",
}: {
  dias: string[];
  valores: Record<Serie, number[]>;
  /** Las mismas series en el periodo anterior, del mismo largo */
  anteriores: Record<Serie, number[]>;
  inicial?: Serie;
}) {
  const [serie, setSerie] = useState<Serie>(inicial);
  const [semanas, setSemanas] = useState(dias.length > 31);
  const [comparar, setComparar] = useState(true);
  const [activo, setActivo] = useState<number | null>(null);

  const actual = semanas ? porSemanas(dias, valores[serie]) : { claves: dias, valores: valores[serie] };
  const previo = semanas ? porSemanas(dias, anteriores[serie]).valores : anteriores[serie];
  const max = Math.max(1, ...actual.valores, ...(comparar ? previo : []));
  const total = valores[serie].reduce((a, b) => a + b, 0);
  const totalPrevio = anteriores[serie].reduce((a, b) => a + b, 0);
  const cambio = totalPrevio ? Math.round(((total - totalPrevio) / totalPrevio) * 100) : null;
  const media = actual.valores.length ? Math.round((total / actual.valores.length) * 10) / 10 : 0;
  const i = activo ?? actual.valores.length - 1;
  const nombre = (k: string) => (semanas ? `semana del ${fechaCorta(k)}` : fechaCorta(k));
  const paso = Math.max(1, Math.ceil(actual.claves.length / 6));

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {(Object.keys(SERIES) as Serie[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSerie(s)}
            aria-pressed={serie === s}
            className={`rounded-full border px-3 py-1 ${serie === s ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`}
          >
            {SERIES[s].nombre}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--gris)]">{SERIES[serie].ayuda}</p>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-3xl tabular-nums">{fmt(total)}</p>
          <p className="text-xs text-[var(--gris)]">
            en el periodo · media de {String(media).replace(".", ",")} {semanas ? "por semana" : "al día"}
            {cambio !== null && (
              <span className={`ml-1.5 font-medium ${cambio >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {cambio >= 0 ? "▲" : "▼"} {Math.abs(cambio)} % frente al periodo anterior ({fmt(totalPrevio)})
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-1.5 text-xs">
          <button type="button" onClick={() => setSemanas(false)} aria-pressed={!semanas} className={`rounded-full border px-3 py-1 ${!semanas ? "border-[var(--tinta)] bg-[var(--arena)] font-medium" : "border-[var(--linea)] bg-white"}`}>
            Días
          </button>
          <button type="button" onClick={() => setSemanas(true)} aria-pressed={semanas} className={`rounded-full border px-3 py-1 ${semanas ? "border-[var(--tinta)] bg-[var(--arena)] font-medium" : "border-[var(--linea)] bg-white"}`}>
            Semanas
          </button>
          <label className="ml-1 flex items-center gap-1.5 rounded-full border border-[var(--linea)] bg-white px-3 py-1">
            <input type="checkbox" checked={comparar} onChange={(e) => setComparar(e.target.checked)} />
            Periodo anterior
          </label>
        </div>
      </div>

      {/* Lo que hay bajo el ratón (o la última barra) */}
      <p className="mt-3 min-h-5 text-sm" aria-live="polite">
        <span className="font-medium">{nombre(actual.claves[i])}</span>: {fmt(actual.valores[i] ?? 0)}
        {comparar && <span className="text-[var(--gris)]"> · periodo anterior: {fmt(previo[i] ?? 0)}</span>}
        {i === actual.valores.length - 1 && <span className="text-[var(--gris)]"> · {semanas ? "esta semana" : "hoy"}, aún sin terminar</span>}
      </p>

      <div className="mt-2 flex h-48 items-end gap-[3px] border-b border-[var(--linea)]" onMouseLeave={() => setActivo(null)}>
        {actual.valores.map((v, k) => {
          const ultimo = k === actual.valores.length - 1;
          return (
            <button
              key={actual.claves[k]}
              type="button"
              onMouseEnter={() => setActivo(k)}
              onFocus={() => setActivo(k)}
              onClick={() => setActivo(k)}
              aria-label={`${nombre(actual.claves[k])}: ${fmt(v)}${comparar ? `; periodo anterior ${fmt(previo[k] ?? 0)}` : ""}`}
              className={`relative flex h-full min-w-0 flex-1 flex-col justify-end rounded-t-sm ${k === activo ? "bg-[var(--arena)]" : ""}`}
            >
              <span
                className={`block w-full rounded-t-sm ${ultimo ? "bg-[var(--mar)]/50" : "bg-[var(--mar)]"}`}
                style={{ height: `${(v / max) * 100}%`, minHeight: v ? 3 : 0 }}
              />
              {comparar && (previo[k] ?? 0) > 0 && <span aria-hidden className="absolute inset-x-0 h-[3px] rounded bg-[var(--tinta)]" style={{ bottom: `calc(${(previo[k] / max) * 100}% - 1px)` }} />}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-[11px] text-[var(--gris)]">
        {actual.claves.map((c, k) => (
          <span key={c} className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap">
            {k === actual.claves.length - 1 || (k % paso === 0 && actual.claves.length - 1 - k >= paso / 2) ? fechaCorta(c) : ""}
          </span>
        ))}
      </div>
      {comparar && (
        <p className="mt-2 flex items-center gap-2 text-[11px] text-[var(--gris)]">
          <span className="inline-block h-[3px] w-4 rounded bg-[var(--tinta)]" /> {semanas ? "la misma semana" : "el mismo día"} del periodo anterior
        </p>
      )}
    </div>
  );
}
