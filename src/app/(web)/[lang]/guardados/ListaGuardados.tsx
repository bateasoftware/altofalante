"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useGuardados } from "@/components/Guardar";
import { useIdioma } from "@/components/Idioma";
import { TarjetaEvento } from "@/components/TarjetaEvento";
import { dia, hoyGalicia, primerInicio, ultimoFin } from "@/lib/fechas";
import { quitarGuardados } from "@/lib/guardados";
import type { Evento } from "@/lib/tipos";

type Estado = { slugs: string; eventos: Evento[] } | "error" | null;

export default function ListaGuardados() {
  const { t: textos, ruta } = useIdioma();
  const t = textos.guardados;
  const slugs = useGuardados();
  const clave = slugs.join(",");
  const [datos, setDatos] = useState<Estado>(null);
  // En el servidor (y en la primera pintura) no se sabe qué hay guardado: «Cargando…» en vez de «no tienes nada»
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    fetch(`/api/guardados?slugs=${encodeURIComponent(clave)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j: { eventos: Evento[] }) => vivo && setDatos({ slugs: clave, eventos: j.eventos }))
      .catch(() => vivo && setDatos("error"));
    return () => {
      vivo = false;
    };
  }, [clave]);

  if (!montado) return <p className="text-[var(--gris)]">{t.cargando}</p>;
  if (!slugs.length)
    return (
      <div className="rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">
        <p>{t.vacio}</p>
        <Link href={ruta("/")} className="mt-3 inline-block font-medium text-[var(--mar)] underline">
          {t.verAgenda}
        </Link>
      </div>
    );
  if (datos === "error") return <p className="text-[var(--gris)]">{t.error}</p>;
  // Mientras llegan los datos de la lista nueva se sigue enseñando la anterior (al quitar uno no parpadea)
  if (!datos) return <p className="text-[var(--gris)]">{t.cargando}</p>;

  const hoy = hoyGalicia();
  const vivos = datos.eventos.filter((e) => slugs.includes(e.slug));
  const encontrados = new Set(datos.eventos.map((e) => e.slug));
  const perdidos = datos.slugs.split(",").filter((s) => slugs.includes(s) && !encontrados.has(s));
  const proximos = vivos.filter((e) => dia(ultimoFin(e)) >= hoy).sort((a, b) => primerInicio(a).localeCompare(primerInicio(b)));
  const pasados = vivos.filter((e) => dia(ultimoFin(e)) < hoy).sort((a, b) => primerInicio(b).localeCompare(primerInicio(a)));

  return (
    <>
      {proximos.length > 0 && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl">{t.proximos(proximos.length)}</h2>
            {/* Un .ics con todos (enlace normal: en iOS los data: URL no se abren bien) */}
            <a
              href={`/api/guardados/calendario.ics?slugs=${encodeURIComponent(proximos.map((e) => e.slug).join(","))}`}
              className="rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              {t.calendarioTodos}
            </a>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {proximos.map((e) => (
              <TarjetaEvento key={e.slug} e={e} hoy={hoy} />
            ))}
          </div>
        </section>
      )}
      {perdidos.length > 0 && (
        <p className="mt-6 text-sm text-[var(--gris)]">
          {t.noDisponibles(perdidos.length)}{" "}
          <button type="button" onClick={() => quitarGuardados(perdidos)} className="font-medium text-[var(--mar)] underline">
            {t.quitarNoDisponibles(perdidos.length)}
          </button>
        </p>
      )}
      {pasados.length > 0 && (
        <section className="mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl">{t.pasados(pasados.length)}</h2>
            <button type="button" onClick={() => quitarGuardados(pasados.map((e) => e.slug))} className="text-sm font-medium text-[var(--mar)] underline">
              {t.quitarPasados}
            </button>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {pasados.map((e) => (
              <TarjetaEvento key={e.slug} e={e} pasado />
            ))}
          </div>
        </section>
      )}
      {!proximos.length && !pasados.length && !perdidos.length && <p className="text-[var(--gris)]">{t.cargando}</p>}
    </>
  );
}
