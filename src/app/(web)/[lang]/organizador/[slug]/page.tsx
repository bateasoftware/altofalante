import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Explorador from "@/components/Explorador";
import { organizadores, slugConcello, todosLosEventos } from "@/lib/eventos";
import { SITIO } from "@/lib/sitio";
import { alternativas, esIdioma, IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";

export async function generateStaticParams() {
  const lista = await organizadores();
  return IDIOMAS.flatMap((lang) => lista.map((o) => ({ lang, slug: o.slug })));
}

async function buscar(slug: string) {
  return (await organizadores()).find((o) => o.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/[lang]/organizador/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!esIdioma(lang)) return {};
  const o = await buscar(slug);
  if (!o) return {};
  const t = TEXTOS[lang].organizador;
  return { title: t.titulo(o.nombre), description: t.descripcion(o.nombre, SITIO.nombre), alternates: alternativas(lang, `/organizador/${o.slug}`) };
}

export default async function PaginaOrganizador({ params }: PageProps<"/[lang]/organizador/[slug]">) {
  const { lang, slug } = await params;
  if (!esIdioma(lang)) notFound();
  const o = await buscar(slug);
  if (!o) notFound();
  const t = TEXTOS[lang].organizador;
  const enlace = `${SITIO.url}${ruta(lang, `/organizador/${o.slug}`)}`;
  const eventos = (await todosLosEventos()).filter((e) => e.organizadores.some((x) => slugConcello(x) === slug));
  const jsonLd = { "@context": "https://schema.org", "@type": "Organization", name: o.nombre, url: enlace };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="text-sm text-[var(--gris)]">{t.etiqueta}</p>
      <h1 className="mt-1 font-display text-3xl sm:text-4xl">{o.nombre}</h1>
      <p className="mt-2 mb-6 text-[var(--gris)]">
        {t.total(o.total)}{" "}
        <Link href={ruta(lang, "/enviar")} className="text-[var(--mar)] underline">
          {t.eresDe(o.nombre)}
        </Link>{" "}
        {t.yAparecen}
      </p>
      <Explorador eventos={eventos} />
      <section className="mt-10 rounded-2xl border border-[var(--linea)] bg-white p-5">
        <h2 className="font-display text-xl">{t.comparte}</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          {t.enlaceDirecto}<span className="break-all font-mono">{enlace}</span>{t.paraPonerla}
          <Link href="/widget" className="underline">
            {t.widget}
          </Link>
          .
        </p>
      </section>
    </>
  );
}
