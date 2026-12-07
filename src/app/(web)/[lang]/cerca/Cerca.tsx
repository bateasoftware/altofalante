"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { TarjetaEvento } from "@/components/TarjetaEvento";
import { useIdioma } from "@/components/Idioma";
import { esPeriodo, esRadio, PERIODOS, planesCerca, RADIO_INICIAL, RADIOS, textoKm, type Periodo, type PlanCerca, type Punto } from "@/lib/cerca";
import { capitalizar, dia, fechaCorta, fechaHoraGalicia, fechaLarga, hora } from "@/lib/fechas";
import type { Evento } from "@/lib/tipos";
import { porComarca } from "@/lib/zona";

type Concello = Punto & { nombre: string; slug: string };

// La ubicación del navegador se guarda solo en esta pestaña (sessionStorage), para no pedirla otra vez al volver de una ficha.
// Nunca va a la URL ni al servidor.
const CLAVE = "altofalante-cerca";
const oyentes = new Set<() => void>();
const suscribir = (f: () => void) => (oyentes.add(f), () => void oyentes.delete(f));
const leerGuardada = () => {
  try {
    return sessionStorage.getItem(CLAVE);
  } catch {
    return null;
  }
};
function guardar(p: Punto | null) {
  try {
    if (p) sessionStorage.setItem(CLAVE, JSON.stringify({ lat: p.lat, lng: p.lng }));
    else sessionStorage.removeItem(CLAVE);
  } catch {}
  oyentes.forEach((f) => f());
}
const sinSuscripcion = () => () => {};

type Estado = "nada" | "buscando" | "permiso" | "error" | "sin-geo";
type Plataforma = "iosChrome" | "iosSafari" | "android" | "otro";

/** Para explicar dónde se activa la ubicación: en el iPhone, Chrome necesita el permiso del sistema además del de la web */
function plataforma(): Plataforma {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS/.test(ua) ? "iosChrome" : "iosSafari";
  return /Android/.test(ua) ? "android" : "otro";
}

