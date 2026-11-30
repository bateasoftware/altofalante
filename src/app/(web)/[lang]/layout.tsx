import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "../../globals.css";
import Cascaron from "@/components/Cascaron";
import { ScriptTema } from "@/components/Tema";
import { esIdioma, IDIOMAS } from "@/lib/i18n/idiomas";
import { metadatosRaiz } from "@/lib/i18n/metadatos";

export function generateStaticParams() {
  return IDIOMAS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return esIdioma(lang) ? metadatosRaiz(lang) : {};
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#131417" },
  ],
};

/** Raíz de la web pública: castellano (sin prefijo, por reescritura) y gallego (/gl) */
export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return (
    <html lang={lang} className="h-full antialiased" suppressHydrationWarning>
      <head>
        <ScriptTema />
      </head>
      <Cascaron lang={lang} conSelector>
        {children}
      </Cascaron>
    </html>
  );
}
