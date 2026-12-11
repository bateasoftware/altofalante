import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { exigirAdmin } from "@/lib/admin/sesion";
import { cuentaApalpador } from "@/lib/apalpador";
import { todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaHoraGalicia, hora, primerInicio, rangoFinde, sumarDias } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import {
  admiteRango,
  candidatos,
  CUENTA_INSTAGRAM,
  diaCorto,
  elegir,
  enlaceConOrigen,
  guionMarca,
  guionPlanes,
  esHistoria,
  leerFiltro,
  leerRango,
  MAX_DIAS_RANGO,
  MAX_HISTORIAS,
  MAX_PLANES,
  pasaFiltro,
  rangoPublicacion,
  textoHistorias,
  textoSticker,
  TEXTO_STICKER_PORTADA,
  textoPublicacion,
  textoRango,
  TIPOS_PUBLICACION,
  URL_INSTAGRAM,
  usarCartel,
  type Filtro,
  type Plan,
  type TipoPublicacion,
} from "@/lib/instagram";
import { slugConcello } from "@/lib/slug";
import CopiarSticker from "./CopiarSticker";
import { realce } from "@/lib/realce";
import Publicar from "./Publicar";
import UnPlan from "./UnPlan";
import Video from "./Video";

export default function Instagram({ searchParams }: PageProps<"/admin/instagram">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Preparando la publicación…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

const NOMBRE_TIPO: Record<TipoPublicacion, string> = { finde: "Plan de finde", semana: "Próximos 7 días", inscripciones: "Inscripciones que cierran", hoy: "Historias del día" };
const NOMBRE_FILTRO: Record<string, string> = { "": "Todo", ninos: "Con niños", gratis: "Gratis", navidad: "Navidad" };

async function Contenido({ searchParams }: Pick<PageProps<"/admin/instagram">, "searchParams">) {
  await exigirAdmin();
  await connection();
  const sp = await searchParams;
  const uno = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const unPlan = uno("tipo") === "uno";
  const tipo: TipoPublicacion = (TIPOS_PUBLICACION as string[]).includes(uno("tipo")) ? (uno("tipo") as TipoPublicacion) : "finde";
  const lang: Idioma = esIdioma(uno("lang")) ? (uno("lang") as Idioma) : "es";
  const quitar = uno("quitar").split(",").filter(Boolean);
  const filtro: Filtro = tipo === "inscripciones" ? "" : leerFiltro(uno("filtro"));
  // El día para el que se prepara: hoy o uno de los próximos 6, para dejarlo programado la víspera
  const hoyReal = fechaHoraGalicia().slice(0, 10);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoyReal, i));
  const hoy = dias.includes(uno("dia")) ? uno("dia") : hoyReal;
  // Días elegidos a mano (solo sábado y domingo, de sábado a lunes si hay puente…)
  const rango = admiteRango(tipo) ? leerRango(uno("desde"), uno("hasta"), hoy) : undefined;
  const historia = esHistoria(tipo);
  const max = historia ? MAX_HISTORIAS : MAX_PLANES;

  const todos = await todosLosEventos();
  const sinFiltro = candidatos(todos, tipo, hoy, "", rango);
  const lista = sinFiltro.filter((p) => pasaFiltro(p.e, filtro));
  const { dentro, fuera } = elegir(lista, hoy, quitar, max);
  // Concellos con algún plan en estas fechas, de más a menos planes
  const porConcello = new Map<string, { nombre: string; n: number }>();
  for (const p of sinFiltro) {
    const c = slugConcello(p.e.concello);
    porConcello.set(c, { nombre: p.e.concello, n: (porConcello.get(c)?.n ?? 0) + 1 });
  }
  const concellos = [...porConcello].sort((a, b) => b[1].n - a[1].n || a[1].nombre.localeCompare(b[1].nombre));
  const nombreConcello = filtro.startsWith("c:") ? porConcello.get(filtro.slice(2))?.nombre : undefined;
  const texto = historia ? textoHistorias({ lang, dentro }) : textoPublicacion({ tipo, lang, hoy, dentro, total: lista.length, filtro, nombreConcello, rango });
  const [desde, hasta] = rangoPublicacion(tipo, hoy, rango);

  const enlace = (cambios: Record<string, string>) => {
    const p = new URLSearchParams({ tipo, lang, filtro, dia: hoy === hoyReal ? "" : hoy, desde: rango?.[0] ?? "", hasta: rango?.[1] ?? "", quitar: quitar.join(","), ...cambios });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/admin/instagram?${p}`;
  };
  const base = new URLSearchParams({ tipo, lang, hoy, filtro, slugs: dentro.map((p) => p.e.slug).join(",") });
  if (!filtro) base.delete("filtro");
  if (rango) {
    base.set("desde", rango[0]);
    base.set("hasta", rango[1]);
  }
  const imagenes = Array.from({ length: dentro.length + (historia ? 1 : 2) }, (_, i) => ({
    url: `/admin/instagram/imagen?${base}&i=${i}`,
    nombre: `altofalante-${tipo}-${hoy}-${String(i + 1).padStart(2, "0")}.png`,
  }));
  const chip = (activo: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm ${activo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"}`;

  const chipsTipo = (
    <div className="mt-5 flex flex-wrap gap-2">
      {TIPOS_PUBLICACION.map((t) => (
        <Link key={t} href={enlace({ tipo: t, quitar: "", slug: "", colab: "", desde: "", hasta: "" })} className={chip(!unPlan && t === tipo)}>
          {NOMBRE_TIPO[t]}
        </Link>
      ))}
      <Link href={`/admin/instagram?tipo=uno&lang=${lang}`} className={chip(unPlan)}>
        ⭐ Un plan
      </Link>
      <span className="mx-1 self-center text-[var(--linea)]">|</span>
      {(["es", "gl"] as Idioma[]).map((l) => (
        <Link key={l} href={unPlan ? `/admin/instagram?${new URLSearchParams({ tipo: "uno", lang: l, slug: uno("slug"), colab: uno("colab") })}` : enlace({ lang: l })} className={chip(l === lang)}>
          {l === "es" ? "Castellano" : "Galego"}
        </Link>
      ))}
    </div>
  );
  const cabecera = (
    <>
      <h1 className="font-display text-3xl">Instagram</h1>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Carrusel y texto listos para{" "}
        <a href={URL_INSTAGRAM} target="_blank" rel="noopener" className="underline">
          @{CUENTA_INSTAGRAM}
        </a>
        . Descarga las imágenes (o compártelas desde el móvil), copia el texto y publícalo desde la app. Paso a paso y calendario de la semana en el{" "}
        <Link href="/admin/manual#instagram" className="underline">
          manual
        </Link>
        .
      </p>
    </>
  );
  if (unPlan)
    return (
      <>
        {cabecera}
        <UnPlan todos={todos} hoy={hoyReal} lang={lang} slug={uno("slug")} colab={typeof sp.colab === "string" ? sp.colab : null} chips={chipsTipo} />
      </>
    );

  return (
    <>
      <h1 className="font-display text-3xl">Instagram</h1>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Carrusel y texto listos para{" "}
        <a href={URL_INSTAGRAM} target="_blank" rel="noopener" className="underline">
          @{CUENTA_INSTAGRAM}
        </a>
        . Descarga las imágenes (o compártelas desde el móvil), copia el texto y publícalo desde la app. Paso a paso y calendario de la semana en el{" "}
        <Link href="/admin/manual#instagram" className="underline">
          manual
        </Link>
        .
      </p>

      {chipsTipo}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-sm text-[var(--gris)]">Para el</span>
        {dias.map((d, i) => (
          <Link key={d} href={enlace({ dia: d === hoyReal ? "" : d, quitar: "", desde: "", hasta: "" })} className={chip(d === hoy)}>
            {i === 0 ? "Hoy" : i === 1 ? "Mañana" : capitalizar(diaCorto(d, "es"))}
          </Link>
        ))}
      </div>
      {admiteRango(tipo) && <ElegirDias hoy={hoy} desde={desde} hasta={hasta} elegido={!!rango} enlace={enlace} chip={chip} />}
      {tipo !== "inscripciones" && (
        <div className="mt-2 flex flex-wrap gap-2">
          {(["", "ninos", "gratis", "navidad"] as Filtro[]).map((f) => (
            <Link key={f || "todo"} href={enlace({ filtro: f, quitar: "" })} className={chip(f === filtro)}>
              {NOMBRE_FILTRO[f]}
            </Link>
          ))}
          <span className="mx-1 self-center text-[var(--linea)]">|</span>
          {concellos.map(([slug, c]) => (
            <Link key={slug} href={enlace({ filtro: `c:${slug}`, quitar: "" })} className={chip(filtro === `c:${slug}`)}>
              {c.nombre} <span className="text-xs opacity-70">{c.n}</span>
            </Link>
          ))}
        </div>
      )}
      {cuentaApalpador(hoy) && <HistoriaApalpador dia={hoy} lang={lang} />}

      <p className="mt-3 text-sm">
        {capitalizar(textoRango(desde, hasta, "es"))}: {lista.length} {lista.length === 1 ? "plan" : "planes"}
        {lista.length > max && ` (caben ${max}: entran primero los promocionados y los destacados)`}.
        {hoy !== hoyReal && ` Preparado para el ${diaCorto(hoy, "es")}: prográmalo para ese día.`}
        {admiteRango(tipo) && uno("desde") && !rango && ` Esos días no valen (de ${diaCorto(hoy, "es")} en adelante, el segundo después del primero y como mucho ${MAX_DIAS_RANGO}): van los de siempre.`}
        {historia
          ? " Una historia por imagen. En cada una, sticker «Enlace»: abajo, con el mismo número, «Copiar enlace» y «Copiar texto» (para «Personalizar texto del sticker»)."
          : ` Enlace de la bio (siempre el mismo): ${enlaceConOrigen("/", "ig-bio")} · en TikTok: ${enlaceConOrigen("/", "tt-bio")}`}
      </p>

      {dentro.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-[var(--linea)] p-6 text-[var(--gris)]">No hay planes publicados en estas fechas.</p>
      ) : (
        <>
          {/* La clave cambia con el tipo, el idioma y los planes: así el texto (que se puede editar) se rehace en gallego, etc. */}
          <Publicar key={base.toString()} imagenes={imagenes} texto={texto} historia={historia} />
          <h2 className="mt-8 font-display text-xl">🎬 Vídeo para TikTok, Reels y Shorts</h2>
          <p className="mt-1 text-sm text-[var(--gris)]">Los mismos planes animados (como mucho los 8 primeros, para que no pase de medio minuto).</p>
          <div className="mt-3">
            <Video guion={guionPlanes({ tipo, lang, hoy, dentro, filtro, nombreConcello, rango })} nombre={`altofalante-${tipo}-${desde}-${lang}`} />
          </div>
          <h2 className="mt-8 font-display text-xl">
            {historia ? "Planes de las historias" : "Planes del carrusel"} ({dentro.length})
          </h2>
          <Lista
            planes={dentro}
            hoy={hoy}
            lang={lang}
            enlaceHistoria={historia}
            accion={(p) => ({ texto: "Quitar", href: enlace({ quitar: [...quitar, p.e.slug].join(",") }) })}
          />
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
      <details className="mt-10 rounded-2xl border border-[var(--linea)] bg-white p-4">
        <summary className="cursor-pointer font-medium">🎬 Cortinilla de altofalante (4 s)</summary>
        <p className="mt-1 text-sm text-[var(--gris)]">La «o» que fala con sus ondas, el nombre y el lema. Para el principio o el final de cualquier vídeo, o como primer vídeo del perfil.</p>
        <div className="mt-3">
          <Video guion={guionMarca(lang)} nombre={`altofalante-cortinilla-${lang}`} />
        </div>
      </details>
    </>
  );
}

/** En Navidad (1 dic–6 ene): una historia suelta de «Onde está o Apalpador?» con la cuenta atrás de ese día */
function HistoriaApalpador({ dia, lang }: { dia: string; lang: Idioma }) {
  const url = `/admin/instagram/apalpador?dia=${dia}`;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--linea)] bg-white p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada del panel, sin optimizar */}
      <img src={url} alt="Historia del Apalpador" width={90} height={160} className="rounded-lg" loading="lazy" />
      <div className="min-w-0 flex-1 basis-56 text-sm">
        <p className="font-medium">🌰 Historia del Apalpador ({diaCorto(dia, "es")})</p>
        <p className="text-[var(--gris)]">Mapa de la ruta, cuenta atrás hasta la noche del 24 y cuántos planes de Navidad hay. En gallego, como la página.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a href={url} download={`altofalante-apalpador-${dia}.jpg`} className="rounded-full border border-[var(--linea)] px-3 py-1.5 hover:border-[var(--tinta)]">
            ⬇️ Descargar
          </a>
          <CopiarSticker texto="Onde está o Apalpador?" url={enlaceConOrigen("/apalpador", "ig-historia", lang)} />
        </div>
      </div>
    </div>
  );
}

