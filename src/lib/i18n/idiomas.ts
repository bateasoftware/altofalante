// Idiomas de la web pública. El castellano va sin prefijo (las direcciones de siempre) y el gallego bajo /gl.
// Internamente las dos versiones viven bajo app/(web)/[lang]; next.config.ts reescribe «/…» a «/es/…».
export const IDIOMAS = ["es", "gl"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const IDIOMA_BASE: Idioma = "es";

export const esIdioma = (x: string): x is Idioma => (IDIOMAS as readonly string[]).includes(x);

export const NOMBRE_IDIOMA: Record<Idioma, string> = { es: "Castellano", gl: "Galego" };
export const LOCALE_OG: Record<Idioma, string> = { es: "es_ES", gl: "gl_ES" };

/** Dirección pública de una página en un idioma: «/concello/baiona» → «/gl/concello/baiona» */
export function ruta(lang: Idioma, path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (lang === IDIOMA_BASE) return p;
  if (p === "/") return "/gl";
  return p.startsWith("/?") ? `/gl${p.slice(1)}` : `/gl${p}`;
}

/** Quita el prefijo de idioma de una dirección («/gl/evento/x» → «/evento/x») y dice cuál llevaba */
export function separarIdioma(pathname: string): { lang: Idioma; path: string } {
  for (const l of IDIOMAS) {
    if (pathname === `/${l}`) return { lang: l, path: "/" };
    if (pathname.startsWith(`/${l}/`)) return { lang: l, path: pathname.slice(l.length + 1) };
  }
  return { lang: IDIOMA_BASE, path: pathname || "/" };
}

/** Metadatos de idioma de una página: su dirección canónica y la de la otra versión (hreflang) */
export function alternativas(lang: Idioma, path: string) {
  return {
    canonical: ruta(lang, path),
    languages: { es: ruta("es", path), gl: ruta("gl", path), "x-default": ruta("es", path) },
  };
}