/** Filtros en la URL: ?km=10&cuando=hoy&desde=vigo (el concello, nunca las coordenadas) */
export default function Cerca({ eventos, concellos }: { eventos: Evento[]; concellos: Concello[] }) {
  const { t: tx, ruta } = useIdioma();
  const t = tx.cerca;
  const router = useRouter();
  const params = useSearchParams();
  const ahora = useSyncExternalStore(sinSuscripcion, fechaHoraGalicia, () => null);
  const guardada = useSyncExternalStore(suscribir, leerGuardada, () => null);
  const [estado, setEstado] = useState<Estado>("nada");
  const [como, setComo] = useState<Plataforma>("otro");

  const km = esRadio(params.get("km")) ? Number(params.get("km")) : RADIO_INICIAL;
  const cuando: Periodo = esPeriodo(params.get("cuando")) ? (params.get("cuando") as Periodo) : "hoy";
  const desde = concellos.find((c) => c.slug === params.get("desde")) ?? null;
  const gps = useMemo<Punto | null>(() => {
    try {
      const p = guardada ? JSON.parse(guardada) : null;
      return typeof p?.lat === "number" && typeof p?.lng === "number" ? p : null;
    } catch {
      return null;
    }
  }, [guardada]);
  const punto = desde ?? gps;

  const enlace = (cambios: Record<string, string | null>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null) q.delete(k);
      else q.set(k, v);
    }
    const s = q.toString();
    return ruta(`/cerca${s ? `?${s}` : ""}`);
  };

  const usarUbicacion = () => {
    if (!("geolocation" in navigator)) return setEstado("sin-geo");
    setEstado("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        guardar({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setEstado("nada");
        if (desde) router.replace(enlace({ desde: null }), { scroll: false });
      },
      (err) => {
        setComo(plataforma());
        setEstado(err.code === err.PERMISSION_DENIED ? "permiso" : "error");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    );
  };

  const resultado = useMemo(() => (punto && ahora ? planesCerca(eventos, punto, km, cuando, ahora) : null), [eventos, punto, km, cuando, ahora]);

  const chip = (activo: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${activo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`;
  const fila = "sin-barra -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0";

  const avisos: Partial<Record<Estado, string>> = { buscando: t.buscando, permiso: t.errorPermiso, error: t.errorOtro, "sin-geo": t.sinGeo };

  return (
    <>
      {/* Desde dónde: la ubicación del navegador o el centro de un concello */}
      <div className="rounded-2xl border border-[var(--linea)] bg-white p-4">
        {/* Aquí sin desplazamiento lateral: el concello elegido tiene que verse */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={usarUbicacion} disabled={estado === "buscando"} className={chip(!desde && !!gps)}>
            {gps && !desde ? `📍 ${t.desdeAqui}` : t.usarUbicacion}
          </button>
          <span className="shrink-0 text-sm text-[var(--gris)]">{t.oDesde}</span>
          {/* Pocos concellos: botones; muchos (toda la provincia): un desplegable por comarcas */}
          {concellos.length <= 8 ? (
            concellos.map((c) => (
              <Link key={c.slug} href={enlace({ desde: c.slug })} scroll={false} replace className={chip(desde?.slug === c.slug)}>
                {c.nombre}
              </Link>
            ))
          ) : (
            <select
              value={desde?.slug ?? ""}
              onChange={(ev) => ev.target.value && router.replace(enlace({ desde: ev.target.value }), { scroll: false })}
              className={`${chip(!!desde)} pr-8`}
              aria-label={t.oDesde}
            >
              <option value="">{t.eligeConcello}</option>
              {porComarca(concellos, (c) => c.nombre).map((g) => (
                <optgroup key={g.comarca} label={tx.concellos.comarca(g.comarca)}>
                  {g.items.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nombre}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
        </div>
        {avisos[estado] && (
          <p role="status" className={`mt-3 text-sm ${estado === "buscando" ? "text-[var(--gris)]" : "text-red-700"}`}>
            {avisos[estado]}
          </p>
        )}
        {(estado === "permiso" || estado === "error") && <p className="mt-1 text-sm text-[var(--tinta)]">{t.comoActivar[como]}</p>}
        <p className="mt-3 text-xs text-[var(--gris)]">{t.privacidad}</p>
      </div>

      {/* Distancia y periodo */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div role="group" aria-label={t.distancia}>
          <p className="mb-1 text-xs font-semibold tracking-wide text-[var(--gris)] uppercase">{t.distancia}</p>
          <div className={fila}>
            {RADIOS.map((r) => (
              <Link key={r} href={enlace({ km: String(r) })} scroll={false} replace className={chip(r === km)}>
                {r} km
              </Link>
            ))}
          </div>
        </div>
        <div role="group" aria-label={t.cuando}>
          <p className="mb-1 text-xs font-semibold tracking-wide text-[var(--gris)] uppercase">{t.cuando}</p>
          <div className={fila}>
            {PERIODOS.map((p) => (
              <Link key={p} href={enlace({ cuando: p })} scroll={false} replace className={chip(p === cuando)}>
                {t.periodos[p]}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {punto && !resultado && <div className="mt-6 h-40 animate-pulse rounded-2xl bg-[var(--arena)]" />}
      {resultado && ahora && <Resultado {...resultado} km={km} cuando={cuando} hoy={dia(ahora)} enlace={enlace} />}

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

function Resultado({
  planes,
  abiertas,
  masCercano,
  km,
  cuando,
  hoy,
  enlace,
}: ReturnType<typeof planesCerca> & { km: number; cuando: Periodo; hoy: string; enlace: (c: Record<string, string | null>) => string }) {
  const { lang, t: tx } = useIdioma();
  const t = tx.cerca;

  const etiqueta = (x: PlanCerca) => {
    const distancia = t.hasta(textoKm(x.km, lang));
    if (x.enCurso) return `${t.ahora} · ${distancia}`;
    // Si no es la primera sesión, la tarjeta enseña la fecha de la primera: decimos cuál es la próxima
    if (x.sesion !== x.e.sesiones[0]) return `${t.proxima(`${fechaCorta(x.sesion.inicio, lang)}${hora(x.sesion.inicio) ? ` · ${hora(x.sesion.inicio)}` : ""}`)} · ${distancia}`;
    return distancia;
  };

  // Por días (lo que ya está pasando, en hoy)
  const dias = new Map<string, PlanCerca[]>();
  for (const x of planes) {
    const d = x.enCurso ? hoy : dia(x.sesion.inicio) < hoy ? hoy : dia(x.sesion.inicio);
    dias.set(d, [...(dias.get(d) ?? []), x]);
  }
  const siguienteRadio = RADIOS.find((r) => r > km && masCercano !== null && masCercano <= r);

  return (
    <section className="mt-6">
      <p className="mb-3 text-sm font-medium text-[var(--gris)]">{t.resultado(planes.length)}</p>
      {planes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">
          <p>
            {t.ninguno(km)}
            {masCercano !== null && ` ${t.masCercano(textoKm(masCercano, lang))}`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {siguienteRadio && (
              <Link href={enlace({ km: String(siguienteRadio) })} scroll={false} replace className="rounded-full bg-[var(--tinta)] px-3 py-1.5 text-sm font-medium text-white">
                {t.ampliar(siguienteRadio)}
              </Link>
            )}
            {cuando !== "semana" && (
              <Link href={enlace({ cuando: "semana" })} scroll={false} replace className="rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 text-sm font-medium">
                {t.semana}
              </Link>
            )}
          </div>
        </div>
      )}
      {[...dias].map(([d, lista]) => (
        <div key={d} className="mb-6">
          {cuando !== "hoy" && <h2 className="mb-3 font-display text-2xl">{d === hoy ? tx.cerca.periodos.hoy : capitalizar(fechaLarga(d, lang))}</h2>}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {lista.map((x) => (
              <TarjetaEvento key={x.e.slug} e={x.e} hoy={hoy} dia={d} etiqueta={etiqueta(x)} via="cerca" />
            ))}
          </div>
        </div>
      ))}

      {abiertas.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 font-display text-2xl">{t.abiertas}</h2>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {abiertas.map((x) => (
              <TarjetaEvento key={x.e.slug} e={x.e} hoy={hoy} etiqueta={t.hasta(textoKm(x.km, lang))} via="cerca" />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
