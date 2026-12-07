"use client";

import dynamic from "next/dynamic";
import { useMemo, useSyncExternalStore } from "react";
import type { Categoria, Evento } from "@/lib/tipos";
import { CATEGORIAS } from "@/lib/categorias";
import Link from "next/link";
import { capitalizar, dia, fechaCorta, fechaLarga, hoyGalicia, primerInicio, rangoFinde, ultimoFin } from "@/lib/fechas";
import { abiertoEntre, colocarLarga, esLargaDuracion, NOMBRE_MOMENTO } from "@/lib/larga-duracion";
import { slugConcello } from "@/lib/slug";
import { nombreCategoria } from "@/lib/categorias";
import { ordenDelDia } from "@/lib/realce";
import { cierraEntre, cierreInscripcion, diasParaCierre, repartirInscripciones } from "@/lib/inscripcion";
import { useIdioma } from "./Idioma";
import { TarjetaEvento } from "./TarjetaEvento";
import { Autopromo, AUTOPROMO } from "./Autopromo";
import Calendario from "./Calendario";
import { enZona, porComarca } from "@/lib/zona";
import { medirUso } from "@/lib/metricas/cliente";

const Mapa = dynamic(() => import("./Mapa"), {
  ssr: false,
  loading: () => <div className="h-[60vh] max-h-[520px] min-h-[320px] animate-pulse rounded-2xl bg-[var(--arena)]" />,
});

type Vista = "lista" | "mapa" | "calendario";
type Cuando = "proximos" | "finde" | "todos";

const VISTAS: Vista[] = ["lista", "mapa", "calendario"];
const CUANDOS: Cuando[] = ["proximos", "finde", "todos"];

// --- Filtros en la URL (?vista=mapa&cuando=finde&concello=baiona&cat=infantil,cine) ---
// La URL es la única fuente de verdad: así un filtro se puede compartir por WhatsApp.
const EVENTO_URL = "axenda:url";

function suscribirUrl(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(EVENTO_URL, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(EVENTO_URL, cb);
  };
}

/** Filtros que se cuentan (qué concellos, fechas y vistas se eligen); las categorías, al marcarlas en toggleCat */
const FILTRO_MEDIDO: Record<string, string> = { concello: "concello", cuando: "cuando", vista: "vista" };

function cambiarUrl(cambios: Record<string, string | null>) {
  for (const [k, v] of Object.entries(cambios)) if (v && FILTRO_MEDIDO[k]) medirUso(`filtro:${FILTRO_MEDIDO[k]}:${v}`);
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(cambios)) {
    if (v) p.set(k, v);
    else p.delete(k);
  }
  const qs = p.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  window.dispatchEvent(new Event(EVENTO_URL));
}

const sinSuscripcion = () => () => {};

