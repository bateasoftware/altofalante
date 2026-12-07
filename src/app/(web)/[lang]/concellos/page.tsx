import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { concellos } from "@/lib/eventos";
import { alternativas, esIdioma, ruta, type Idioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { porComarca } from "@/lib/zona";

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
  const lista = await concellos();
  return (
    <>
      <h1 className="mb-6 font-display text-3xl">{t.h1}</h1>
      {/* Por comarcas, solo los concellos que tienen planes */}
      {porComarca(
        lista.filter((c) => c.zona),
        (c) => c.nombre,
      ).map((g) => (
        <section key={g.comarca} className="mb-8">
          <h2 className="mb-3 font-display text-xl text-[var(--gris)]">{t.comarca(g.comarca)}</h2>
          <Lista lista={g.items} lang={lang} />
        </section>
      ))}
      {lista.some((c) => !c.zona) && (
        <>
          <h2 className="mt-10 font-display text-2xl">{t.otros}</h2>
          <p className="mt-1 mb-4 text-sm text-[var(--gris)]">{t.otrosSub}</p>
          <Lista lista={lista.filter((c) => !c.zona)} lang={lang} />
        </>
      )}
    </>
  );
}

function Lista({ lista, lang }: { lista: Awaited<ReturnType<typeof concellos>>; lang: Idioma }) {
  const t = TEXTOS[lang].concellos;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {lista.map((c) => (
        <Link key={c.slug} href={ruta(lang, `/concello/${c.slug}`)} className="flex items-center justify-between rounded-2xl border border-[var(--linea)] bg-white p-5 hover:shadow-md">
          <span className="font-display text-xl">{c.nombre}</span>
          <span className="text-sm text-[var(--gris)]">{t.total(c.total)}</span>
        </Link>
      ))}
    </div>
  );
}
