import type { MetadataRoute } from "next";
import { concellos, organizadores, todosLosEventos } from "@/lib/eventos";
import { IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { SITIO } from "@/lib/sitio";

type Entrada = Omit<MetadataRoute.Sitemap[number], "url" | "alternates">;

/** Una entrada por idioma, cada una con su equivalente en el otro (hreflang) */
function enAmbosIdiomas(path: string, extra: Entrada): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(IDIOMAS.map((l) => [l, `${SITIO.url}${ruta(l, path)}`]));
  return IDIOMAS.map((l) => ({ url: `${SITIO.url}${ruta(l, path)}`, ...extra, alternates: { languages } }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Los concellos de fuera de la zona (extras) no: tienen pocos planes sueltos. Sus fichas sí van.
  const lista = (await concellos()).filter((c) => c.zona);
  return [
    ...enAmbosIdiomas("/", { changeFrequency: "daily", priority: 1 }),
    ...enAmbosIdiomas("/finde", { changeFrequency: "daily", priority: 0.8 }),
    ...enAmbosIdiomas("/ninos", { changeFrequency: "daily", priority: 0.8 }),
    ...enAmbosIdiomas("/concellos", { changeFrequency: "weekly", priority: 0.7 }),
    ...enAmbosIdiomas("/exposiciones", { changeFrequency: "daily", priority: 0.7 }),
    ...enAmbosIdiomas("/cerca", { changeFrequency: "weekly", priority: 0.6 }),
    ...enAmbosIdiomas("/inscripciones", { changeFrequency: "daily", priority: 0.7 }),
    ...enAmbosIdiomas("/apalpador", { changeFrequency: "daily", priority: 0.6 }),
    ...enAmbosIdiomas("/enviar", { changeFrequency: "monthly", priority: 0.5 }),
    ...enAmbosIdiomas("/organizadores", { changeFrequency: "monthly", priority: 0.5 }),
    ...enAmbosIdiomas("/privacidad", { changeFrequency: "yearly", priority: 0.2 }),
    { url: `${SITIO.url}/widget`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITIO.url}/anunciate`, changeFrequency: "weekly", priority: 0.4 },
    ...lista.flatMap((c) => [
      ...enAmbosIdiomas(`/concello/${c.slug}`, { changeFrequency: "daily", priority: 0.8 }),
      ...enAmbosIdiomas(`/concello/${c.slug}/finde`, { changeFrequency: "daily", priority: 0.7 }),
      ...enAmbosIdiomas(`/concello/${c.slug}/ninos`, { changeFrequency: "daily", priority: 0.7 }),
    ]),
    ...(await organizadores()).flatMap((o) => enAmbosIdiomas(`/organizador/${o.slug}`, { changeFrequency: "weekly", priority: 0.5 })),
    ...(await todosLosEventos()).flatMap((e) => enAmbosIdiomas(`/evento/${e.slug}`, { lastModified: e.fuente.recibido.slice(0, 10), priority: 0.6 })),
  ];
}
