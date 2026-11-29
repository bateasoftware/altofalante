// Piezas de presentación de cifras (panel, informes y media kit)
import type { ReactNode } from "react";

export const formato = (n: number) => n.toLocaleString("es-ES");

export function Cifra({ titulo, valor, nota, ayuda }: { titulo: string; valor: ReactNode; nota?: string; ayuda?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--linea)] bg-white p-4">
      <p className="text-xs text-[var(--gris)]">{titulo}</p>
      <p className="mt-1 font-display text-2xl">{valor}</p>
      {nota && <p className="text-[11px] font-medium text-[var(--tinta)]">{nota}</p>}
      {ayuda && <p className="mt-1 text-[11px] leading-snug text-[var(--gris)]">{ayuda}</p>}
    </div>
  );
}

/**
 * Barras verticales (una serie). La cifra va encima de cada barra si caben; si no, solo en la más alta y en la última.
 * Debajo, unas pocas etiquetas repartidas (nunca recortadas). `parcial`: la última barra es un periodo sin terminar (hoy, esta semana).
 */
export function Barras({ datos, etiqueta, parcial = false }: { datos: { clave: string; valor: number; nombre?: string }[]; etiqueta: string; parcial?: boolean }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const iMax = datos.findIndex((d) => d.valor === max);
  const todasCifras = datos.length <= 14;
  const paso = Math.max(1, Math.ceil(datos.length / 5));
  const conEtiqueta = (i: number) => i === datos.length - 1 || (i % paso === 0 && datos.length - 1 - i >= paso / 2);
  return (
    <div role="img" aria-label={`${etiqueta}: ${datos.map((d) => `${d.nombre ?? d.clave} ${formato(d.valor)}`).join(", ")}`}>
      <div className="flex h-44 items-end gap-[3px] border-b border-[var(--linea)]">
        {datos.map((d, i) => (
          <div key={d.clave} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${d.nombre ?? d.clave}: ${formato(d.valor)}`}>
            <span className="mb-0.5 text-center text-[10px] text-[var(--gris)] tabular-nums">
              {d.valor && (todasCifras || i === iMax || i === datos.length - 1) ? formato(d.valor) : ""}
            </span>
            <div
              className={`rounded-t-sm ${i === datos.length - 1 && parcial ? "bg-[var(--mar)]/50" : "bg-[var(--mar)]"}`}
              style={{ height: `${(d.valor / max) * 100}%`, minHeight: d.valor ? 3 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] text-[11px] text-[var(--gris)]">
        {datos.map((d, i) => (
          <span key={d.clave} className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap">
            {conEtiqueta(i) ? (d.nombre ?? d.clave) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
