"use client";

import { useSyncExternalStore } from "react";
import { useIdioma } from "@/components/Idioma";
import { hoyGalicia } from "@/lib/fechas";
import { realce } from "@/lib/realce";
import type { Evento } from "@/lib/tipos";

const sinSuscripcion = () => () => {};

/** En la ficha: si está promocionado (publicidad, se dice quién paga) o destacado por nosotros. Depende de «hoy»: solo en el navegador. */
export default function AvisoRealce({ evento }: { evento: Pick<Evento, "destacado_hasta" | "promocionado_hasta" | "destacado_desde" | "promocionado_desde" | "destacado_texto" | "organizadores"> }) {
  const { t } = useIdioma();
  const hoy = useSyncExternalStore(sinSuscripcion, hoyGalicia, () => null);
  const r = realce(evento, hoy);
  if (!r) return null;
  if (r === "destacado") return <p className="mt-3 text-sm font-medium text-[var(--marca)]">{evento.destacado_texto?.trim() || t.evento.destacadoPor}</p>;
  return (
    <p className="mt-3 inline-block rounded-lg border border-[var(--linea)] bg-white px-3 py-1.5 text-xs text-[var(--gris)]">
      {t.evento.promocionadoPor(evento.organizadores.join(", "))}
    </p>
  );
}
