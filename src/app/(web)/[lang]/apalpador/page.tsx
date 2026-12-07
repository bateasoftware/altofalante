import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PARADAS, paradaDe } from "@/lib/apalpador";
import { todosLosEventos } from "@/lib/eventos";
import { ultimoFin } from "@/lib/fechas";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { slugConcello } from "@/lib/slug";
import MapaApalpador, { type PlanesParadas } from "./MapaApalpador";

export async function generateMetadata({ params }: PageProps<"/[lang]/apalpador">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].apalpador;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/apalpador") };
}

/** «Onde está o Apalpador?»: el viaje de la noche del 24 con los planes de Navidad de cada parada */
export default async function Apalpador({ params }: PageProps<"/[lang]/apalpador">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const navidad = (await todosLosEventos()).filter((e) => e.categorias.includes("navidad"));
  // Los que ya pasaron se quitan en el navegador («hoy» no se calcula en el render estático)
  const planes: PlanesParadas = Object.fromEntries(PARADAS.map((p) => [p.id, [] as PlanesParadas[string]]));
  for (const e of navidad) {
    const slug = slugConcello(e.concello);
    const parada = paradaDe(slug, e.lugares[0]);
    if (parada) planes[parada].push({ fin: ultimoFin(e), slug });
  }
  return <MapaApalpador planes={planes} />;
}
