import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaLarga, hoyGalicia } from "@/lib/fechas";
import { ruta, type Idioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { planesFinde, planesNinos, type GrupoDia } from "@/lib/planes";
import { SITIO } from "@/lib/sitio";
import { TarjetaEvento } from "./TarjetaEvento";

export type TipoPlanes = "finde" | "ninos";
export type ZonaPlanes = { nombre: string; slug: string } | null; // null: toda la zona (Val Miñor, Vigo y Pontevedra)

/**
 * «Qué hacer este fin de semana en X» y «Planes con niños en X». Los títulos y el texto van en el HTML estático;
 * la lista se calcula en el servidor en cada visita (depende de «hoy»), así el buscador la ve completa y siempre al día.
 */
export default function PaginaPlanes({ lang, tipo, concello }: { lang: Idioma; tipo: TipoPlanes; concello: ZonaPlanes }) {
  const t = TEXTOS[lang].planes;
  const zona = concello?.nombre ?? t.zona;
  const base = concello ? `/concello/${concello.slug}` : "";
  const otro: TipoPlanes = tipo === "finde" ? "ninos" : "finde";
  return (
    <>
      <Link href={ruta(lang, concello ? base : "/")} className="text-sm text-[var(--gris)] hover:underline">
        ← {concello ? concello.nombre : t.agendaCompleta}
      </Link>
      <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">{t[tipo].titulo(zona)}</h1>
      <p className="mt-2 mb-6 max-w-2xl text-[var(--gris)]">{t[tipo].intro(zona)}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-[var(--arena)]" aria-hidden />}>
        <Lista lang={lang} tipo={tipo} concello={concello} />
      </Suspense>
      <nav className="mt-10 border-t border-[var(--linea)] pt-5 text-sm" aria-label={t.otros}>
        <p className="mb-2 font-medium">{t.otros}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>
            <Link href={ruta(lang, `${base}/${otro}`)} className="text-[var(--mar)] underline">
              {t[otro].titulo(zona)}
            </Link>
          </li>
          <li>
            <Link href={ruta(lang, concello ? base : "/")} className="text-[var(--mar)] underline">
              {t.agendaCompleta}{concello ? ` · ${concello.nombre}` : ""}
            </Link>
          </li>
          <li>
            <Link href={ruta(lang, "/exposiciones")} className="text-[var(--mar)] underline">
              {t.exposiciones}
            </Link>
          </li>
          <li>
            {t.organizas}{" "}
            <Link href={ruta(lang, "/enviar")} className="text-[var(--mar)] underline">
              {t.cartel}
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}

async function Lista({ lang, tipo, concello }: { lang: Idioma; tipo: TipoPlanes; concello: ZonaPlanes }) {
  await connection(); // depende de «hoy»: se calcula en cada visita
  const hoy = hoyGalicia();
  const t = TEXTOS[lang].planes;
  const zona = concello?.nombre ?? t.zona;
  const eventos = (await todosLosEventos()).filter((e) => !concello || e.concello === concello.nombre);

  let dias: GrupoDia[];
  let siguientes: typeof eventos = [];
  let cabecera: string | null = null;
  if (tipo === "finde") {
    const r = planesFinde(eventos, hoy);
    dias = r.dias;
    siguientes = r.siguientes;
    cabecera = `${t.finde.del} ${fechaLarga(r.desde, lang)} ${t.finde.al} ${fechaLarga(r.hasta, lang)}`;
  } else {
    dias = planesNinos(eventos, hoy);
  }

  const lista = dias.flatMap((g) => g.eventos.map((x) => x.e));
  const jsonLd = lista.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: lista.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITIO.url}${ruta(lang, `/evento/${e.slug}`)}` })),
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      {cabecera && <p className="mb-4 text-sm font-medium text-[var(--gris)]">{cabecera}</p>}
      {dias.length ? (
        <div className="space-y-8">
          {dias.map((g) => (
            <section key={g.dia}>
              <h2 className="mb-3 font-display text-xl text-[var(--tinta)]">
                {g.dia === hoy ? `${TEXTOS[lang].explorador.hoy}` : ""}
                {capitalizar(fechaLarga(g.dia, lang))}
              </h2>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                {g.eventos.map(({ e, etiqueta, inscripcion }) => (
                  <TarjetaEvento key={e.slug} e={e} hoy={hoy} dia={g.dia} sinConcello={!!concello} etiqueta={inscripcion ? TEXTOS[lang].tarjeta.ultimoDiaInscripcion : etiqueta} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">{t[tipo].vacio(zona)}</p>
      )}
      {siguientes.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl">{t.finde.siguientes}</h2>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {siguientes.map((e) => (
              <TarjetaEvento key={e.slug} e={e} hoy={hoy} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
