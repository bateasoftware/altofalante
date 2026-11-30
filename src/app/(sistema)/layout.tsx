import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "../globals.css";
import Cascaron from "@/components/Cascaron";
import { ScriptTema } from "@/components/Tema";
import { metadatosRaiz } from "@/lib/i18n/metadatos";

export const metadata: Metadata = metadatosRaiz("es");
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#131417" },
  ],
};

/** Raíz del resto de la app (panel, informes, widget y media kit): solo en castellano */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <ScriptTema />
      </head>
      <Cascaron lang="es">{children}</Cascaron>
    </html>
  );
}
