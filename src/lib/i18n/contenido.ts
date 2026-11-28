import type { Idioma } from "./idiomas";
import type { Evento } from "../tipos";

/** Título del evento en el idioma de la página: en gallego, el gallego del cartel si lo hay (el resto del texto va como en el cartel) */
export function tituloEn(e: Pick<Evento, "titulo" | "titulo_gl">, lang: Idioma): string {
  return lang === "gl" && e.titulo_gl ? e.titulo_gl : e.titulo;
}

/** El título en el otro idioma, si es distinto (para mostrarlo debajo del principal) */
export function tituloAlterno(e: Pick<Evento, "titulo" | "titulo_gl">, lang: Idioma): string | undefined {
  const otro = lang === "gl" ? e.titulo : e.titulo_gl;
  return otro && otro !== tituloEn(e, lang) ? otro : undefined;
}
