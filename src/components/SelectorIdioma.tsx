"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { IDIOMAS, NOMBRE_IDIOMA, ruta, separarIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { useIdioma } from "./Idioma";

// Los filtros de la agenda van en la URL (?vista=mapa&cuando=finde…): se conservan al cambiar de idioma
function suscribir(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener("axenda:url", cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener("axenda:url", cb);
  };
}

/** La misma página en otro idioma. Se conserva la dirección, los filtros y el ancla. */
function useOtraVersion(destino: Idioma) {
  const pathname = usePathname();
  const resto = useSyncExternalStore(suscribir, () => window.location.search + window.location.hash, () => "");
  return ruta(destino, separarIdioma(pathname).path) + resto;
}

/** Botón de la cabecera: enseña el otro idioma («GL» si estás en castellano) */
export function CambiarIdioma() {
  const { lang } = useIdioma();
  const otro: Idioma = lang === "es" ? "gl" : "es";
  const href = useOtraVersion(otro);
  return (
    <Link
      href={href}
      hrefLang={otro}
      lang={otro}
      prefetch={false}
      title={NOMBRE_IDIOMA[otro]}
      aria-label={NOMBRE_IDIOMA[otro]}
      className="grid h-8 min-w-8 place-items-center rounded-lg px-1.5 text-xs font-semibold text-[var(--gris)] hover:bg-[var(--arena)] hover:text-[var(--tinta)]"
    >
      {otro.toUpperCase()}
    </Link>
  );
}

/** Los dos idiomas a la vista, para el pie de página */
export function IdiomasPie() {
  const { lang, t } = useIdioma();
  const hrefEs = useOtraVersion("es");
  const hrefGl = useOtraVersion("gl");
  const href: Record<Idioma, string> = { es: hrefEs, gl: hrefGl };
  return (
    <p className="mt-1" aria-label={t.nav.idioma}>
      {IDIOMAS.map((l, i) => (
        <span key={l}>
          {i > 0 && " · "}
          {l === lang ? (
            <span lang={l} className="font-medium text-[var(--tinta)]" aria-current="true">
              {NOMBRE_IDIOMA[l]}
            </span>
          ) : (
            <Link href={href[l]} hrefLang={l} lang={l} prefetch={false} className="underline">
              {NOMBRE_IDIOMA[l]}
            </Link>
          )}
        </span>
      ))}
    </p>
  );
}
