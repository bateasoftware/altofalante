import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "../globals.css";
import Cascaron from "@/components/Cascaron";
import { metadatosRaiz } from "@/lib/i18n/metadatos";

export const metadata: Metadata = metadatosRaiz("es");
export const viewport: Viewport = { themeColor: "#f4f1ea" };

/** Raíz del resto de la app (panel, informes, widget y media kit): solo en castellano */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full antialiased">
      <Cascaron lang="es">{children}</Cascaron>
    </html>
  );
}
