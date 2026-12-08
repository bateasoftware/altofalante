import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import ListaGuardados from "./ListaGuardados";

// «Mis planes»: lo guardado en este navegador (src/lib/guardados.ts). Es de cada persona: fuera del buscador y del sitemap.
export async function generateMetadata({ params }: PageProps<"/[lang]/guardados">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].guardados;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/guardados"), robots: { index: false } };
}

export default async function Guardados({ params }: PageProps<"/[lang]/guardados">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].guardados;
  return (
    <>
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.titulo}</h1>
      <p className="mt-2 mb-6 max-w-2xl text-sm text-[var(--gris)]">{t.intro}</p>
      <ListaGuardados />
    </>
  );
}
