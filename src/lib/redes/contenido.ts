// Qué lleva cada publicación automática: los mismos planes, imágenes, texto y vídeo que prepara /admin/instagram.
import type { Idioma } from "../i18n/idiomas";
import {
  candidatos,
  elegir,
  esHistoria,
  guionPlanes,
  MAX_HISTORIAS,
  MAX_PLANES,
  rangoPublicacion,
  textoHistorias,
  textoPublicacion,
  textoRango,
  tituloPublicacion,
  zonaPublicacion,
  type Plan,
  type TipoPublicacion,
} from "../instagram";
import { MAX_PLANES_VIDEO, type GuionVideo } from "../video-animacion";
import type { Evento } from "../tipos";
import { TAREAS, type TareaId } from "./estado";

export type Contenido = {
  tarea: TareaId;
  tipo: TipoPublicacion;
  lang: Idioma;
  hoy: string;
  dentro: Plan[];
  /** Pie de la publicación */
  texto: string;
  /** Parámetros de cada imagen (para /api/redes/imagen, firmados después) */
  imagenes: URLSearchParams[];
  /** Solo en los vídeos */
  guion?: GuionVideo;
  /** Título corto (YouTube: máx. 100 letras) */
  titulo: string;
};

export const MAX_TITULO_YOUTUBE = 100;

/** null si no hay planes que publicar */
export function prepararContenido(todos: Evento[], tarea: TareaId, hoy: string, lang: Idioma): Contenido | null {
  const { tipo, formato } = TAREAS[tarea];
  const historia = esHistoria(tipo);
  const max = formato === "video" ? MAX_PLANES_VIDEO : historia ? MAX_HISTORIAS : MAX_PLANES;
  const lista = candidatos(todos, tipo, hoy);
  const { dentro } = elegir(lista, hoy, [], max);
  if (!dentro.length) return null;
  const slugs = dentro.map((p) => p.e.slug).join(",");
  const n = dentro.length + (historia ? 1 : 2);
  const imagenes = formato === "video" ? [] : Array.from({ length: n }, (_, i) => new URLSearchParams({ tipo, lang, hoy, slugs, i: String(i) }));
  const texto = historia ? textoHistorias({ lang, dentro }) : textoPublicacion({ tipo, lang, hoy, dentro, total: lista.length, filtro: "" });
  const [desde, hasta] = rangoPublicacion(tipo, hoy);
  const titulo = `${tituloPublicacion(tipo, lang)} ${zonaPublicacion(lang, "", dentro)} · ${textoRango(desde, hasta, lang)} #Shorts`;
  return {
    tarea,
    tipo,
    lang,
    hoy,
    dentro,
    texto,
    imagenes,
    guion: formato === "video" ? guionPlanes({ tipo, lang, hoy, dentro }) : undefined,
    titulo: titulo.length > MAX_TITULO_YOUTUBE ? `${titulo.slice(0, MAX_TITULO_YOUTUBE - 9).trimEnd()}… #Shorts` : titulo,
  };
}
