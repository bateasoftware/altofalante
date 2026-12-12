import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { alternativas, esIdioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { SITIO } from "@/lib/sitio";

// Privacidad y condiciones de uso (también es la URL que piden TikTok y Google para conectar las cuentas de redes)

export async function generateMetadata({ params }: PageProps<"/[lang]/privacidad">): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  const t = TEXTOS[lang].privacidad;
  return { title: t.titulo, description: t.descripcion, alternates: alternativas(lang, "/privacidad") };
}

export default async function Privacidad({ params }: PageProps<"/[lang]/privacidad">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = TEXTOS[lang].privacidad;
  const conEmail = (p: string) =>
    p.split("{email}").flatMap((trozo, i) =>
      i === 0
        ? [trozo]
        : [
            <a key={i} href={`mailto:${SITIO.emailEnvio}`} className="underline">
              {SITIO.emailEnvio}
            </a>,
            trozo,
          ],
    );
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl sm:text-4xl">{t.titulo}</h1>
      {t.secciones.map((s) => (
        <section key={s.titulo}>
          <h2 className="mt-8 font-display text-xl">{s.titulo}</h2>
          {s.parrafos.map((p) => (
            <p key={p} className="mt-2 text-[var(--gris)]">
              {conEmail(p)}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
