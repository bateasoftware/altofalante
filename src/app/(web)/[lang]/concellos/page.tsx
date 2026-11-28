import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { concellos } from "@/lib/eventos";
import { alternativas, esIdioma, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";

export async function generateMetadata({ params }: PageProps<"/[lang]/concellos">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].concellos;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/concellos") };
}

export default async function Concellos({ params }: PageProps<"/[lang]/concellos">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].concellos;
  return (
    <>
      <h1 className="mb-6 font-display text-3xl">{t.h1}</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {(await concellos()).map((c) => (
          <Link key={c.slug} href={ruta(lang, `/concello/${c.slug}`)} className="flex items-center justify-between rounded-2xl border border-[var(--linea)] bg-white p-5 hover:shadow-md">
            <span className="font-display text-xl">{c.nombre}</span>
            <span className="text-sm text-[var(--gris)]">{t.total(c.total)}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