export default function Explorador({ eventos, concelloFijo, hoyServidor = null }: { eventos: Evento[]; concelloFijo?: string; hoyServidor?: string | null }) {
  const { lang, t } = useIdioma();
  const x = t.explorador;
  // "Hoy" y la URL existen en el navegador; en el HTML estático se muestra un esqueleto.
  // Con `hoyServidor` (ExploradorAlDia, en cada visita) el HTML ya trae la lista con los filtros por defecto.
  const hoy = useSyncExternalStore(sinSuscripcion, hoyGalicia, () => hoyServidor);
  const busqueda = useSyncExternalStore(suscribirUrl, () => window.location.search, () => "");
  const listo = hoy !== null;

  const concellos = useMemo(() => [...new Set(eventos.map((e) => e.concello))].sort(), [eventos]);
  const catsPresentes = useMemo(
    () => (Object.keys(CATEGORIAS) as Categoria[]).filter((c) => eventos.some((e) => e.categorias.includes(c))),
    [eventos],
  );

  const p = new URLSearchParams(busqueda);
  const vista: Vista = VISTAS.some((v) => v === p.get("vista")) ? (p.get("vista") as Vista) : "lista";
  const cuando: Cuando = CUANDOS.some((c) => c === p.get("cuando")) ? (p.get("cuando") as Cuando) : "proximos";
  const concello = concelloFijo ?? concellos.find((c) => slugConcello(c) === p.get("concello")) ?? "";
  const catsUrl = p.get("cat")?.split(",") ?? [];
  const cats = catsPresentes.filter((c) => catsUrl.includes(c));

  // Filtrar unos cientos de eventos es instantáneo: no hace falta memorizar
  const pasaCuando = (e: Evento) => {
    if (!hoy || cuando === "todos" || vista === "calendario") return true;
    const fin = dia(ultimoFin(e));
    if (cuando === "proximos") return fin >= hoy;
    const [v, d] = rangoFinde(hoy);
    // También si la inscripción acaba ese fin de semana
    return (dia(primerInicio(e)) <= d && fin >= v) || !!cierraEntre(e, hoy, v, d);
  };
  // Sin el filtro de categorías: sirve para saber qué categorías tienen algo con el resto de filtros
  const sinCategoria = eventos.filter((e) => (!concello || e.concello === concello) && pasaCuando(e));
  const conEventos = new Set(sinCategoria.flatMap((e) => e.categorias));
  const filtrados = sinCategoria.filter((e) => !cats.length || cats.some((c) => e.categorias.includes(c)));

  // Las exposiciones y eventos largos no se repiten: van el día que abren o en sus últimos días,
  // y mientras tanto en el bloque «En curso» (con «Todos» se ven como siempre, por su fecha de inicio)
  const rango: [string, string | null] | null = !hoy || cuando === "todos" ? null : cuando === "finde" ? rangoFinde(hoy) : [hoy, null];
  const porDia = new Map<string, { e: Evento; etiqueta?: string }[]>();
  const enCurso: Evento[] = [];
  const poner = (d: string, x: { e: Evento; etiqueta?: string }) => porDia.set(d, [...(porDia.get(d) ?? []), x]);
  for (const e of filtrados) {
    // Inscripción que acaba antes del evento: sale también ese día, con el aviso
    const cierre = rango && hoy ? cierraEntre(e, hoy, rango[0], rango[1]) : null;
    if (cierre) poner(cierre, { e, etiqueta: t.tarjeta.ultimoDiaInscripcion });
    // En «Este finde», si solo entra por la inscripción, no se repite en sus fechas
    if (cierre && rango?.[1] && dia(primerInicio(e)) > rango[1]) continue;
    let d = dia(primerInicio(e));
    let etiqueta: string | undefined;
    const c = hoy ? cierreInscripcion(e) : null;
    if (c && hoy && c >= hoy) etiqueta = t.tarjeta.inscripcionHasta(fechaCorta(c, lang));
    if (rango && hoy && esLargaDuracion(e)) {
      const sitio = colocarLarga(e, hoy, rango[0], rango[1]);
      if (abiertoEntre(e, rango[0], rango[1] ?? hoy) && dia(primerInicio(e)) <= (rango[1] ?? hoy)) enCurso.push(e);
      if (!sitio) continue;
      d = sitio.dia;
      etiqueta ??= NOMBRE_MOMENTO[sitio.momento]; // el aviso de la inscripción manda
    }
    poner(d, { e, etiqueta });
  }
  const dias = [...porDia].sort(([a], [b]) => a.localeCompare(b));
  // Huecos de publicidad (de momento, autopromoción) entre días, cada AUTOPROMO.cada tarjetas, sin partir un día
  const huecoTras = new Map<string, number>();
  for (let i = 0, cuenta = 0, siguiente = AUTOPROMO.cada; i < dias.length - 1 && huecoTras.size < AUTOPROMO.maxPorPagina; i++) {
    cuenta += dias[i][1].length;
    if (cuenta >= siguiente) {
      huecoTras.set(dias[i][0], huecoTras.size);
      siguiente = cuenta + AUTOPROMO.cada;
    }
  }
  enCurso.sort((a, b) => ultimoFin(a).localeCompare(ultimoFin(b)));

  const toggleCat = (c: Categoria) => {
    const nuevas = cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c];
    if (!cats.includes(c)) medirUso(`filtro:categoria:${c}`);
    cambiarUrl({ cat: nuevas.length ? nuevas.join(",") : null });
  };

  const chip = (activo: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm transition whitespace-nowrap ${
      activo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"
    }`;

  return (
    <section className="min-w-0">
      {/* Selector de vista */}
      <div className="mb-4 flex w-full rounded-full bg-[var(--arena)] p-1 sm:inline-flex sm:w-auto" role="group" aria-label={x.vista}>
        {VISTAS.map((v) => (
          <button
            key={v}
            onClick={() => cambiarUrl({ vista: v === "lista" ? null : v })}
            aria-pressed={vista === v}
            className={`flex-1 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition sm:flex-none sm:px-4 ${
              vista === v ? "bg-white text-[var(--tinta)] shadow-sm" : "text-[var(--gris)]"
            }`}
          >
            {x[v]}
          </button>
        ))}
      </div>

      {/* Filtros: en móvil, filas que se desplazan en horizontal */}
      <div className="mb-6 space-y-3">
        <div className="sin-barra -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={x.cuando}>
          {vista !== "calendario" &&
            CUANDOS.map((k) => (
              <button key={k} onClick={() => cambiarUrl({ cuando: k === "proximos" ? null : k })} aria-pressed={cuando === k} className={chip(cuando === k)}>
                {x[k]}
              </button>
            ))}
          {!concelloFijo && (
            <select
              value={concello}
              onChange={(ev) => cambiarUrl({ concello: ev.target.value ? slugConcello(ev.target.value) : null })}
              className="shrink-0 rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 text-sm"
              aria-label={x.concello}
            >
              <option value="">{x.todosConcellos}</option>
              {/* Por comarcas; con pocos concellos con planes, sin agrupar */}
              {concellos.filter(enZona).length <= 6
                ? concellos.filter(enZona).map((c) => <option key={c}>{c}</option>)
                : porComarca(concellos.filter(enZona), (c) => c).map((g) => (
                    <optgroup key={g.comarca} label={t.concellos.comarca(g.comarca)}>
                      {g.items.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </optgroup>
                  ))}
              {/* Los extras de fuera de la zona, aparte */}
              {concellos.some((c) => !enZona(c)) && (
                <optgroup label={x.otrosConcellos}>
                  {concellos
                    .filter((c) => !enZona(c))
                    .map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                </optgroup>
              )}
            </select>
          )}
        </div>
        <div className="sin-barra -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={x.categorias}>
          {catsPresentes.map((c) => {
            // Sin eventos con los filtros de ahora: se ve apagada y no se puede marcar (si ya estaba marcada, sí se puede quitar)
            const vacia = listo && !conEventos.has(c) && !cats.includes(c);
            return (
              <button
                key={c}
                onClick={() => toggleCat(c)}
                aria-pressed={cats.includes(c)}
                disabled={vacia}
                title={vacia ? x.categoriaVacia : undefined}
                className={`${chip(cats.includes(c))} disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:opacity-40`}
              >
                {CATEGORIAS[c].emoji} {nombreCategoria(c, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {!listo ? (
        <Esqueleto />
      ) : (
        <>
          {vista === "lista" && enCurso.length > 0 && <EnCurso eventos={enCurso} hoy={hoy} concello={concello} finde={cuando === "finde"} />}
          {vista === "lista" && (
            <Inscripciones
              eventos={repartirInscripciones(
                eventos.filter((e) => (!concello || e.concello === concello) && (!cats.length || cats.some((c) => e.categorias.includes(c)))),
                hoy,
              ).abiertas}
              hoy={hoy}
              concello={concello}
            />
          )}
          {vista === "lista" &&
            (dias.length ? (
              <div className="space-y-8">
                {dias.map(([d, evs]) => (
                  <div key={d}>
                    <h2 className="mb-3 font-display text-xl text-[var(--tinta)]">
                      {d === hoy ? x.hoy : ""}
                      {capitalizar(fechaLarga(d, lang))}
                      {x.diasSenalados[d.slice(5)] && (
                        <span className="ml-2 inline-block rounded-full bg-[var(--arena)] px-2.5 py-0.5 align-middle font-sans text-xs font-medium">{x.diasSenalados[d.slice(5)]}</span>
                      )}
                    </h2>
                    {/* minmax(0,1fr): sin esto la columna crece con el texto largo y desborda en móvil */}
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                      {ordenDelDia(evs, (x) => x.e, hoy, d).map(({ e, etiqueta }) => (
                        <TarjetaEvento key={`${e.slug}-${etiqueta ?? ""}`} e={e} pasado={dia(ultimoFin(e)) < hoy} hoy={hoy} etiqueta={etiqueta} dia={d} sinConcello={!!concelloFijo} />
                      ))}
                    </div>
                    {huecoTras.has(d) && (
                      <div className="mt-8">
                        <Autopromo lang={lang} n={huecoTras.get(d)!} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Vacio
                hayFiltros={!!cats.length || (!!concello && !concelloFijo)}
                onTodos={() => cambiarUrl({ cuando: "todos" })}
                onLimpiar={() => cambiarUrl({ cat: null, concello: null })}
              />
            ))}

          {vista === "mapa" && (
            <>
              <Mapa eventos={filtrados} />
              <p className="mt-2 text-xs text-[var(--gris)]">
                {x.eventosEnMapa(filtrados.length)}
              </p>
            </>
          )}

          {vista === "calendario" && (
            <Calendario
              eventos={eventos.filter((e) => (!concello || e.concello === concello) && (!cats.length || cats.some((c) => e.categorias.includes(c))))}
              hoy={hoy}
            />
          )}
        </>
      )}
    </section>
  );
}

/** Inscripciones abiertas (la que cierra antes, primero): plegado, como las exposiciones */
function Inscripciones({ eventos, hoy, concello }: { eventos: Evento[]; hoy: string; concello: string }) {
  const { lang, t, ruta } = useIdioma();
  const x = t.explorador;
  const n = eventos.length;
  if (!n) return null;
  const primera = eventos[0].inscripcion!.hasta!;
  const cuando = t.inscripciones.cuandoCierra(diasParaCierre(primera, hoy), fechaLarga(primera, lang));
  const etiqueta = (e: Evento) => {
    const d = diasParaCierre(e.inscripcion!.hasta!, hoy);
    return d <= 0 ? t.inscripciones.cierraHoy : d === 1 ? t.inscripciones.cierraManana : t.inscripciones.quedan(d, fechaCorta(e.inscripcion!.hasta!, lang));
  };
  return (
    <details className="group mb-8 rounded-2xl border border-[var(--linea)] bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="text-2xl" aria-hidden>
          ✍️
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg text-[var(--tinta)]">{x.inscripcionesAbiertas(n)}</span>
          <span className="block text-sm text-[var(--gris)]">{x.inscripcionesAyuda(cuando)}</span>
        </span>
        <span className="text-sm text-[var(--mar)] group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <div className="border-t border-[var(--linea)] p-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {eventos.slice(0, 6).map((e) => (
            <TarjetaEvento key={e.slug} e={e} hoy={hoy} etiqueta={etiqueta(e)} />
          ))}
        </div>
        <Link href={ruta(`/inscripciones${concello ? `?concello=${slugConcello(concello)}` : ""}`)} className="mt-4 inline-block text-sm font-medium text-[var(--mar)] underline">
          {x.todasInscripciones}
        </Link>
      </div>
    </details>
  );
}

/** Exposiciones y eventos largos abiertos: plegado, para que no tapen la agenda del día a día */
function EnCurso({ eventos, hoy, concello, finde }: { eventos: Evento[]; hoy: string; concello: string; finde: boolean }) {
  const { lang, t, ruta } = useIdioma();
  const x = t.explorador;
  const n = eventos.length;
  return (
    <details className="group mb-8 rounded-2xl border border-[var(--linea)] bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="text-2xl" aria-hidden>
          🖼️
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg text-[var(--tinta)]">
            {finde ? x.abiertasFinde : x.enCurso}: {x.muestras(n)}
          </span>
          <span className="block text-sm text-[var(--gris)]">{x.enCursoAyuda}</span>
        </span>
        <span className="text-sm text-[var(--mar)] group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <div className="border-t border-[var(--linea)] p-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {eventos.map((e) => (
            <TarjetaEvento key={e.slug} e={e} hoy={hoy} etiqueta={x.hasta(fechaCorta(ultimoFin(e), lang))} />
          ))}
        </div>
        <Link href={ruta(`/exposiciones${concello ? `?concello=${slugConcello(concello)}` : ""}`)} className="mt-4 inline-block text-sm font-medium text-[var(--mar)] underline">
          {x.todasExposiciones}
        </Link>
      </div>
    </details>
  );
}

function Esqueleto() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="h-6 w-48 animate-pulse rounded bg-[var(--arena)]" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl bg-[var(--arena)] sm:h-36" />
      ))}
    </div>
  );
}

function Vacio({ hayFiltros, onTodos, onLimpiar }: { hayFiltros: boolean; onTodos: () => void; onLimpiar: () => void }) {
  const x = useIdioma().t.explorador;
  return (
    <div className="rounded-2xl border border-dashed border-[var(--linea)] p-8 text-center text-[var(--gris)]">
      <p>{x.sinEventos}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-4">
        {hayFiltros && (
          <button onClick={onLimpiar} className="font-medium text-[var(--mar)] underline">
            {x.quitarFiltros}
          </button>
        )}
        <button onClick={onTodos} className="font-medium text-[var(--mar)] underline">
          {x.verPasados}
        </button>
      </div>
    </div>
  );
}
