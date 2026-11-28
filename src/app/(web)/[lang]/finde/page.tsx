import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PaginaPlanes from "@/components/PaginaPlanes";
import { alternativas, esIdioma, IDIOMAS } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";

export function generateStaticParams() {
  return IDIOMAS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/finde">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].planes;
  return { title: t.finde.titulo(t.zona), description: t.finde.descripcion(t.zona), alternates: alternativas(lang, "/finde") };
}

export default async function Pagina({ params }: PageProps<"/[lang]/finde">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return <PaginaPlanes lang={lang} tipo="finde" concello={null} />;
}
