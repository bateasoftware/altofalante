import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { concellos, todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma, IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { Suspense } from "react";
import lugares from "../../../../../../data/lugares.json";
import Atajos from "@/components/Atajos";
import Explorador from "@/components/Explorador";
import ExploradorAlDia from "@/components/ExploradorAlDia";

export async function generateStaticParams() {
  const lista = await concellos();
  return IDIOMAS.flatMap((lang) => lista.map((c) => ({ lang, concello: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/concello/[concello]">): Promise<Metadata> {
  const { lang, concello } = await params;
  if (!esIdioma(lang)) return {};
  const c = (await concellos()).find((x) => x.slug === concello);
  if (!c) return {};
  const t = TEXTOS[lang].concello;
  return { title: t.titulo(c.nombre), description: t.descripcion(c.nombre), alternates: alternativas(lang, `/concello/${c.slug}`), ...(c.zona ? {} : { robots: { index: false } }) };
}

export default async function PaginaConcello({ params }: PageProps<"/[lang]/concello/[concello]">) {
  const { lang, concello } = await params;
  if (!esIdioma(lang)) notFound();
  const c = (await concellos()).find((x) => x.slug === concello);
  if (!c) notFound();
  const t = TEXTOS[lang].concello;
  const acc = TEXTOS[lang].inicio.accesos;
  const eventos = (await todosLosEventos()).filter((e) => e.concello === c.nombre);
  return (
    <>
      <Link href={ruta(lang, "/concellos")} className="text-sm text-[var(--gris)] hover:underline">{t.volver}</Link>
      <h1 className="mt-2 mb-5 font-display text-3xl sm:text-4xl">{t.h1(c.nombre)}</h1>
      <div className="mb-8">
        <Atajos
          etiqueta={TEXTOS[lang].inicio.atajos}
          items={[
            { href: ruta(lang, `/concello/${c.slug}/finde`), icono: "🎉", titulo: acc.finde.titulo, sub: acc.finde.sub(c.nombre) },
            { href: ruta(lang, `/concello/${c.slug}/ninos`), icono: "🧒", titulo: acc.ninos.titulo, sub: acc.ninos.sub(c.nombre) },
            ...(lugares.concellos[c.nombre as keyof typeof lugares.concellos]
              ? [{ href: ruta(lang, `/cerca?desde=${c.slug}`), icono: "🧭", titulo: acc.cerca.titulo, sub: acc.cerca.sub }]
              : []),
          ]}
        />
      </div>
      <Suspense fallback={<Explorador eventos={eventos} concelloFijo={c.nombre} />}>
        <ExploradorAlDia eventos={eventos} concelloFijo={c.nombre} />
      </Suspense>
    </>
  );
}
