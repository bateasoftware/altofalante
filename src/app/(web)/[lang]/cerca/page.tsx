import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import lugares from "../../../../../data/lugares.json";
import { todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { slugConcello } from "@/lib/slug";
import Cerca from "./Cerca";

export async function generateMetadata({ params }: PageProps<"/[lang]/cerca">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].cerca;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/cerca") };
}

/** «Cerca de ti»: la lista se calcula en el navegador (la ubicación y la hora solo existen ahí) */
export default async function PaginaCerca({ params }: PageProps<"/[lang]/cerca">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].cerca;
  const eventos = await todosLosEventos();
  // Centro de cada concello, para quien no quiere (o no puede) dar su ubicación
  const concellos = Object.entries(lugares.concellos).map(([nombre, c]) => ({ nombre, slug: slugConcello(nombre), lat: c.lat, lng: c.lng }));
  return (
    <>
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.h1}</h1>
      <p className="mt-2 mb-6 max-w-2xl text-[var(--gris)]">{t.intro}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-[var(--arena)]" />}>
        <Cerca eventos={eventos} concellos={concellos} />
      </Suspense>
    </>
  );
}
