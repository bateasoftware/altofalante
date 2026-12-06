import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import Explorador from "@/components/Explorador";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return esIdioma(lang) ? { alternates: alternativas(lang, "/") } : {};
}

export default async function Inicio({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang];
  const eventos = await todosLosEventos();
  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.lema}</h1>
        <p className="mt-2 max-w-2xl text-[var(--gris)]">{t.inicio.intro}</p>
        {/* Enlaces rastreables a las páginas de «este fin de semana» y «con niños» */}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={t.inicio.atajos}>
          <Link href={ruta(lang, "/cerca")} className="font-medium text-[var(--mar)] underline">
            🧭 {t.nav.cerca}
          </Link>
          <Link href={ruta(lang, "/finde")} className="font-medium text-[var(--mar)] underline">
            {t.planes.finde.titulo(t.planes.zona)}
          </Link>
          <Link href={ruta(lang, "/ninos")} className="font-medium text-[var(--mar)] underline">
            {t.planes.ninos.titulo(t.planes.zona)}
          </Link>
          <Link href={ruta(lang, "/inscripciones")} className="font-medium text-[var(--mar)] underline">
            {t.inscripciones.h1}
          </Link>
        </p>
      </div>
      <Explorador eventos={eventos} />
    </>
  );
}
