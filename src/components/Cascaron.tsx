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
import MenuSecciones, { type Seccion } from "./MenuSecciones";
import { BotonTema, MantenerTema } from "./Tema";

/**
 * Cabecera, pie y scripts comunes. Lo usan las dos raíces de la app: la web pública (en cada idioma)
 * y el resto (panel, informes, widget y media kit), que van en castellano y sin selector.
 */
export default function Cascaron({ lang, conSelector = false, children }: { lang: Idioma; conSelector?: boolean; children: React.ReactNode }) {
  const t = TEXTOS[lang];
  const secciones: Seccion[] = [
    { href: ruta(lang, "/cerca"), nombre: t.nav.cerca, icono: "🧭" },
    { href: ruta(lang, "/exposiciones"), nombre: t.nav.exposiciones, icono: "🖼️" },
    { href: ruta(lang, "/concellos"), nombre: t.nav.concellos, icono: "📍" },
    { href: ruta(lang, "/inscripciones"), nombre: t.nav.inscripciones, icono: "✍️" },
    { href: ruta(lang, "/apalpador"), nombre: t.nav.apalpador, icono: "🌰" },
    { href: ruta(lang, "/guardados"), nombre: t.nav.guardados, icono: "♥" },
  ];
  return (
    <IdiomaProvider lang={lang}>
      <MantenerTema />
      <body className="flex min-h-full flex-col font-sans">
        <header className="print:hidden sticky top-0 z-[1000] border-b border-[var(--linea)] bg-[var(--fondo)]/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-4">
            <Link href={ruta(lang, "/")} aria-label={`${SITIO.nombre}: ${t.nav.inicio}`} className="flex items-center">
              {/* Logotipo; en pantallas muy estrechas, solo el símbolo */}
              <span className="hidden min-[360px]:block">
                <Logotipo className="text-[26px] text-[var(--tinta)] sm:text-[28px]" />
              </span>
              <Simbolo className="h-9 w-9 min-[360px]:hidden" titulo={SITIO.nombre} />
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              {/* En pantallas anchas, las secciones a la vista; en el móvil, dentro del menú (MenuSecciones) */}
              {secciones.map((x) => (
                <Link key={x.href} href={x.href} className="hidden rounded-lg px-3 py-1.5 hover:bg-[var(--arena)] md:block">
                  {x.nombre}
                </Link>
              ))}
              {/* «Enviar» siempre visible */}
              <Link href={ruta(lang, "/enviar")} className="rounded-full bg-[var(--tinta)] px-3 py-1.5 font-medium whitespace-nowrap text-white hover:opacity-90">
                {t.nav.enviar}<span className="hidden sm:inline">{t.nav.enviarLargo}</span>
              </Link>
              {conSelector && <CambiarIdioma />}
              <BotonTema />
              <MenuSecciones secciones={secciones} />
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
            <Link href={ruta(lang, "/inscripciones")} className="underline">{t.nav.inscripciones}</Link> ·{" "}
            {t.pie.organizas} <Link href={ruta(lang, "/enviar")} className="underline">{t.pie.cartel}</Link> ·{" "}
            <Link href="/widget" className="underline">{t.pie.widget}</Link> ·{" "}
            <Link href="/anunciate" className="underline">{t.pie.anunciate}</Link> ·{" "}
            <Link href={ruta(lang, "/privacidad")} className="underline">{t.pie.privacidad}</Link> ·{" "}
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
