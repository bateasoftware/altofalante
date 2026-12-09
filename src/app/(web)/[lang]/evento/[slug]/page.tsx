import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eventoPorSlug, slugConcello, todosLosEventos } from "@/lib/eventos";
import { alternativas, esIdioma, IDIOMAS, ruta } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { tituloAlterno, tituloEn } from "@/lib/i18n/contenido";
import { capitalizar, fechaSchema, fechaLarga, hora, primerInicio, ultimoFin, dia } from "@/lib/fechas";
import { SITIO } from "@/lib/sitio";
import CartelGenerico from "@/components/CartelGenerico";
import { EtiquetaCategoria } from "@/components/TarjetaEvento";
import MapaEvento from "./MapaEvento";
import AvisoPasado from "./AvisoPasado";
import EditarAdmin from "./EditarAdmin";
import AvisoRealce from "./AvisoRealce";
import { Autopromo } from "@/components/Autopromo";
import BotonGuardar from "@/components/Guardar";
import { BotonCompartir, BotonImagenHistoria, EnlaceMedido, VistaEvento } from "./Medicion";
import type { Evento } from "@/lib/tipos";

export async function generateStaticParams() {
  const eventos = await todosLosEventos();
  return IDIOMAS.flatMap((lang) => eventos.map((e) => ({ lang, slug: e.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/evento/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!esIdioma(lang)) return {};
  const e = await eventoPorSlug(slug);
  if (!e) return {};
  const cuando = fechaLarga(primerInicio(e), lang);
  return {
    title: `${tituloEn(e, lang)} – ${cuando}, ${e.concello}`,
    description: `${e.resumen} ${e.lugares[0]?.nombre}, ${e.concello}.`,
    alternates: alternativas(lang, `/evento/${e.slug}`),
    // Sin cartel, una imagen propia con título, fecha y lugar (src/app/imagen/evento/[slug])
    openGraph: { title: tituloEn(e, lang), description: e.resumen, images: [imagenEvento(e)] },
  };
}

/** El cartel o, si no hay, la imagen generada con sus datos. Siempre absoluta (los carteles de Vercel Blob ya lo son). */
const imagenEvento = (e: Evento) => new URL(e.cartel ?? `/imagen/evento/${e.slug}`, SITIO.url).href;

/**
 * Oferta para schema.org. El precio solo si el cartel lo dice ("gratis" o una cifra en euros); si no, y hay inscripción,
 * la oferta sin precio (dónde y hasta cuándo apuntarse). Google avisa si falta, pero es peor inventarlo.
 */
function oferta(e: Evento, url: string) {
  const destino = e.inscripcion?.url ?? url;
  // Sin precio en el cartel pero con inscripción: se declara la oferta (dónde apuntarse y desde cuándo), sin inventar el precio
  const conInscripcion = e.inscripcion?.url
    ? {
        offers: {
          "@type": "Offer",
          url: e.inscripcion.url,
          availability: "https://schema.org/InStock",
          ...(e.inscripcion.desde ? { validFrom: e.inscripcion.desde } : {}),
          ...(e.inscripcion.hasta ? { validThrough: e.inscripcion.hasta } : {}),
        },
      }
    : {};
  if (!e.precio) return conInscripcion;
  if (/gratu|gratis|libre|de balde|sin coste/i.test(e.precio))
    return {
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "EUR", availability: "https://schema.org/InStock", url: destino },
    };
  const cifra = e.precio.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i);
  if (cifra)
    return {
      offers: { "@type": "Offer", price: Number(cifra[1].replace(",", ".")), priceCurrency: "EUR", availability: "https://schema.org/InStock", url: destino },
    };
  return conInscripcion;
}

export default async function PaginaEvento({ params }: PageProps<"/[lang]/evento/[slug]">) {
  const { lang, slug } = await params;
  if (!esIdioma(lang)) notFound();
  const e = await eventoPorSlug(slug);
  if (!e) notFound();
  const t = TEXTOS[lang].evento;

  const url = `${SITIO.url}${ruta(lang, `/evento/${e.slug}`)}`;
  const l0 = e.lugares[0];
  const ultima = e.sesiones[e.sesiones.length - 1];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: tituloEn(e, lang),
    ...(tituloAlterno(e, lang) ? { alternateName: tituloAlterno(e, lang) } : {}),
    description: e.resumen,
    startDate: fechaSchema(e.sesiones[0].inicio),
    endDate: fechaSchema(ultima.fin ?? ultima.inicio),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: [imagenEvento(e)],
    location: e.lugares.map((l) => ({
      "@type": "Place",
      name: l.nombre,
      address: {
        "@type": "PostalAddress",
        streetAddress: l.direccion,
        addressLocality: e.parroquia ?? e.concello,
        addressRegion: "Pontevedra",
        addressCountry: "ES",
      },
      geo: { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng },
    })),
    // url: su página en la agenda (todos sus eventos)
    organizer: e.organizadores.map((o) => ({ "@type": "Organization", name: o, url: `${SITIO.url}${ruta(lang, `/organizador/${slugConcello(o)}`)}` })),
    ...oferta(e, url),
    inLanguage: e.idioma === "gl" ? "gl" : "es",
    url,
  };

  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,1fr)_340px]">
      {/* Se escapa "<": los textos vienen de carteles y un "</script>" cerraría la etiqueta */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div>
        <Link href={ruta(lang, "/")} className="text-sm text-[var(--gris)] hover:underline">{t.volver}</Link>
        <div className="mt-3 flex flex-wrap items-center gap-1">
          {/* La ciudad, lo primero: hay eventos de varios concellos */}
          <Link
            href={ruta(lang, `/concello/${slugConcello(e.concello)}`)}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--linea)] bg-[var(--papel)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--tinta)] hover:border-[var(--tinta)]"
          >
            <span aria-hidden>📍</span>
            {e.concello}
          </Link>
          {e.categorias.map((c) => <EtiquetaCategoria key={c} c={c} />)}
          {e.comercial && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">{t.comercio}</span>}
        </div>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">{tituloEn(e, lang)}</h1>
        {tituloAlterno(e, lang) && <p className="mt-1 italic text-[var(--gris)]">{tituloAlterno(e, lang)}</p>}
        <AvisoRealce evento={e} />
        <EditarAdmin slug={e.slug} />
        <AvisoPasado ultimoDia={dia(ultimoFin(e))} recurrente={e.recurrente} concello={e.concello} concelloSlug={slugConcello(e.concello)} />
        <p className="mt-4 text-lg leading-relaxed">{e.resumen}</p>

        <dl className="mt-6 divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
          <Fila t={t.cuando}>
            <ul className="space-y-1">
              {e.sesiones.map((s, i) => (
                <li key={i}>
                  <span>{capitalizar(fechaLarga(s.inicio, lang))}</span>
                  {hora(s.inicio) && ` · ${hora(s.inicio)}`}
                  {s.fin && (dia(s.fin) === dia(s.inicio) ? `–${hora(s.fin)}` : ` – ${fechaLarga(s.fin, lang)} ${hora(s.fin)}`)}
                  {s.nota && <span className="text-[var(--gris)]"> · {s.nota}</span>}
                </li>
              ))}
            </ul>
          </Fila>
          <Fila t={t.donde}>
            <ul className="space-y-1">
              {e.lugares.map((l) => (
                <li key={l.nombre}>
                  {l.nombre}
                  {l.direccion && <span className="text-[var(--gris)]"> · {l.direccion}</span>}
                </li>
              ))}
            </ul>
            <Link href={ruta(lang, `/concello/${slugConcello(e.concello)}`)} className="text-sm text-[var(--mar)] underline">
              {t.masPlanes(e.concello)}
            </Link>
          </Fila>
          {e.organizadores.length > 0 && (
            <Fila t={t.organiza}>
              {e.organizadores.map((o, i) => (
                <span key={o}>
                  {i > 0 && ", "}
                  <Link href={ruta(lang, `/organizador/${slugConcello(o)}`)} className="underline decoration-[var(--linea)] underline-offset-2 hover:decoration-current">
                    {o}
                  </Link>
                </span>
              ))}
            </Fila>
          )}
          {e.publico && <Fila t={t.para}>{e.publico}</Fila>}
          {e.precio && <Fila t={t.precio}>{e.precio}</Fila>}
          {e.extras?.length ? (
            <Fila t={t.ademas}>
              <ul className="list-inside list-disc">{e.extras.map((x) => <li key={x}>{x}</li>)}</ul>
            </Fila>
          ) : null}
          {e.inscripcion && (
            <Fila t={t.inscripcion}>
              {(e.inscripcion.desde || e.inscripcion.hasta) && (
                <p>
                  {e.inscripcion.desde && e.inscripcion.hasta
                    ? t.plazo(fechaLarga(e.inscripcion.desde, lang), fechaLarga(e.inscripcion.hasta, lang))
                    : e.inscripcion.hasta
                      ? t.hasta(fechaLarga(e.inscripcion.hasta, lang))
                      : t.desde(fechaLarga(e.inscripcion.desde!, lang))}
                </p>
              )}
              {e.inscripcion.url && (
                <EnlaceMedido slug={e.slug} tipo="inscripcion" href={e.inscripcion.url} target="_blank" rel="noopener nofollow" className="text-[var(--mar)] underline">
                  {t.formulario}
                </EnlaceMedido>
              )}
              {(e.inscripcion.telefono || e.inscripcion.email) && (
                <p className="text-sm text-[var(--gris)]">{[e.inscripcion.telefono, e.inscripcion.email].filter(Boolean).join(" · ")}</p>
              )}
            </Fila>
          )}
        </dl>

        <div className="mt-6 flex flex-wrap gap-2">
          <EnlaceMedido slug={e.slug} tipo="calendario" href={`/evento/${e.slug}/calendario.ics`} className="rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">
            {t.anadirCalendario}
          </EnlaceMedido>
          {l0 && (
            <EnlaceMedido
              slug={e.slug}
              tipo="como-llegar"
              href={`https://www.google.com/maps/dir/?api=1&destination=${l0.lat},${l0.lng}`}
              target="_blank"
              rel="noopener"
              className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 text-sm font-medium hover:border-[var(--tinta)]"
            >
              {t.comoLlegar}
            </EnlaceMedido>
          )}
          <BotonGuardar slug={e.slug} titulo={tituloEn(e, lang)} formato="boton" />
          <BotonCompartir slug={e.slug} titulo={tituloEn(e, lang)} url={url} />
          <BotonImagenHistoria slug={e.slug} />
        </div>
        <VistaEvento slug={e.slug} />

        {e.descripcion && (
          <section className="mt-8">
            <h2 className="font-display text-xl">{t.sobreEvento}</h2>
            <div className="mt-2 space-y-3 leading-relaxed">
              {e.descripcion.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <p className="mt-2 text-xs text-[var(--gris)]">{t.textoFicha}</p>
          </section>
        )}

        {/* Hueco de publicidad (de momento, autopromoción). Uno distinto según el evento, siempre el mismo para cada uno */}
        <div className="mt-6">
          <Autopromo lang={lang} n={[...e.slug].reduce((s, c) => s + c.charCodeAt(0), 0)} formato="ficha" />
        </div>

        <div className="mt-6">
          <MapaEvento evento={e} />
        </div>

        {(e.fuente.atribucion || e.fuente.url) && (
          <p className="mt-4 text-xs text-[var(--gris)]">
            {e.fuente.atribucion ?? t.fuente}
            {e.fuente.url && (
              <>
                {" · "}
                <a href={e.fuente.url} target="_blank" rel="noopener nofollow" className="underline">
                  {t.verFuente}
                </a>
              </>
            )}
          </p>
        )}
      </div>

      <aside>
        {e.cartel ? (
          <a href={e.cartel} target="_blank" className="block overflow-hidden rounded-2xl border border-[var(--linea)] bg-white">
            <Image src={e.cartel} alt={`${TEXTOS[lang].tarjeta.cartel}: ${tituloEn(e, lang)}`} width={680} height={900} className="h-auto w-full" priority />
          </a>
        ) : (
          <CartelGenerico categorias={e.categorias} className="aspect-[3/4] w-full rounded-2xl border border-[var(--linea)]" />
        )}
        <p className="mt-2 text-xs text-[var(--gris)]">
          {e.cartel ? "" : t.ilustracion}{t.comprueba}
        </p>
      </aside>
    </article>
  );
}

function Fila({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3 px-4 py-3 text-sm sm:grid-cols-[96px_minmax(0,1fr)] sm:text-base">
      <dt className="font-medium text-[var(--gris)]">{t}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
