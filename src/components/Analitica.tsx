"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import { medirLlegada, medirPagina } from "@/lib/metricas/cliente";
import { aplicarParametroNoContar, noContar } from "@/lib/metricas/sin-contar";

// Analítica sin cookies ni datos personales (no hace falta banner de consentimiento):
//  - Vercel Web Analytics y Speed Insights: siempre (se activan en el panel de Vercel).
//  - Plausible o Umami: solo si están sus variables de entorno (alternativa o complemento).
// Se cargan después de la página, sin bloquearla. El panel /admin no se cuenta.

const enPanel = (url: string) => new URL(url).pathname.startsWith("/admin");
// El panel y los dispositivos marcados con «no contar mis visitas» (src/lib/metricas/sin-contar.ts) no se cuentan
const descartar = (url: string) => enPanel(url) || noContar();

const PLAUSIBLE = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
const PLAUSIBLE_SRC = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC || "https://plausible.io/js/script.js";
const UMAMI = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC || "https://cloud.umami.is/script.js";

export default function Analitica() {
  // «?no-contar=1» en la dirección: este dispositivo deja de contar
  useEffect(() => {
    aplicarParametroNoContar();
    // Visitas que llegan desde Instagram o Facebook (sin cookies: un contador por día)
    if (!enPanel(location.href)) medirLlegada();
  }, []);
  return (
    <>
      <Suspense fallback={null}>
        <MedirPaginas />
      </Suspense>
      <Analytics beforeSend={(e) => (descartar(e.url) ? null : e)} />
      <SpeedInsights beforeSend={(e) => (descartar(e.url) ? null : e)} />
      {PLAUSIBLE && <Script src={PLAUSIBLE_SRC} data-domain={PLAUSIBLE} strategy="lazyOnload" />}
      {UMAMI && <Script src={UMAMI_SRC} data-website-id={UMAMI} data-exclude-search="true" strategy="lazyOnload" />}
    </>
  );
}

/** Páginas vistas por sección e idioma (métricas propias, sin cookies), también al navegar dentro de la web */
function MedirPaginas() {
  const ruta = usePathname();
  useEffect(() => {
    if (!enPanel(location.href)) medirPagina(ruta);
  }, [ruta]);
  return null;
}
