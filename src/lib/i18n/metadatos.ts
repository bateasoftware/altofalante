import type { Metadata } from "next";
import { SITIO } from "../sitio";
import { LOCALE_OG, type Idioma } from "./idiomas";
import { TEXTOS } from "./textos";

/** Metadatos generales de la web en un idioma (título, descripción, Open Graph y verificación de Google) */
export function metadatosRaiz(lang: Idioma): Metadata {
  const t = TEXTOS[lang];
  return {
    metadataBase: new URL(SITIO.url),
    title: { default: `${SITIO.nombre} · ${t.lema}`, template: `%s · ${SITIO.nombre}` },
    description: t.descripcion,
    appleWebApp: { capable: true, title: SITIO.nombre, statusBarStyle: "default" },
    openGraph: { siteName: SITIO.nombre, locale: LOCALE_OG[lang], type: "website" },
    twitter: { card: "summary_large_image" },
    // Google Search Console: GOOGLE_SITE_VERIFICATION es el valor de la meta que da Google (ver docs/pendientes-juan.md)
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  };
}
