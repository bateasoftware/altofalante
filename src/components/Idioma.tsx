"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ruta, type Idioma } from "@/lib/i18n/idiomas";
import { TEXTOS } from "@/lib/i18n/textos";

const ContextoIdioma = createContext<Idioma>("es");

/** El idioma de la página, para los componentes de cliente (los de servidor lo reciben de `params`) */
export function IdiomaProvider({ lang, children }: { lang: Idioma; children: ReactNode }) {
  return <ContextoIdioma.Provider value={lang}>{children}</ContextoIdioma.Provider>;
}

export function useIdioma() {
  const lang = useContext(ContextoIdioma);
  return { lang, t: TEXTOS[lang], ruta: (path: string) => ruta(lang, path) };
}
