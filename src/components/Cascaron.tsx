import Link from "next/link";
import { SITIO } from "@/lib/sitio";
import { ruta, type Idioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";
import Actualizar from "./Actualizar";
import Analitica from "./Analitica";
import RegistroSW from "./RegistroSW";
import { IdiomaProvider } from "./Idioma";
import { Logotipo, Simbolo } from "./Marca";
import { CambiarIdioma, IdiomasPie } from "./SelectorIdioma";

/**
 * Cabecera, pie y scripts comunes. Lo usan las dos raíces de la app: la web pública (en cada idioma)
 * y el resto (panel, informes, widget y media kit), que van en castellano y sin selector.
 */
export default function Cascaron({ lang, conSelector = false, children }: { lang: Idioma; conSelector?: boolean; children: React.ReactNode }) {
  const t = TEXTOS[lang];
  return (
    <IdiomaProvider lang={lang}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="print:hidden sticky top-0 z-[1000] border-b border-[var(--linea)] bg-[var(--fondo)]/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-4">
            <Link href={ruta(lang, "/")} aria-label={`${SITIO.nombre}: ${t.nav.inicio}`} className="flex items-center">
              {/* Logotipo; en pantallas muy estrechas, solo el símbolo */}
              <span className="hidden min-[520px]:block">
                <Logotipo className="text-[28px] text-[var(--tinta)]" />
              </span>
              <Simbolo className="h-9 w-9 min-[520px]:hidden" titulo={SITIO.nombre} />
            </Link>
            <nav className="flex items-center gap-0.5 text-sm sm:gap-1">
              <Link href={ruta(lang, "/exposiciones")} className="rounded-lg px-1.5 py-1.5 hover:bg-[var(--arena)] max-[380px]:hidden sm:px-3">{t.nav.exposiciones}</Link>
              <Link href={ruta(lang, "/concellos")} className="rounded-lg px-1.5 py-1.5 hover:bg-[var(--arena)] sm:px-3">{t.nav.concellos}</Link>
              <Link href={ruta(lang, "/enviar")} className="rounded-full bg-[var(--tinta)] px-2.5 py-1.5 font-medium whitespace-nowrap sm:px-3 text-white hover:opacity-90">
                {t.nav.enviar}<span className="hidden sm:inline">{t.nav.enviarLargo}</span>
              </Link>
              {conSelector && <CambiarIdioma />}
              <Actualizar />
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-4 py-6">{children}</main>
        <footer className="print:hidden border-t border-[var(--linea)] px-4 py-8 text-center text-sm text-[var(--gris)]">
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Logotipo className="text-base text-[var(--tinta)]" /> · {SITIO.eslogan} · {t.pie.agenda}
          </p>
          <p className="mt-1">
            <Link href={ruta(lang, "/exposiciones")} className="underline">{t.nav.exposiciones}</Link> ·{" "}
            {t.pie.organizas} <Link href={ruta(lang, "/enviar")} className="underline">{t.pie.cartel}</Link> ·{" "}
            <Link href="/widget" className="underline">{t.pie.widget}</Link> ·{" "}
            <Link href="/anunciate" className="underline">{t.pie.anunciate}</Link> ·{" "}
            <a href={`https://www.instagram.com/${SITIO.instagram}/`} target="_blank" rel="noopener" className="underline">
              Instagram
            </a>
          </p>
          {conSelector && <IdiomasPie />}
          <p className="mt-1">
            {/* Sin esto, en la app instalada (sin barra de direcciones) no hay forma de llegar al panel */}
            <Link href="/admin" prefetch={false} className="underline">{t.pie.admin}</Link>
          </p>
        </footer>
        <RegistroSW />
        <Analitica />
      </body>
    </IdiomaProvider>
  );
}
