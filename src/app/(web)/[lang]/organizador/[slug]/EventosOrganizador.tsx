"use client";

import { useSyncExternalStore } from "react";
import { useIdioma } from "@/components/Idioma";
import { TarjetaEvento } from "@/components/TarjetaEvento";
import { dia, hoyGalicia, primerInicio, ultimoFin } from "@/lib/fechas";
import type { Evento } from "@/lib/tipos";

const sinSuscripcion = () => () => {};

/**
 * Próximos eventos y, debajo, los pasados. «Hoy» se calcula en el navegador (la página es estática):
 * antes de saberlo, todos salen como próximos, en orden de fecha.
 */
export default function EventosOrganizador({ eventos }: { eventos: Evento[] }) {
  const { t } = useIdioma();
  const hoy = useSyncExternalStore(sinSuscripcion, hoyGalicia, () => null);
  const x = t.organizador;
  const terminado = (e: Evento) => hoy !== null && dia(ultimoFin(e)) < hoy;
  const proximos = eventos.filter((e) => !terminado(e)).sort((a, b) => primerInicio(a).localeCompare(primerInicio(b)));
  const pasados = eventos.filter(terminado).sort((a, b) => ultimoFin(b).localeCompare(ultimoFin(a)));
  return (
    <>
      <h2 className="font-display text-2xl">{x.proximos}</h2>
      {proximos.length ? (
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {proximos.map((e) => (
            <TarjetaEvento key={e.slug} e={e} hoy={hoy ?? undefined} />
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[var(--gris)]">{x.sinProximos}</p>
      )}
      {pasados.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-2xl">{x.pasados}</h2>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {pasados.map((e) => (
              <TarjetaEvento key={e.slug} e={e} hoy={hoy ?? undefined} pasado />
            ))}
          </div>
        </>
      )}
    </>
  );
}
