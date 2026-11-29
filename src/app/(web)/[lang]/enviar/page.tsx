import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { SITIO } from "@/lib/sitio";
import FormularioEnvio from "./FormularioEnvio";

export async function generateMetadata({ params }: PageProps<"/[lang]/enviar">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].enviar;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/enviar") };
}

export default async function Enviar({ params }: PageProps<"/[lang]/enviar">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].enviar;
  const asunto = encodeURIComponent(t.emailAsunto);
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMERO?.replace(/\D/g, "");
  const cuerpo = encodeURIComponent(t.emailCuerpo);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl">{t.h1}</h1>
      <p className="mt-3 text-lg text-[var(--gris)]">{t.intro}</p>
      {/* Al principio interesa que llegue todo: basta con el cartel */}
      <p className="mt-4 flex gap-3 rounded-2xl border border-[var(--marca)]/30 bg-white p-4 text-[15px] font-medium">
        <span className="text-2xl leading-none" aria-hidden>
          📸
        </span>
        <span>{t.soloCartel}</span>
      </p>
      <ol className="mt-8 space-y-4">
        {t.pasos.map(([titulo, d], i) => (
          <li key={titulo} className="flex gap-4 rounded-2xl border border-[var(--linea)] bg-white p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--tinta)] font-semibold text-white">{i + 1}</span>
            <div>
              <p className="font-medium">{titulo}</p>
              <p className="text-sm text-[var(--gris)]">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2 className="mt-10 font-display text-2xl">{t.aqui}</h2>
      <div className="mt-3">
        <FormularioEnvio turnstile={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined} />
      </div>
      <h2 className="mt-10 font-display text-2xl">{t.otraVia}</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        {whatsapp ? (
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t.whatsappTexto)}`}
            className="rounded-full bg-[#1f8f4e] px-5 py-2.5 font-medium text-white hover:opacity-90"
          >
            {t.whatsapp}+{whatsapp}
          </a>
        ) : (
          <span className="rounded-full border border-dashed border-[var(--linea)] px-5 py-2.5 text-[var(--gris)]">{t.whatsappPronto}</span>
        )}
        <a href={`mailto:${SITIO.emailEnvio}?subject=${asunto}&body=${cuerpo}`} className="rounded-full border border-[var(--linea)] bg-white px-5 py-2.5 font-medium hover:border-[var(--tinta)]">
          {t.email}
        </a>
        <a
          href={`https://ig.me/m/${SITIO.instagram}`}
          target="_blank"
          rel="noopener"
          className="rounded-full border border-[var(--linea)] bg-white px-5 py-2.5 font-medium hover:border-[var(--tinta)]"
        >
          📸 Instagram
        </a>
      </div>
      <p className="mt-6 text-sm text-[var(--gris)]">
        {t.tienesWeb}<Link href="/widget" className="underline">{t.widgetGratis}</Link>.
      </p>
    </div>
  );
}
