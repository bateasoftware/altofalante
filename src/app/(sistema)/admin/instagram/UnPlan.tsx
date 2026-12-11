import Link from "next/link";
import { capitalizar } from "@/lib/fechas";
import { fichaOrganizador } from "@/lib/organizadores";
import { tituloEn } from "@/lib/i18n/contenido";
import type { Idioma } from "@/lib/i18n/idiomas";
import { diaCorto, enlaceConOrigen, guionUnPlan, eventosUnPlan, leerColaboradores, textoSticker, textoUnPlan, DIAS_UN_PLAN, MAX_COLABORADORES } from "@/lib/instagram";
import { slugConcello } from "@/lib/slug";
import { enZona } from "@/lib/zona";
import type { Evento } from "@/lib/tipos";
import CopiarSticker from "./CopiarSticker";
import Publicar from "./Publicar";
import Video from "./Video";

/**
 * «Un plan»: post y historia de un solo evento para etiquetar a quien lo organiza o actúa. Primero se elige el evento
 * (próximos 30 días) y luego se escriben sus cuentas de Instagram (si el organizador tiene ficha con Instagram, ya vienen).
 */
export default function UnPlan({ todos, hoy, lang, slug, colab, chips }: { todos: Evento[]; hoy: string; lang: Idioma; slug: string; colab: string | null; chips: React.ReactNode }) {
  const lista = eventosUnPlan(todos, hoy);
  const elegido = lista.find((p) => p.e.slug === slug);
  const enlace = (cambios: Record<string, string>) => {
    const p = new URLSearchParams({ tipo: "uno", lang, slug, ...cambios });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/admin/instagram?${p}`;
  };

  if (!elegido)
    return (
      <>
        {chips}
        <p className="mt-4 rounded-2xl border border-[var(--linea)] bg-[var(--arena)] p-4 text-sm">
          <strong>Para etiquetar a alguien.</strong> Un post (o una historia) con un solo plan: a la sala, el grupo o el concello sí les apetece aceptar la
          colaboración o compartirlo, porque es solo lo suyo. Elige el plan; mejor uno con cartel y con alguien detrás que tenga Instagram activo.
        </p>
        <h2 className="mt-6 font-display text-xl">Elige el plan (próximos {DIAS_UN_PLAN} días)</h2>
        <ul className="mt-3 divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
          {lista.map((p) => (
            <li key={p.e.slug} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{tituloEn(p.e, lang)}</p>
                <p className="truncate text-[var(--gris)]">
                  {capitalizar(diaCorto(p.dia, "es"))} · {p.e.concello}
                  {!enZona(p.e.concello) && " (extra)"} · {p.e.cartel ? "con cartel" : "sin cartel"}
                </p>
              </div>
              <Link href={enlace({ slug: p.e.slug })} className="shrink-0 rounded-full bg-[var(--tinta)] px-3 py-1 text-white">
                Elegir
              </Link>
            </li>
          ))}
        </ul>
      </>
    );

  const { e, dia } = elegido;
  // Cuentas: las escritas a mano o, si no hay, las de las fichas de sus organizadores
  const deFichas = e.organizadores.map((o) => fichaOrganizador(slugConcello(o))?.instagram).filter((x): x is string => !!x);
  const colaboradores = leerColaboradores(colab ?? deFichas.join(" "));
  const base = new URLSearchParams({ slug: e.slug, dia, lang, hoy });
  const post = [{ url: `/admin/instagram/plan?${base}&formato=post`, nombre: `altofalante-plan-${e.slug}.png` }];
  const historia = [{ url: `/admin/instagram/plan?${base}&formato=historia`, nombre: `altofalante-plan-${e.slug}-historia.png` }];
  const texto = textoUnPlan({ e, dia, lang, hoy, colaboradores });
  const enlaceFicha = enlaceConOrigen(`/evento/${e.slug}`, "ig-historia", lang);

  return (
    <>
      {chips}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <Link href={enlace({ slug: "" })} className="text-[var(--gris)] underline">
          ← Elegir otro plan
        </Link>
        <span className="font-medium">{tituloEn(e, lang)}</span>
        <Link href={`/evento/${e.slug}`} target="_blank" className="text-[var(--gris)] underline">
          Ver ficha
        </Link>
      </div>

      <form action="/admin/instagram" className="mt-4 rounded-2xl border border-[var(--linea)] bg-white p-4 text-sm">
        <input type="hidden" name="tipo" value="uno" />
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="slug" value={e.slug} />
        <label className="block">
          <span className="font-medium">Cuentas de Instagram para etiquetar</span>
          <span className="block text-xs text-[var(--gris)]">
            La sala, el grupo, el concello… separadas por espacios (hasta {MAX_COLABORADORES}). Salen en el texto («Con @…») y son las que invitas como colaboradoras.
            {deFichas.length > 0 && " Las de la ficha del organizador ya vienen puestas."}
          </span>
          <div className="mt-2 flex gap-2">
            <input
              name="colab"
              defaultValue={colaboradores.map((c) => `@${c}`).join(" ")}
              placeholder="@salacapitol @grupo"
              className="min-w-0 flex-1 rounded-xl border border-[var(--linea)] px-3 py-2"
            />
            <button className="rounded-full bg-[var(--tinta)] px-4 py-2 font-medium text-white">Poner</button>
          </div>
        </label>
      </form>

      <h2 className="mt-6 font-display text-xl">Post</h2>
      <Publicar key={`post-${base}-${colaboradores.join()}`} imagenes={post} texto={texto} />
      <h2 className="mt-8 font-display text-xl">Historia</h2>
      <Publicar key={`historia-${base}`} imagenes={historia} texto={enlaceFicha} historia />
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-[var(--gris)]">Sticker de enlace:</span>
        <CopiarSticker texto={textoSticker(tituloEn(e, lang))} url={enlaceFicha} />
      </div>

      <h2 className="mt-8 font-display text-xl">🎬 Vídeo para TikTok, Reels y Shorts</h2>
      <div className="mt-3">
        <Video guion={guionUnPlan(elegido, lang, hoy)} nombre={`altofalante-plan-${e.slug}-${lang}`} />
      </div>

      <section className="mt-8 rounded-2xl border border-[var(--linea)] bg-[var(--arena)] p-4 text-sm">
        <p className="font-medium">Para que acepten (o lo compartan)</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            <strong>Historia con mención</strong>: pon el sticker «Mención» con su @ encima del cartel. Les llega el aviso y con un toque la comparten en sus
            historias. Es lo que más funciona.
          </li>
          <li>
            <strong>Post con colaboración</strong>: al publicar, «Etiquetar personas» → «Invitar a colaborador» con su @. Si aceptan, sale también en su perfil.
            Mejor 2–4 días antes del evento, cuando están moviéndolo.
          </li>
          <li>Etiquétales también en la imagen (además de la colaboración): aunque no acepten, les llega el aviso.</li>
          <li>Si no aceptan, escríbeles un mensaje corto: «Os hemos puesto en altofalante, ¿lo compartís?». Funciona mejor con salas y grupos que con concellos.</li>
        </ul>
      </section>
    </>
  );
}
