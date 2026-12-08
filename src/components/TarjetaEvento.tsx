"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { medir } from "@/lib/metricas/cliente";
import type { Via } from "@/lib/metricas/modelo";
import Image from "next/image";
import CartelGenerico from "./CartelGenerico";
import BotonGuardar from "./Guardar";
import type { Evento } from "@/lib/tipos";
import { CATEGORIAS, nombreCategoria } from "@/lib/categorias";
import { useIdioma } from "./Idioma";
import { tituloEn } from "@/lib/i18n/contenido";
import { realceEnDia } from "@/lib/realce";
import { fechaCorta, hora, primerInicio, ultimoFin, dia } from "@/lib/fechas";

export function EtiquetaCategoria({ c }: { c: Evento["categorias"][number] }) {
  const cat = CATEGORIAS[c];
  const { lang } = useIdioma();
  return (
    <span
      className="etiqueta-cat inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ "--c": cat.color } as React.CSSProperties}
    >
      <span aria-hidden>{cat.emoji}</span>
      {nombreCategoria(c, lang)}
    </span>
  );
}

/** Cuenta una aparición en un listado cuando la tarjeta se ve (al menos la mitad, un segundo) */
function useImpresion(slug: string) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const obs = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting)
          t = setTimeout(
            () => (medir("impresion", slug), obs.disconnect()),
            1000,
          );
        else if (t) clearTimeout(t);
      },
      { threshold: 0.5 },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (t) clearTimeout(t);
    };
  }, [slug]);
  return ref;
}

/**
 * Tarjeta de un evento en los listados. Con realce (src/lib/realce.ts):
 *  - «★ Destacado» (lo elegimos nosotros): borde y etiqueta en el rojo de la marca;
 *  - «Promocionado» (de pago): tarjeta ampliada, con el cartel más grande y la descripción, y etiqueta neutra
 *    que deja claro que es publicidad. En las rejillas de dos columnas ocupa las dos.
 */
export function TarjetaEvento({
  e,
  pasado = false,
  hoy,
  etiqueta,
  dia: diaLista,
  sinConcello = false,
  via = "lista",
}: {
  e: Evento;
  pasado?: boolean;
  hoy?: string;
  etiqueta?: string;
  dia?: string;
  /** En la página de un concello sobra repetirlo en cada tarjeta */
  sinConcello?: boolean;
  /** Para las estadísticas: desde dónde se abre la ficha */
  via?: Via;
}) {
  const { lang, t, ruta } = useIdioma();
  const ini = primerInicio(e);
  const fin = ultimoFin(e);
  const variosDias = dia(ini) !== dia(fin);
  const ref = useImpresion(e.slug);
  // `dia`: el día de la lista en que sale. Si la campaña acaba antes (un destacado hasta el fin de la inscripción),
  // en ese día ya no lleva la marca, aunque hoy siga vigente
  const r = pasado ? null : realceEnDia(e, hoy, diaLista);
  const promo = r === "promocionado";
  const marco =
    r === "promocionado"
      ? "border-[var(--tinta)]/25 shadow-sm"
      : r === "destacado"
        ? "border-[var(--marca)] ring-1 ring-[var(--marca)]/25"
        : "border-[var(--linea)]";
  return (
    // El ♡ va fuera del enlace (un botón no puede ir dentro de un <a>), encima de la esquina de abajo
    <div className={`relative min-w-0 ${promo ? "md:col-span-2" : ""}`}>
      <Link
        ref={ref}
        href={ruta(`/evento/${e.slug}`)}
        onClick={() => medir("clic", e.slug, via)}
        className={`group/tarjeta relative flex h-full min-w-0 gap-3 rounded-2xl sm:gap-4 border bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-md ${marco} ${pasado ? "opacity-60" : ""}`}
      >
        {r === "destacado" && (
          <span className="absolute -top-2 right-3 rounded-full bg-[var(--marca)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
            {e.destacado_etiqueta?.trim() || t.tarjeta.destacado}
          </span>
        )}
        {promo && (
          <span className="absolute -top-2 right-3 rounded-full border border-[var(--linea)] bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--gris)] uppercase">
            {t.tarjeta.promocionado}
          </span>
        )}
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl bg-[var(--arena)] ${promo ? "h-40 w-28 sm:h-48 sm:w-36" : "h-28 w-20 sm:h-32 sm:w-28"}`}
        >
          {e.cartel ? (
            <Image
              src={e.cartel}
              alt={`${t.tarjeta.cartel}: ${tituloEn(e, lang)}`}
              fill
              sizes={promo ? "144px" : "112px"}
              className="object-cover"
            />
          ) : (
            // Sin cartel: ilustración genérica de su categoría (solo presentación)
            <CartelGenerico
              categorias={e.categorias}
              className="absolute inset-0 h-full w-full"
            />
          )}
        </div>
        <div className={`min-w-0 flex-1 ${pasado ? "" : "pr-9"}`}>
          {etiqueta && (
            <span className="mb-1 inline-block rounded-full bg-[var(--arena)] px-2 py-0.5 text-[11px] font-semibold text-[var(--tinta)]">
              {etiqueta}
            </span>
          )}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-wide text-[var(--mar)]">
            <span>
              {fechaCorta(ini, lang)}
              {variosDias && ` – ${fechaCorta(fin, lang)}`}
              {hora(ini) && ` · ${hora(ini)}`}
              {pasado && ` · ${t.tarjeta.yaPaso}`}
            </span>
            {/* El concello a la vista: hay eventos de varias ciudades */}
            {!sinConcello && (
              <span className="rounded-md border border-[var(--linea)] bg-[var(--fondo)] px-1.5 py-px text-[11px] font-semibold tracking-normal text-[var(--tinta)] normal-case">
                {e.concello}
              </span>
            )}
          </p>
          <h3
            className={`mt-1 line-clamp-2 font-display leading-snug text-[var(--tinta)] group-hover/tarjeta:text-[var(--mar)] ${promo ? "text-xl" : "text-lg"}`}
          >
            {tituloEn(e, lang)}
          </h3>
          <p className="mt-1 truncate text-sm text-[var(--gris)]">
            📍 {e.lugares[0]?.nombre}
            {e.parroquia && e.parroquia !== e.lugares[0]?.nombre
              ? ` · ${e.parroquia}`
              : ""}
          </p>
          {promo && e.resumen && (
            <p className="mt-2 line-clamp-3 text-sm text-[var(--tinta)]/80 sm:line-clamp-2">
              {e.resumen}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {e.categorias.slice(0, 3).map((c) => (
              <EtiquetaCategoria key={c} c={c} />
            ))}
          </div>
        </div>
      </Link>
      {!pasado && (
        <div className="absolute right-2 bottom-2">
          <BotonGuardar slug={e.slug} titulo={tituloEn(e, lang)} />
        </div>
      )}
    </div>
  );
}
