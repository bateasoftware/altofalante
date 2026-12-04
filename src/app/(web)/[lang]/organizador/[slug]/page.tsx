import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { organizadores, slugConcello, todosLosEventos } from "@/lib/eventos";
import { enlacesOrganizador, fichaOrganizador, slugsConFicha } from "@/lib/organizadores";
import { SITIO } from "@/lib/sitio";
import { alternativas, esIdioma, IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import EventosOrganizador from "./EventosOrganizador";
import { EnlaceOrganizador, VistaOrganizador } from "./Medir";

// Página pública de un organizador: sus eventos (próximos y pasados), su web o redes y cómo mandarnos carteles.
// Sin estadísticas: esas van en el informe privado (/informe/<slug>/<token>).

export async function generateStaticParams() {
  const slugs = new Set([...(await organizadores()).map((o) => o.slug), ...slugsConFicha()]);
  return IDIOMAS.flatMap((lang) => [...slugs].map((slug) => ({ lang, slug })));
}

/** El organizador: de los eventos publicados y/o de su ficha (data/organizadores.json). Sin ninguno de los dos, null. */
async function buscar(slug: string) {
  const o = (await organizadores()).find((x) => x.slug === slug);
  const ficha = fichaOrganizador(slug);
  if (!o && !ficha) return null;
  return { slug, nombre: ficha?.nombre ?? o?.nombre ?? slug, total: o?.total ?? 0, ficha };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/organizador/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].organizador;
  const o = await buscar(slug);
  // Una dirección que no conocemos no da 404 (puede venir de un enlace nuestro antes de publicar nada), pero no se indexa
  if (!o) return { title: t.vacioDesconocido, robots: { index: false, follow: true } };
  const descripcion = t.ogDescripcion(o.nombre, o.total);
  return {
    title: t.titulo(o.nombre),
    description: descripcion,
    alternates: alternativas(lang, `/organizador/${o.slug}`),
    openGraph: { title: `${o.nombre} · ${SITIO.nombre}`, description: descripcion, url: `${SITIO.url}${ruta(lang, `/organizador/${o.slug}`)}` },
  };
}

export default async function PaginaOrganizador({ params }: PageProps<"/[lang]/organizador/[slug]">) {
  const { lang, slug } = await params;
  if (!esIdioma(lang) || !/^[a-z0-9-]{1,90}$/.test(slug)) notFound();
  const t = TEXTOS[lang].organizador;
  const o = await buscar(slug);
  const cta = (
    <section className="mt-10 rounded-2xl border border-[var(--marca)]/30 bg-white p-5">
      <h2 className="font-display text-xl">{t.cta}</h2>
      <p className="mt-1 text-[var(--gris)]">{t.ctaTexto}</p>
      <Link href={ruta(lang, "/organizadores")} className="mt-3 inline-block rounded-full bg-[var(--tinta)] px-5 py-2.5 font-medium text-white hover:opacity-90">
        {t.cta} →
      </Link>
    </section>
  );
  if (!o)
    return (
      <>
        <p className="text-sm text-[var(--gris)]">{t.etiqueta}</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">{t.vacioDesconocido}</h1>
        {cta}
      </>
    );

  const enlace = `${SITIO.url}${ruta(lang, `/organizador/${o.slug}`)}`;
  const eventos = (await todosLosEventos()).filter((e) => e.organizadores.some((x) => slugConcello(x) === slug));
  const enlaces = enlacesOrganizador(o.ficha);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: o.nombre,
    url: enlace,
    ...(o.ficha?.logo && { logo: o.ficha.logo.startsWith("/") ? `${SITIO.url}${o.ficha.logo}` : o.ficha.logo }),
    ...(enlaces.length && { sameAs: enlaces.map((x) => x.url) }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <VistaOrganizador slug={o.slug} />
      <div className="flex items-center gap-4">
        {o.ficha?.logo && (
          // Logos de cualquier tamaño y origen: <img> simple, sin optimizar
          // eslint-disable-next-line @next/next/no-img-element
          <img src={o.ficha.logo} alt="" width={72} height={72} className="h-18 w-18 shrink-0 rounded-2xl border border-[var(--linea)] bg-white object-contain p-1" />
        )}
        <div className="min-w-0">
          <p className="text-sm text-[var(--gris)]">{t.etiqueta}</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl">{o.nombre}</h1>
        </div>
      </div>
      <p className="mt-2 text-[var(--gris)]">{o.total ? t.total(o.total) : t.vacio}</p>
      {enlaces.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {enlaces.map((x) => (
            <EnlaceOrganizador key={x.tipo} slug={o.slug} href={x.url}>
              {t.enlaces[x.tipo]}
            </EnlaceOrganizador>
          ))}
        </div>
      )}
      {eventos.length > 0 && (
        <div className="mt-8">
          <EventosOrganizador eventos={eventos} />
        </div>
      )}
      {cta}
      <section className="mt-6 rounded-2xl border border-[var(--linea)] bg-white p-5">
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
