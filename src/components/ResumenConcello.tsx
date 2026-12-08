import Link from "next/link";
import { connection } from "next/server";
import { capitalizar, fechaLarga, hoyGalicia, primerInicio } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { ruta, type Idioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { resumenSemana } from "@/lib/planes";
import type { Evento } from "@/lib/tipos";

// Lo que la página de un concello cuenta al buscador con las cifras del día: una frase arriba («Martes 8 de diciembre:
// 12 planes esta semana en Nigrán…») y las preguntas frecuentes abajo, con sus datos estructurados (FAQPage).
// Depende de «hoy»: va dentro de un <Suspense> y se calcula en el servidor en cada visita, como ExploradorAlDia.

type Props = { lang: Idioma; concello: { nombre: string; slug: string }; eventos: Evento[] };

/** La frase de arriba */
export async function FraseConcello({ lang, concello, eventos }: Props) {
  await connection();
  const hoy = hoyGalicia();
  const r = resumenSemana(eventos, hoy);
  const t = TEXTOS[lang].concello;
  return (
    <p className="mb-5 max-w-2xl text-[var(--gris)]">
      {t.resumen(concello.nombre, capitalizar(fechaLarga(hoy, lang)), { ...r, hoy: r.hoy.length })}
    </p>
  );
}

/** Las preguntas frecuentes, con su FAQPage */
export async function PreguntasConcello({ lang, concello, eventos }: Props) {
  await connection();
  const hoy = hoyGalicia();
  const r = resumenSemana(eventos, hoy);
  const f = TEXTOS[lang].concello.faq;
  const c = concello.nombre;
  const base = `/concello/${concello.slug}`;
  const hoyR =
    f.hoyR(
      c,
      r.hoy.slice(0, 3).map((e) => tituloEn(e, lang)),
      r.hoy.length,
    ) + (r.proximo ? f.proximo(tituloEn(r.proximo, lang), fechaLarga(primerInicio(r.proximo), lang)) : "");
  const preguntas: { p: string; r: string; href?: string }[] = [
    { p: f.hoyP(c), r: hoyR, href: r.proximo ? `/evento/${r.proximo.slug}` : undefined },
    { p: f.findeP(c), r: f.findeR(c, r.finde), href: `${base}/finde` },
    { p: f.ninosP(c), r: f.ninosR(c, r.ninos), href: `${base}/ninos` },
    { p: f.gratisP(c), r: f.gratisR(c, r.gratis) },
    { p: f.enviarP(c), r: f.enviarR, href: "/enviar" },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: preguntas.map((x) => ({ "@type": "Question", name: x.p, acceptedAnswer: { "@type": "Answer", text: x.r } })),
  };
  return (
    <section className="mt-10 border-t border-[var(--linea)] pt-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h2 className="mb-3 font-display text-xl">{f.titulo(c)}</h2>
      <div className="space-y-2">
        {preguntas.map((x) => (
          <details key={x.p} className="rounded-2xl border border-[var(--linea)] bg-white px-4 py-3">
            <summary className="cursor-pointer font-medium">{x.p}</summary>
            <p className="mt-2 text-sm text-[var(--gris)]">
              {x.r}{" "}
              {x.href && (
                <Link href={ruta(lang, x.href)} className="whitespace-nowrap text-[var(--mar)] underline">
                  {f.ver}
                </Link>
              )}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
