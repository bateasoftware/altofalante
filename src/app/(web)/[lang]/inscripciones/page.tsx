import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import ListaInscripciones from "./ListaInscripciones";

export async function generateMetadata({ params }: PageProps<"/[lang]/inscripciones">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].inscripciones;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/inscripciones") };
}

export default async function Inscripciones({ params }: PageProps<"/[lang]/inscripciones">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].inscripciones;
  // Solo los que piden inscripción; qué está abierto depende de «hoy» y se decide en el navegador
  const eventos = (await todosLosEventos()).filter((e) => e.inscripcion && Object.values(e.inscripcion).some(Boolean));
  return (
    <>
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.h1}</h1>
      <p className="mt-2 mb-6 max-w-2xl text-[var(--gris)]">{t.intro}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-[var(--arena)]" />}>
        <ListaInscripciones eventos={eventos} />
      </Suspense>
    </>
  );
}
