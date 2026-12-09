import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { SITIO } from "@/lib/sitio";
import Link from "next/link";
import Atajos from "@/components/Atajos";
import Explorador from "@/components/Explorador";
import ExploradorAlDia from "@/components/ExploradorAlDia";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return esIdioma(lang) ? { alternates: alternativas(lang, "/") } : {};
}

export default async function Inicio({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang];
  const a = t.inicio.accesos;
  const zona = t.planes.zona;
  const eventos = await todosLosEventos();
  // Nombre del sitio y logo para Google (el nombre que sale encima del resultado y el icono)
  const datos = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITIO.url}/#web`, name: SITIO.nombre, alternateName: "altofalante.es", url: SITIO.url, inLanguage: ["es", "gl"], description: SITIO.descripcion },
      {
        "@type": "Organization",
        "@id": `${SITIO.url}/#org`,
        name: SITIO.nombre,
        url: SITIO.url,
        logo: `${SITIO.url}/icon-512.png`,
        sameAs: [`https://www.instagram.com/${SITIO.instagram}/`],
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />
      <div className="mb-6">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.inicio.titulo}</h1>
        <p className="mt-2 max-w-2xl text-[var(--gris)]">
          {t.inicio.intro}{" "}
          <Link href={ruta(lang, "/enviar")} className="font-medium text-[var(--mar)] underline underline-offset-2">
            {t.inicio.introEnviar} →
          </Link>
        </p>
      </div>
      {/* Navidad: solo del 1 de diciembre al 6 de enero (lo enciende data-temporada en <html>) */}
      <Link href={ruta(lang, "/apalpador")} className="aviso-nadal mb-4 items-center gap-3 rounded-2xl p-3 sm:p-4">
        <span aria-hidden className="castana grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl">🌰</span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight">{t.inicio.nadal.titulo}</span>
          <span className="mt-0.5 block text-sm opacity-85">{t.inicio.nadal.sub}</span>
        </span>
        <span aria-hidden className="shrink-0 text-xl">→</span>
      </Link>
      <div className="mb-8">
        <Atajos
          etiqueta={t.inicio.atajos}
          items={[
            { href: ruta(lang, "/cerca"), icono: "🧭", titulo: a.cerca.titulo, sub: a.cerca.sub },
            { href: ruta(lang, "/finde"), icono: "🎉", titulo: a.finde.titulo, sub: a.finde.sub(zona) },
            { href: ruta(lang, "/ninos"), icono: "🧒", titulo: a.ninos.titulo, sub: a.ninos.sub(zona) },
            { href: ruta(lang, "/inscripciones"), icono: "✍️", titulo: a.inscripciones.titulo, sub: a.inscripciones.sub },
          ]}
        />
      </div>
      <Suspense fallback={<Explorador eventos={eventos} />}>
        <ExploradorAlDia eventos={eventos} />
      </Suspense>
    </>
  );
}
