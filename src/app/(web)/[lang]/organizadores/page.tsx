import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { organizadores } from "@/lib/eventos";
import { alternativas, esIdioma, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { SITIO } from "@/lib/sitio";

// «Envía o teu evento»: la página a la que enlazan los correos a asociaciones. Breve: qué es, que es gratis,
// cómo mandar el cartel, qué hace falta y un ejemplo real (la página pública de un organizador con eventos).

/** El ejemplo que se enseña; si un día no tiene eventos, el organizador con más */
const EJEMPLO = "concello-de-gondomar";

export async function generateMetadata({ params }: PageProps<"/[lang]/organizadores">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].organizadores;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/organizadores"), openGraph: { title: `${t.titulo} · ${SITIO.nombre}`, description: t.descripcion } };
}

export default async function Organizadores({ params }: PageProps<"/[lang]/organizadores">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].organizadores;
  const te = TEXTOS[lang].enviar;
  const lista = await organizadores();
  const ejemplo = lista.find((o) => o.slug === EJEMPLO) ?? [...lista].sort((a, b) => b.total - a.total)[0];
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMERO?.replace(/\D/g, "");
  const boton = "rounded-full border border-[var(--linea)] bg-white px-5 py-2.5 font-medium hover:border-[var(--tinta)]";
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl">{t.h1}</h1>
      <p className="mt-3 text-lg text-[var(--gris)]">{t.intro}</p>
      <p className="mt-3 text-lg font-medium">{t.gratis}</p>

      <h2 className="mt-8 font-display text-2xl">{t.como}</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <a href={`mailto:${SITIO.emailEnvio}?subject=${encodeURIComponent(te.emailAsunto)}&body=${encodeURIComponent(te.emailCuerpo)}`} className={boton}>
          {t.email}: {SITIO.emailEnvio}
        </a>
        <a href={`https://ig.me/m/${SITIO.instagram}`} target="_blank" rel="noopener" className={boton}>
          📸 Instagram: @{SITIO.instagram}
        </a>
        <Link href={ruta(lang, "/enviar")} className={boton}>
          {t.formulario}
        </Link>
        {whatsapp ? (
          <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(te.whatsappTexto)}`} className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-medium text-white hover:opacity-90">
            {te.whatsapp}+{whatsapp}
          </a>
        ) : (
          <span className="rounded-full border border-dashed border-[var(--linea)] px-5 py-2.5 text-[var(--gris)]">{te.whatsappPronto}</span>
        )}
      </div>

      <h2 className="mt-8 font-display text-2xl">{t.necesitamos}</h2>
      <ul className="mt-3 list-inside list-disc space-y-1 text-[17px]">
        {t.lista.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2 className="mt-8 font-display text-2xl">{t.despues}</h2>
      <p className="mt-2 text-[17px]">{t.despuesTexto}</p>

      {ejemplo && (
        <>
          <h2 className="mt-8 font-display text-2xl">{t.ejemplo}</h2>
          <p className="mt-2 text-[17px]">
            {t.ejemploTexto(ejemplo.nombre)}{" "}
            <Link href={ruta(lang, `/organizador/${ejemplo.slug}`)} className="text-[var(--mar)] underline">
              {SITIO.url.replace(/^https?:\/\//, "")}
              {ruta(lang, `/organizador/${ejemplo.slug}`)}
            </Link>
          </p>
        </>
      )}

      <Link href={ruta(lang, "/enviar")} className="mt-10 inline-block rounded-full bg-[var(--tinta)] px-6 py-3 font-medium text-white hover:opacity-90">
        {t.enviar} →
      </Link>
    </div>
  );
}
