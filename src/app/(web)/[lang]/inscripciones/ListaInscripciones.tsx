"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useIdioma } from "@/components/Idioma";
import { TarjetaEvento } from "@/components/TarjetaEvento";
import { fechaCorta, hoyGalicia } from "@/lib/fechas";
import { diasParaCierre, repartirInscripciones } from "@/lib/inscripcion";
import { slugConcello } from "@/lib/slug";
import type { Evento } from "@/lib/tipos";

const sinSuscripcion = () => () => {};

/** Etiqueta de una inscripción abierta: «Cierra hoy», «Cierra mañana» o «Quedan N días · hasta el …» */
export function useEtiquetaCierre() {
  const { lang, t } = useIdioma();
  const x = t.inscripciones;
  return (e: Evento, hoy: string) => {
    const hasta = e.inscripcion?.hasta;
    if (!hasta) return x.abierta;
    const n = diasParaCierre(hasta, hoy);
    return n <= 0 ? x.cierraHoy : n === 1 ? x.cierraManana : x.quedan(n, fechaCorta(hasta, lang));
  };
}

/** Abiertas, próximas y sin fecha de cierre, con filtro por concello (?concello=). «Hoy» solo existe en el navegador. */
export default function ListaInscripciones({ eventos }: { eventos: Evento[] }) {
  const { lang, t: tx, ruta } = useIdioma();
  const t = tx.inscripciones;
  const etiquetaCierre = useEtiquetaCierre();
  const hoy = useSyncExternalStore(sinSuscripcion, hoyGalicia, () => null);
  const params = useSearchParams();
  const concellos = [...new Set(eventos.map((e) => e.concello))].sort();
  const concello = concellos.find((c) => slugConcello(c) === params.get("concello")) ?? "";
  if (!hoy) return <div className="h-40 animate-pulse rounded-2xl bg-[var(--arena)]" />;

  const { abiertas, proximas, sinFecha } = repartirInscripciones(
    eventos.filter((e) => !concello || e.concello === concello),
    hoy,
  );
  const chip = (activo: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${activo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`;
  const rejilla = (lista: Evento[], etiqueta: (e: Evento) => string) => (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
      {lista.map((e) => (
        <TarjetaEvento key={e.slug} e={e} hoy={hoy} etiqueta={etiqueta(e)} />
      ))}
    </div>
  );

  return (
    <>
      {concellos.length > 1 && (
        <div className="sin-barra -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={tx.explorador.concello}>
          <Link href={ruta("/inscripciones")} scroll={false} className={chip(!concello)}>
            {tx.explorador.todosConcellos}
          </Link>
          {concellos.map((c) => (
            <Link key={c} href={ruta(`/inscripciones?concello=${slugConcello(c)}`)} scroll={false} className={chip(c === concello)}>
              {c}
            </Link>
          ))}
        </div>
      )}

      <h2 className="mb-3 font-display text-2xl">{t.abiertas(abiertas.length)}</h2>
      {abiertas.length ? (
        rejilla(abiertas, (e) => etiquetaCierre(e, hoy))
      ) : (
        <p className="rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">{t.ninguna(concello)}</p>
      )}

      {proximas.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 font-display text-2xl">{t.proximas(proximas.length)}</h2>
          {rejilla(proximas, (e) => t.abre(fechaCorta(e.inscripcion!.desde!, lang)))}
        </>
      )}

      {sinFecha.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-2xl">{t.sinFecha(sinFecha.length)}</h2>
          <p className="mb-3 text-sm text-[var(--gris)]">{t.sinFechaAyuda}</p>
          {rejilla(sinFecha, () => t.abierta)}
        </>
      )}

      <p className="mt-10 text-sm text-[var(--gris)]">
        {t.organizas}{" "}
        <Link href={ruta("/enviar")} className="font-medium text-[var(--mar)] underline">
          {t.cartel}
        </Link>{" "}
        {t.laAnadimos}
      </p>
    </>
  );
}
