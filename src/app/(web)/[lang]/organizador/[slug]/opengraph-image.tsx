import { organizadores } from "@/lib/eventos";
import { esIdioma, IDIOMAS } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { imagenOG, TAMANO_OG } from "@/lib/og";
import { fichaOrganizador, slugsConFicha } from "@/lib/organizadores";

export const alt = "Eventos del organizador";
export const size = TAMANO_OG;
export const contentType = "image/png";

export async function generateStaticParams() {
  const slugs = new Set([...(await organizadores()).map((o) => o.slug), ...slugsConFicha()]);
  return IDIOMAS.flatMap((lang) => [...slugs].map((slug) => ({ lang, slug })));
}

/** Para compartir: el nombre y cuántos eventos tiene en la agenda */
export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const o = (await organizadores()).find((x) => x.slug === slug);
  const nombre = fichaOrganizador(slug)?.nombre ?? o?.nombre ?? "altofalante";
  const t = TEXTOS[esIdioma(lang) ? lang : "es"].organizador;
  return imagenOG(nombre, t.total(o?.total ?? 0));
}
