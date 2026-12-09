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
import { FraseConcello, PreguntasConcello } from "@/components/ResumenConcello";
import { concellosCercanos } from "@/lib/zona";
import { slugConcello } from "@/lib/slug";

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
  // Solo los que tienen página (algún evento publicado), para no enlazar a un 404
  const conPagina = new Set((await concellos()).map((x) => x.slug));
  const cercanos = concellosCercanos(c.nombre, 12).filter((x) => conPagina.has(slugConcello(x.nombre))).slice(0, 6);
  return (
    <>
      <Link href={ruta(lang, "/concellos")} className="text-sm text-[var(--gris)] hover:underline">{t.volver}</Link>
      <h1 className="mt-2 mb-2 font-display text-3xl sm:text-4xl">{t.h1(c.nombre)}</h1>
      <Suspense fallback={<div className="mb-5 h-6" aria-hidden />}>
        <FraseConcello lang={lang} concello={c} eventos={eventos} />
      </Suspense>
      {!c.zona && (
        <aside className="mb-6 rounded-2xl border border-[var(--linea)] bg-[var(--arena)] p-4 sm:p-5">
          <p className="font-display text-lg">{t.fuera.titulo(c.nombre)}</p>
          <p className="mt-1 text-sm leading-relaxed">{t.fuera.texto}</p>
          <Link href={ruta(lang, "/enviar")} className="mt-3 inline-block rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-[var(--fondo)] hover:opacity-90">
            📨 {t.fuera.boton}
          </Link>
        </aside>
      )}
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
      <Suspense fallback={null}>
        <PreguntasConcello lang={lang} concello={c} eventos={eventos} />
      </Suspense>
      {cercanos.length > 0 && (
        <nav className="mt-8 text-sm" aria-label={t.cercanos}>
          <p className="mb-2 font-medium">{t.cercanos}</p>
          <ul className="flex flex-wrap gap-2">
            {cercanos.map((x) => (
              <li key={x.nombre}>
                <Link href={ruta(lang, `/concello/${slugConcello(x.nombre)}`)} className="inline-block rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 hover:border-[var(--tinta)]">
                  {x.nombre} <span className="text-xs text-[var(--gris)]">{x.km} km</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
