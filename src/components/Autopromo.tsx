import Link from "next/link";
import { ruta, type Idioma } from "@/lib/i18n/idiomas";
import { SITIO } from "@/lib/sitio";

/**
 * Huecos de publicidad con el tamaño y el sitio que tendría la real, rellenos de momento con mensajes de altofalante
 * (enviar carteles, el widget, anunciarse, Instagram). Sin cookies ni rastreo: son enlaces normales.
 * Se apagan con NEXT_PUBLIC_AUTOPROMO=0 en Vercel. `cada`: un hueco cada tantas tarjetas en la agenda.
 */
export const AUTOPROMO = { activa: process.env.NEXT_PUBLIC_AUTOPROMO !== "0", cada: 6, maxPorPagina: 3 };

type Pieza = { icono: string; titulo: string; texto: string; boton: string; href: string; externo?: boolean };

const TEXTOS: Record<Idioma, { etiqueta: string; piezas: Omit<Pieza, "href">[] }> = {
  es: {
    etiqueta: "Espacio publicitario · altofalante",
    piezas: [
      { icono: "📸", titulo: "¿Organizas algo?", texto: "Mándanos el cartel y lo publicamos gratis en la agenda, el mapa y el calendario.", boton: "Enviar el cartel" },
      { icono: "🧩", titulo: "La agenda de la zona en tu web", texto: "Para hoteles, campings, casas rurales y asociaciones: gratis y siempre al día.", boton: "Ver el widget" },
      { icono: "📣", titulo: "Tu negocio, aquí", texto: "Este espacio puede ser tuyo: llega a quien busca qué hacer cerca.", boton: "Anúnciate" },
      { icono: "📲", titulo: "Síguenos en Instagram", texto: "Cada jueves, el plan del fin de semana, y las inscripciones que están a punto de cerrar.", boton: `@${SITIO.instagram}` },
    ],
  },
  gl: {
    etiqueta: "Espazo publicitario · altofalante",
    piezas: [
      { icono: "📸", titulo: "Organizas algo?", texto: "Mándanos o cartel e publicámolo gratis na axenda, o mapa e o calendario.", boton: "Enviar o cartel" },
      { icono: "🧩", titulo: "A axenda da zona na túa web", texto: "Para hoteis, campings, casas rurais e asociacións: gratis e sempre ao día.", boton: "Ver o widget" },
      { icono: "📣", titulo: "O teu negocio, aquí", texto: "Este espazo pode ser teu: chega a quen busca que facer preto.", boton: "Anúnciate" },
      { icono: "📲", titulo: "Síguenos en Instagram", texto: "Cada xoves, o plan da fin de semana, e as inscricións que están a piques de pechar.", boton: `@${SITIO.instagram}` },
    ],
  },
};

const destinos = (lang: Idioma) => [
  { href: ruta(lang, "/enviar") },
  { href: "/widget" },
  { href: "/anunciate" },
  { href: `https://www.instagram.com/${SITIO.instagram}/`, externo: true },
];

/** Un hueco. `n` elige el mensaje (rota en orden: así cada hueco de la página dice algo distinto, sin azar) */
export function Autopromo({ lang, n, formato = "listado" }: { lang: Idioma; n: number; formato?: "listado" | "ficha" }) {
  if (!AUTOPROMO.activa) return null;
  const t = TEXTOS[lang];
  const i = ((n % t.piezas.length) + t.piezas.length) % t.piezas.length;
  const p: Pieza = { ...t.piezas[i], ...destinos(lang)[i] };
  return (
    <aside aria-label={t.etiqueta} className={`rounded-2xl border border-[var(--linea)] bg-[var(--arena)] p-4 ${formato === "ficha" ? "sm:p-5" : ""}`}>
      <p className="mb-2 text-[10px] font-semibold tracking-wide text-[var(--gris)] uppercase">{t.etiqueta}</p>
      <div className="flex items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--papel)] text-2xl" aria-hidden>
          {p.icono}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-snug">{p.titulo}</p>
          <p className="mt-0.5 text-sm text-[var(--gris)]">{p.texto}</p>
        </div>
        <Link
          href={p.href}
          {...(p.externo ? { target: "_blank", rel: "noopener" } : {})}
          className="hidden shrink-0 rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium whitespace-nowrap text-white sm:block"
        >
          {p.boton}
        </Link>
      </div>
      <Link
        href={p.href}
        {...(p.externo ? { target: "_blank", rel: "noopener" } : {})}
        className="mt-3 block rounded-full bg-[var(--tinta)] px-4 py-2 text-center text-sm font-medium text-white sm:hidden"
      >
        {p.boton}
      </Link>
    </aside>
  );
}