function Lista({
  planes,
  hoy,
  lang,
  accion,
  enlaceHistoria = false,
}: {
  planes: Plan[];
  hoy: string;
  lang: Idioma;
  accion: (p: Plan) => { texto: string; href: string } | null;
  enlaceHistoria?: boolean;
}) {
  return (
    <ul className="mt-3 divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
      {enlaceHistoria && (
        <li className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
          <span className="w-6 shrink-0 text-right font-display text-lg text-[var(--gris)]">1</span>
          <div className="min-w-0 flex-1 basis-56">
            <p className="truncate font-medium">Portada</p>
            <p className="truncate text-[var(--gris)]">Sticker: «{TEXTO_STICKER_PORTADA[lang]}» → la web</p>
          </div>
          <CopiarSticker texto={TEXTO_STICKER_PORTADA[lang]} url={enlaceConOrigen("/", "ig-historia", lang)} />
        </li>
      )}
      {planes.map((p, i) => {
        const r = realce(p.e, hoy);
        const a = accion(p);
        return (
          <li key={p.e.slug} className={`flex items-center gap-3 px-4 py-3 text-sm ${enlaceHistoria ? "flex-wrap" : ""}`}>
            {enlaceHistoria && <span className="w-6 shrink-0 text-right font-display text-lg text-[var(--gris)]">{i + 2}</span>}
            <div className={`min-w-0 flex-1 ${enlaceHistoria ? "basis-56" : ""}`}>
              <p className="truncate font-medium">
                {tituloEn(p.e, lang)}
                {r && <span className="ml-2 rounded-full bg-[var(--arena)] px-2 py-0.5 text-[11px]">{r === "promocionado" ? "Promocionado" : "★ Destacado"}</span>}
              </p>
              <p className="truncate text-[var(--gris)]">
                {capitalizar(diaCorto(p.dia, "es"))}
                {hora(primerInicio(p.e)) && ` · ${hora(primerInicio(p.e))}`} · {p.e.concello} · {usarCartel(p.e) ? "con su cartel" : "sin cartel: ilustración"}
              </p>
            </div>
            <Link href={`/evento/${p.e.slug}`} target="_blank" className="shrink-0 text-[var(--gris)] underline">
              Ver
            </Link>
            {enlaceHistoria && <CopiarSticker texto={textoSticker(tituloEn(p.e, lang))} url={enlaceConOrigen(`/evento/${p.e.slug}`, "ig-historia", lang)} />}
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

/** Días a mano: atajos para el finde (solo sábado y domingo, puentes) y un desde–hasta libre de hasta una semana */
function ElegirDias({
  hoy,
  desde,
  hasta,
  elegido,
  enlace,
  chip,
}: {
  hoy: string;
  desde: string;
  hasta: string;
  elegido: boolean;
  enlace: (cambios: Record<string, string>) => string;
  chip: (activo: boolean) => string;
}) {
  const [vie, dom] = rangoFinde(hoy);
  const sab = sumarDias(vie, 1);
  const atajos: [string, string, string][] = (
    [
      ["Sábado y domingo", sab, dom],
      ["Viernes a lunes", vie, sumarDias(dom, 1)],
      ["Sábado a lunes", sab, sumarDias(dom, 1)],
      ["Jueves a domingo", sumarDias(vie, -1), dom],
    ] as [string, string, string][]
  ).filter(([, d]) => d >= hoy);
  const opciones = Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i));
  const params = new URLSearchParams(enlace({}).split("?")[1]);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span className="text-sm text-[var(--gris)]">Días</span>
      <Link href={enlace({ desde: "", hasta: "", quitar: "" })} className={chip(!elegido)}>
        Los de siempre
      </Link>
      {atajos.map(([nombre, d, h]) => (
        <Link key={nombre} href={enlace({ desde: d, hasta: h, quitar: "" })} className={chip(elegido && d === desde && h === hasta)}>
          {nombre}
        </Link>
      ))}
      <form key={`${desde}-${hasta}`} action="/admin/instagram" className="flex flex-wrap items-center gap-1 text-sm">
        {[...params].filter(([k]) => !["desde", "hasta", "quitar"].includes(k)).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <select name="desde" defaultValue={desde} aria-label="Desde" className="rounded-lg border border-[var(--linea)] bg-white px-2 py-1">
          {opciones.map((d) => (
            <option key={d} value={d}>
              {capitalizar(diaCorto(d, "es"))}
            </option>
          ))}
        </select>
        <span>a</span>
        <select name="hasta" defaultValue={hasta} aria-label="Hasta" className="rounded-lg border border-[var(--linea)] bg-white px-2 py-1">
          {opciones.map((d) => (
            <option key={d} value={d}>
              {capitalizar(diaCorto(d, "es"))}
            </option>
          ))}
        </select>
        <button className="rounded-full border border-[var(--linea)] bg-white px-3 py-1 hover:border-[var(--tinta)]">Elegir</button>
        <span className="text-xs text-[var(--gris)]">(hasta {MAX_DIAS_RANGO} días)</span>
      </form>
    </div>
  );
}
