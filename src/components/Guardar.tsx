"use client";

import { useSyncExternalStore } from "react";
import { alternarGuardado, leerGuardados, suscribirGuardados } from "@/lib/guardados";
import { medir } from "@/lib/metricas/cliente";
import { useIdioma } from "./Idioma";

const SIN_GUARDADOS: string[] = [];

/** Los planes guardados en este navegador (vacío en el servidor y en la primera pintura, así no falla la hidratación) */
export function useGuardados(): string[] {
  return useSyncExternalStore(suscribirGuardados, leerGuardados, () => SIN_GUARDADOS);
}

/**
 * ♡ para guardar un plan en este navegador. `icono`: el corazón suelto de la tarjeta (fuera del enlace de la tarjeta,
 * que no puede llevar un botón dentro); `boton`: el botón con texto de la ficha. Guardar cuenta como «guardar» en las
 * estadísticas del evento (quitarlo no).
 */
export default function BotonGuardar({ slug, titulo, formato = "icono" }: { slug: string; titulo: string; formato?: "icono" | "boton" }) {
  const { t } = useIdioma();
  const guardado = useGuardados().includes(slug);
  const pulsar = (ev: React.MouseEvent) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (alternarGuardado(slug)) medir("guardar", slug);
  };
  const etiqueta = guardado ? t.guardados.ariaQuitar(titulo) : t.guardados.aria(titulo);
  if (formato === "boton")
    return (
      <button
        type="button"
        onClick={pulsar}
        aria-pressed={guardado}
        aria-label={etiqueta}
        className={`rounded-full border px-4 py-2 text-sm font-medium ${guardado ? "border-[var(--marca)] bg-[var(--marca)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`}
      >
        {guardado ? t.guardados.guardado : t.guardados.guardar}
      </button>
    );
  return (
    <button
      type="button"
      onClick={pulsar}
      aria-pressed={guardado}
      aria-label={etiqueta}
      title={etiqueta}
      className={`grid h-9 w-9 place-items-center rounded-full border bg-white text-lg leading-none shadow-sm transition hover:scale-110 ${guardado ? "border-[var(--marca)] text-[var(--marca)]" : "border-[var(--linea)] text-[var(--gris)]"}`}
    >
      <span aria-hidden>{guardado ? "♥" : "♡"}</span>
    </button>
  );
}
