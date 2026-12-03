import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PARADAS } from "@/lib/apalpador";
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
  const planes: PlanesParadas = Object.fromEntries(
    PARADAS.map((p) => {
      const zona: readonly string[] = p.concellos;
      return [
        p.id,
        navidad.filter((e) => zona.includes(slugConcello(e.concello))).map((e) => ({ fin: ultimoFin(e), slug: slugConcello(e.concello) })),
      ];
    }),
  );
  return <MapaApalpador planes={planes} />;
}
