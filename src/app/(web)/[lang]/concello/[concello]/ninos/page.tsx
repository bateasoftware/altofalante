import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PaginaPlanes from "@/components/PaginaPlanes";
import { concellos } from "@/lib/eventos";
import { alternativas, esIdioma, IDIOMAS } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";

export async function generateStaticParams() {
  const lista = await concellos();
  return IDIOMAS.flatMap((lang) => lista.map((c) => ({ lang, concello: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/concello/[concello]/ninos">): Promise<Metadata> {
  const { lang, concello } = await params;
  if (!esIdioma(lang)) return {};
  const c = (await concellos()).find((x) => x.slug === concello);
  if (!c) return {};
  const t = TEXTOS[lang].planes.ninos;
  return { title: t.titulo(c.nombre), description: t.descripcion(c.nombre), alternates: alternativas(lang, `/concello/${c.slug}/ninos`), ...(c.zona ? {} : { robots: { index: false } }) };
}

export default async function Pagina({ params }: PageProps<"/[lang]/concello/[concello]/ninos">) {
  const { lang, concello } = await params;
  if (!esIdioma(lang)) notFound();
  const c = (await concellos()).find((x) => x.slug === concello);
  if (!c) notFound();
  return <PaginaPlanes lang={lang} tipo="ninos" concello={{ nombre: c.nombre, slug: c.slug }} />;
}
