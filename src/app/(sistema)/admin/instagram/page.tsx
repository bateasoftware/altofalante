import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { exigirAdmin } from "@/lib/admin/sesion";
import { todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaHoraGalicia, hora, primerInicio } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { candidatos, CUENTA_INSTAGRAM, diaCorto, elegir, MAX_PLANES, rangoPublicacion, textoPublicacion, textoRango, TIPOS_PUBLICACION, URL_INSTAGRAM, usarCartel, type Plan, type TipoPublicacion } from "@/lib/instagram";
import { realce } from "@/lib/realce";
import Publicar from "./Publicar";

export default function Instagram({ searchParams }: PageProps<"/admin/instagram">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Preparando la publicación…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

const NOMBRE_TIPO: Record<TipoPublicacion, string> = { finde: "Plan de finde", semana: "Próximos 7 días", inscripciones: "Inscripciones que cierran" };

async function Contenido({ searchParams }: Pick<PageProps<"/admin/instagram">, "searchParams">) {
  await exigirAdmin();
  await connection();
  const sp = await searchParams;
  const uno = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const tipo: TipoPublicacion = (TIPOS_PUBLICACION as string[]).includes(uno("tipo")) ? (uno("tipo") as TipoPublicacion) : "finde";
  const lang: Idioma = esIdioma(uno("lang")) ? (uno("lang") as Idioma) : "es";
  const quitar = uno("quitar").split(",").filter(Boolean);
  const hoy = fechaHoraGalicia().slice(0, 10);

  const lista = candidatos(await todosLosEventos(), tipo, hoy);
  const { dentro, fuera } = elegir(lista, hoy, quitar);
  const texto = textoPublicacion({ tipo, lang, hoy, dentro, total: lista.length });
  const [desde, hasta] = rangoPublicacion(tipo, hoy);

  const enlace = (cambios: Record<string, string>) => {
    const p = new URLSearchParams({ tipo, lang, quitar: quitar.join(","), ...cambios });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/admin/instagram?${p}`;
  };
  const base = new URLSearchParams({ tipo, lang, hoy, slugs: dentro.map((p) => p.e.slug).join(",") });
  const imagenes = Array.from({ length: dentro.length + 2 }, (_, i) => ({
    url: `/admin/instagram/imagen?${base}&i=${i}`,
    nombre: `altofalante-${tipo}-${hoy}-${String(i + 1).padStart(2, "0")}.png`,
  }));
  const chip = (activo: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm ${activo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`;

  return (
    <>
      <h1 className="font-display text-3xl">Instagram</h1>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Carrusel y texto listos para{" "}
        <a href={URL_INSTAGRAM} target="_blank" rel="noopener" className="underline">
          @{CUENTA_INSTAGRAM}
        </a>
        . Descarga las imágenes (o compártelas desde el móvil), copia el texto y publícalo desde la app.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {TIPOS_PUBLICACION.map((t) => (
          <Link key={t} href={enlace({ tipo: t, quitar: "" })} className={chip(t === tipo)}>
            {NOMBRE_TIPO[t]}
          </Link>
        ))}
        <span className="mx-1 self-center text-[var(--linea)]">|</span>
        {(["es", "gl"] as Idioma[]).map((l) => (
          <Link key={l} href={enlace({ lang: l })} className={chip(l === lang)}>
            {l === "es" ? "Castellano" : "Galego"}
          </Link>
        ))}
      </div>
      <p className="mt-3 text-sm">
        {capitalizar(textoRango(desde, hasta, "es"))}: {lista.length} {lista.length === 1 ? "plan" : "planes"}
        {lista.length > MAX_PLANES && ` (caben ${MAX_PLANES}: entran primero los promocionados y los destacados)`}.
      </p>

      {dentro.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">No hay planes publicados en estas fechas.</p>
      ) : (
        <>
          {/* La clave cambia con el tipo, el idioma y los planes: así el texto (que se puede editar) se rehace en gallego, etc. */}
          <Publicar key={base.toString()} imagenes={imagenes} texto={texto} />
          <h2 className="mt-8 font-display text-xl">Planes del carrusel ({dentro.length})</h2>
          <Lista planes={dentro} hoy={hoy} lang={lang} accion={(p) => ({ texto: "Quitar", href: enlace({ quitar: [...quitar, p.e.slug].join(",") }) })} />
        </>
      )}
      {fuera.length > 0 && (
        <>
          <h2 className="mt-8 font-display text-xl">Fuera del carrusel ({fuera.length})</h2>
          <p className="text-sm text-[var(--gris)]">Quitados por ti o que no caben. Para meter uno que no cabe, quita otro.</p>
          <Lista
            planes={fuera}
            hoy={hoy}
            lang={lang}
            accion={(p) => (quitar.includes(p.e.slug) ? { texto: "Volver a poner", href: enlace({ quitar: quitar.filter((s) => s !== p.e.slug).join(",") }) } : null)}
          />
        </>
      )}
    </>
  );
}

function Lista({ planes, hoy, lang, accion }: { planes: Plan[]; hoy: string; lang: Idioma; accion: (p: Plan) => { texto: string; href: string } | null }) {
  return (
    <ul className="mt-3 divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
      {planes.map((p) => {
        const r = realce(p.e, hoy);
        const a = accion(p);
        return (
          <li key={p.e.slug} className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {tituloEn(p.e, lang)}
                {r && <span className="ml-2 rounded-full bg-[var(--arena)] px-2 py-0.5 text-[11px]">{r === "promocionado" ? "Promocionado" : "★ Destacado"}</span>}
              </p>
              <p className="truncate text-[var(--gris)]">
                {capitalizar(diaCorto(p.dia, "es"))}
                {hora(primerInicio(p.e)) && ` · ${hora(primerInicio(p.e))}`} · {p.e.concello} · {usarCartel(p.e) ? "con su cartel" : "ilustración (cartel sin permiso o sin cartel)"}
              </p>
            </div>
            <Link href={`/evento/${p.e.slug}`} target="_blank" className="shrink-0 text-[var(--gris)] underline">
              Ver
            </Link>
            {a && (
              <Link href={a.href} scroll={false} className="shrink-0 font-medium text-[var(--mar)] underline">
                {a.texto}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
