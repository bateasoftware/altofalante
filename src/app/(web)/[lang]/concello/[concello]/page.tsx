import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { concellos, todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma, IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import Explorador from "@/components/Explorador";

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
  return { title: t.titulo(c.nombre), description: t.descripcion(c.nombre), alternates: alternativas(lang, `/concello/${c.slug}`) };
}

export default async function PaginaConcello({ params }: PageProps<"/[lang]/concello/[concello]">) {
  const { lang, concello } = await params;
  if (!esIdioma(lang)) notFound();
  const c = (await concellos()).find((x) => x.slug === concello);
  if (!c) notFound();
  const t = TEXTOS[lang].concello;
  const eventos = (await todosLosEventos()).filter((e) => e.concello === c.nombre);
  return (
    <>
      <Link href={ruta(lang, "/concellos")} className="text-sm text-[var(--gris)] hover:underline">{t.volver}</Link>
      <h1 className="mt-2 mb-3 font-display text-3xl sm:text-4xl">{t.h1(c.nombre)}</h1>
      {/* Enlaces rastreables a las páginas de «este fin de semana» y «con niños» de este concello */}
      <p className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href={ruta(lang, `/concello/${c.slug}/finde`)} className="font-medium text-[var(--mar)] underline">
          {t.atajoFinde(c.nombre)}
        </Link>
        <Link href={ruta(lang, `/concello/${c.slug}/ninos`)} className="font-medium text-[var(--mar)] underline">
          {t.atajoNinos(c.nombre)}
        </Link>
      </p>
      <Explorador eventos={eventos} concelloFijo={c.nombre} />
    </>
  );
}
