import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { esLargaDuracion } from "@/lib/larga-duracion";
import ListaExposiciones from "./ListaExposiciones";

export async function generateMetadata({ params }: PageProps<"/[lang]/exposiciones">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].exposiciones;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/exposiciones") };
}

export default async function Exposiciones({ params }: PageProps<"/[lang]/exposiciones">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].exposiciones;
  const eventos = (await todosLosEventos()).filter(esLargaDuracion);
  return (
    <>
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.h1}</h1>
      <p className="mt-2 mb-6 max-w-2xl text-[var(--gris)]">{t.intro}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-[var(--arena)]" />}>
        <ListaExposiciones eventos={eventos} />
      </Suspense>
    </>
  );
}
