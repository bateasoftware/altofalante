"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { useIdioma } from "./Idioma";

// Modo claro u oscuro. Por defecto sigue al sistema; si alguien elige uno, se recuerda en este navegador (localStorage,
// sin cookies ni nada que salga del dispositivo). El script de <head> lo aplica antes de pintar: sin parpadeo.
export type PreferenciaTema = "sistema" | "claro" | "oscuro";
const CLAVE = "altofalante-tema";

/**
 * Temporada de Navidad: del 1 de diciembre al 6 de enero (Reyes), con la fecha de Galicia del navegador.
 * Pone `data-temporada="nadal"` en <html> y los toques navideños de globals.css se encienden solos; el resto del año, nada.
 * Se calcula en el navegador (no en el render estático). Para verlo fuera de fecha: `?nadal=1` en cualquier página.
 */
const JS_TEMPORADA = `var d=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Madrid",month:"2-digit",day:"2-digit"}).format(new Date());if(d>="12-01"||d<="01-06"||/[?&]nadal=1/.test(location.search))document.documentElement.setAttribute("data-temporada","nadal")`;

/** Lo mismo que JS_TEMPORADA, para reponerlo desde React. `?nadal=1` vale para toda la visita (al navegar se pierde de la URL). */
function esNadal(): boolean {
  try {
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", month: "2-digit", day: "2-digit" }).format(new Date());
    if (/[?&]nadal=1/.test(location.search)) sessionStorage.setItem("altofalante-nadal", "1");
    return d >= "12-01" || d <= "01-06" || sessionStorage.getItem("altofalante-nadal") === "1";
  } catch {
    return false;
  }
}

/** Se ejecuta en <head>, antes de pintar la página */
export const SCRIPT_TEMA = `(function(){try{var p=localStorage.getItem("${CLAVE}");var o=p==="oscuro"||(p!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-tema",o?"oscuro":"claro")}catch(e){}try{${JS_TEMPORADA}}catch(e){}})()`;

/** El script del tema para el <head> de los layouts raíz (en el cliente se deja como texto: ya se ejecutó) */
export function ScriptTema() {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />;
}

const EVENTO = "altofalante:tema";
const leer = (): PreferenciaTema => {
  try {
    const p = localStorage.getItem(CLAVE);
    return p === "claro" || p === "oscuro" ? p : "sistema";
  } catch {
    return "sistema";
  }
};
function aplicar(p: PreferenciaTema) {
  const oscuro = p === "oscuro" || (p === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-tema", oscuro ? "oscuro" : "claro");
}
function suscribir(cb: () => void) {
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("storage", cb);
  };
}

/**
 * Al cambiar de idioma (o cualquier cambio de la raíz de la página) React vuelve a escribir <html> y borra `data-tema`:
 * la página caería al tema del sistema, que puede ser el contrario al elegido. Este componente lo repone antes de que se pinte
 * (un MutationObserver corre antes del siguiente fotograma) y vigila que no vuelva a desaparecer.
 */
export function MantenerTema() {
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    // Se calcula por fecha y no leyendo <html>: al cambiar de idioma este componente se monta otra vez cuando React ya la ha borrado
    const temporada = esNadal();
    const reponer = () => {
      if (!raiz.hasAttribute("data-tema")) aplicar(leer());
      if (temporada && !raiz.hasAttribute("data-temporada")) raiz.setAttribute("data-temporada", "nadal");
    };
    reponer();
    const vigilante = new MutationObserver(reponer);
    vigilante.observe(raiz, { attributes: true, attributeFilter: ["data-tema", "data-temporada"] });
    return () => vigilante.disconnect();
  }, []);
  return null;
}

export function usePreferenciaTema(): [PreferenciaTema, (p: PreferenciaTema) => void] {
  const pref = useSyncExternalStore(suscribir, leer, () => "sistema" as const);
  const elegir = (p: PreferenciaTema) => {
    try {
      if (p === "sistema") localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, p);
    } catch {
      // sin almacenamiento: vale solo para esta visita
    }
    aplicar(p);
    window.dispatchEvent(new Event(EVENTO));
  };
  // En «Automático», si el sistema cambia (de día a noche), la web también
  useEffect(() => {
    if (pref !== "sistema") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const cambio = () => aplicar("sistema");
    mq.addEventListener("change", cambio);
    return () => mq.removeEventListener("change", cambio);
  }, [pref]);
  return [pref, elegir];
}

const ICONO: Record<PreferenciaTema, React.ReactNode> = {
  sistema: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  claro: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  oscuro: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
};
const ORDEN: PreferenciaTema[] = ["sistema", "claro", "oscuro"];

function Icono({ p }: { p: PreferenciaTema }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONO[p]}
    </svg>
  );
}

/** Botón de la cabecera (pantallas anchas): cambia Automático → Claro → Oscuro */
export function BotonTema() {
  const { t } = useIdioma();
  const [pref, elegir] = usePreferenciaTema();
  const siguiente = ORDEN[(ORDEN.indexOf(pref) + 1) % ORDEN.length];
  const nombre = `${t.nav.tema}: ${t.nav.temas[pref]}`;
  return (
    <button
      type="button"
      onClick={() => elegir(siguiente)}
      title={nombre}
      aria-label={nombre}
      className="hidden h-8 w-8 place-items-center rounded-lg text-[var(--gris)] hover:bg-[var(--arena)] hover:text-[var(--tinta)] md:grid"
    >
      {/* En el HTML del servidor sale «automático»; useSyncExternalStore pone la guardada al hidratar */}
      <Icono p={pref} />
    </button>
  );
}

/** Las tres opciones a la vista, para el menú del móvil */
export function OpcionesTema() {
  const { t } = useIdioma();
  const [pref, elegir] = usePreferenciaTema();
  return (
    <div className="border-t border-[var(--linea)] px-4 py-3">
      <p className="mb-2 text-xs font-medium text-[var(--gris)]">{t.nav.tema}</p>
      <div className="flex gap-1 rounded-2xl bg-[var(--arena)] p-1" role="radiogroup" aria-label={t.nav.tema}>
        {ORDEN.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={pref === p}
            onClick={() => elegir(p)}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium ${pref === p ? "bg-[var(--papel)] text-[var(--tinta)] shadow-sm" : "text-[var(--gris)]"}`}
          >
            <Icono p={p} />
            {t.nav.temas[p]}
          </button>
        ))}
      </div>
    </div>
  );
}
