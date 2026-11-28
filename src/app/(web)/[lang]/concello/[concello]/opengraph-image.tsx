import { concellos } from "@/lib/eventos";
import { esIdioma, IDIOMAS } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import { imagenOG, TAMANO_OG } from "@/lib/og";

export const alt = "Agenda de eventos del concello";
export const size = TAMANO_OG;
export const contentType = "image/png";

export async function generateStaticParams() {
  const lista = await concellos();
  return IDIOMAS.flatMap((lang) => lista.map((c) => ({ lang, concello: c.slug })));
}

export default async function Image({ params }: { params: Promise<{ lang: string; concello: string }> }) {
  const { lang, concello } = await params;
  const nombre = (await concellos()).find((c) => c.slug === concello)?.nombre ?? "Galicia";
  const t = TEXTOS[esIdioma(lang) ? lang : "es"];
  return imagenOG(t.concello.h1(nombre), lang === "gl" ? "Axenda de festas, cine, deporte e plans con nenos" : "Agenda de fiestas, cine, deporte y planes con niños");
}
