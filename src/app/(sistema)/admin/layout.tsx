import type { Metadata } from "next";
import { Suspense } from "react";
import NavAdmin from "./NavAdmin";

export const metadata: Metadata = {
  title: "Panel de revisión",
  robots: { index: false, follow: false },
  // Al añadir el panel a la pantalla de inicio, se instala como su propia app («altofalante admin») y abre /admin
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: { capable: true, title: "altofalante admin", statusBarStyle: "default" },
};

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* usePathname en una ruta con parámetros (/admin/[id]) necesita su Suspense para prerenderizar */}
      <div className="print:hidden">
        <Suspense fallback={<div className="mb-5 h-[46px] border-b border-[var(--linea)]" />}>
          <NavAdmin />
        </Suspense>
      </div>
      {children}
    </div>
  );
}
