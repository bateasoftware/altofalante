import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { almacenDisponible } from "@/lib/almacen";
import { exigirAdmin } from "@/lib/admin/sesion";
import { capitalizar, fechaHoraGalicia, sumarDias } from "@/lib/fechas";
import { diaCorto } from "@/lib/instagram";
import {
  IDS_TAREAS,
  leerConexiones,
  leerConfig,
  leerHistorial,
  NOMBRE_RED,
  planDelDia,
  redActiva,
  redesConectadas,
  REDES,
  TAREAS,
  tareaActiva,
} from "@/lib/redes/estado";
import { conectarMetaAccion, desconectarRed, guardarAjustesRedes } from "./acciones";

export default function Redes({ searchParams }: PageProps<"/admin/redes">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Cargando…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

const PERMISOS_META = "pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_content_publish, business_management";
const caja = "mt-4 rounded-2xl border border-[var(--linea)] bg-white p-5";
const boton = "rounded-full border border-[var(--tinta)] bg-[var(--tinta)] px-4 py-1.5 text-sm text-white";
const botonSuave = "rounded-full border border-[var(--linea)] bg-white px-3 py-1 text-sm hover:border-[var(--tinta)]";
const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" });

async function Contenido({ searchParams }: Pick<PageProps<"/admin/redes">, "searchParams">) {
  await exigirAdmin();
  await connection();
  if (!almacenDisponible()) return <p className="mt-6">Falta configurar la base de datos (ver docs/pendientes-juan.md).</p>;
  const sp = await searchParams;
  const [config, cx, historial] = await Promise.all([leerConfig(), leerConexiones(), leerHistorial()]);
  const conectadas = redesConectadas(cx);
  const hoy = fechaHoraGalicia().slice(0, 10);
  const proximos = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i)).map((d) => ({
    dia: d,
    plan: planDelDia(d, { ...config, activo: true, pausaHasta: undefined }, Object.fromEntries(REDES.map((r) => [r, true]))),
  }));
  const env = {
    Meta: !!process.env.META_APP_ID && !!process.env.META_APP_SECRET,
    Google: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
    TikTok: !!process.env.TIKTOK_CLIENT_KEY && !!process.env.TIKTOK_CLIENT_SECRET,
    "Firma de imágenes": !!process.env.REDES_FIRMA,
  };
  const error = typeof sp.error === "string" ? sp.error : "";
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const pausado = config.pausaHasta && hoy <= config.pausaHasta;

  return (
    <div>
      <h1 className="font-display text-3xl">Publicación automática en redes</h1>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Cada día a las 10:00 se publica solo lo que toque (las mismas imágenes, textos y vídeos que en{" "}
        <Link href="/admin/instagram" className="underline">
          📸 Instagram
        </Link>
        ). Instagram y Facebook salen publicados; YouTube, como Short; TikTok llega a tus borradores para que le pongas un sonido y lo publiques. Paso a paso en el{" "}
        <Link href="/admin/manual#redes" className="underline">
          manual
        </Link>
        .
      </p>
      {error && <p className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">⚠️ {error}</p>}
      {ok && <p className="mt-4 rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800">✓ Guardado.</p>}

      <section className={caja}>
        <h2 className="font-display text-xl">
          Estado: {!config.activo ? "⏸️ apagado" : pausado ? `⏸️ en pausa hasta el ${diaCorto(config.pausaHasta!, "es")}` : "▶️ publicando"}
        </h2>
        <form action={guardarAjustesRedes} className="mt-3 space-y-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="activo" defaultChecked={config.activo} /> Publicar automáticamente
          </label>
          <label className="flex flex-wrap items-center gap-2">
            Pausa hasta el (incluido)
            <input type="date" name="pausaHasta" defaultValue={config.pausaHasta ?? ""} min={hoy} className="rounded-lg border border-[var(--linea)] px-2 py-1" />
            <span className="text-xs text-[var(--gris)]">vacío = sin pausa</span>
          </label>
          <label className="flex items-center gap-2">
            Idioma
            <select name="lang" defaultValue={config.lang} className="rounded-lg border border-[var(--linea)] px-2 py-1">
              <option value="gl">Galego</option>
              <option value="es">Castellano</option>
            </select>
          </label>
          <fieldset>
            <legend className="font-semibold">Qué se publica</legend>
            {IDS_TAREAS.map((t) => (
              <label key={t} className="mt-1 flex items-center gap-2">
                <input type="checkbox" name={`tarea-${t}`} defaultChecked={tareaActiva(config, t)} /> {TAREAS[t].nombre}
                <span className="text-xs text-[var(--gris)]">→ {TAREAS[t].redes.map((r) => NOMBRE_RED[r]).join(", ")}</span>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="font-semibold">En qué redes</legend>
            {REDES.map((r) => (
              <label key={r} className="mr-4 inline-flex items-center gap-2">
                <input type="checkbox" name={`red-${r}`} defaultChecked={redActiva(config, r)} /> {NOMBRE_RED[r]}
                {!conectadas[r] && <span className="text-xs text-[var(--gris)]">(sin conectar)</span>}
              </label>
            ))}
          </fieldset>
          <button className={boton}>Guardar</button>
        </form>
      </section>

      <section className={caja}>
        <h2 className="font-display text-xl">Cuentas</h2>
        <p className="mt-1 text-xs text-[var(--gris)]">
          Claves en Vercel: {Object.entries(env).map(([k, v]) => `${v ? "✓" : "✗"} ${k}`).join(" · ")}
        </p>

        <div className="mt-4 border-t border-[var(--linea)] pt-4">
          <h3 className="font-semibold">Instagram y Facebook</h3>
          {cx.meta ? (
            <Conectada texto={`@${cx.meta.igUsuario} y la página «${cx.meta.paginaNombre}», desde el ${fechaHora(cx.meta.desde)}`} red="meta" />
          ) : (
            <form action={conectarMetaAccion} className="mt-2 space-y-2 text-sm">
              <ol className="list-decimal space-y-1 pl-5 text-[var(--gris)]">
                <li>
                  Abre el{" "}
                  <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener" className="underline">
                    Explorador de la Graph API
                  </a>{" "}
                  y elige tu app (altofalante) arriba a la derecha.
                </li>
                <li>En «Usuario o página», «Obtener token de acceso de usuario».</li>
                <li>
                  En «Permisos» añade: <code className="text-xs">{PERMISOS_META}</code>.
                </li>
                <li>«Generate Access Token», acepta con tu Facebook (elige la página de altofalante y la cuenta de Instagram) y copia el token.</li>
              </ol>
              <textarea name="token" rows={2} required placeholder="Pega aquí el token (empieza por EAA…)" className="w-full rounded-lg border border-[var(--linea)] p-2 font-mono text-xs" />
              <button className={boton}>Conectar</button>
              <p className="text-xs text-[var(--gris)]">Se cambia por el token de la página, que no caduca. El que pegas no se guarda.</p>
            </form>
          )}
        </div>

        <div className="mt-4 border-t border-[var(--linea)] pt-4">
          <h3 className="font-semibold">YouTube</h3>
          {cx.youtube ? (
            <Conectada texto={`Canal «${cx.youtube.canal}», desde el ${fechaHora(cx.youtube.desde)}`} red="youtube" />
          ) : (
            <form action="/admin/redes/youtube" className="mt-2">
              <button className={boton}>Conectar YouTube</button>
            </form>
          )}
        </div>

        <div className="mt-4 border-t border-[var(--linea)] pt-4">
          <h3 className="font-semibold">TikTok</h3>
          {cx.tiktok ? (
            <Conectada
              texto={`${cx.tiktok.usuario || "Cuenta"} desde el ${fechaHora(cx.tiktok.desde)}${conectadas.tiktok ? "" : " · ⚠️ caducó: vuelve a conectar"}`}
              red="tiktok"
            />
          ) : (
            <form action="/admin/redes/tiktok" className="mt-2">
              <button className={boton}>Conectar TikTok</button>
            </form>
          )}
        </div>
      </section>

      <section className={caja}>
        <h2 className="font-display text-xl">Próximos 7 días</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {proximos.map(({ dia, plan }) => (
            <li key={dia}>
              <span className="font-semibold">{dia === hoy ? "Hoy" : capitalizar(diaCorto(dia, "es"))}:</span>{" "}
              {plan.length
                ? plan.map(({ tarea, redes }, i) => (
                    <span key={tarea}>
                      {i > 0 && " · "}
                      <Link href={`/admin/instagram?tipo=${TAREAS[tarea].tipo}&lang=${config.lang}${dia === hoy ? "" : `&dia=${dia}`}`} className="underline">
                        {TAREAS[tarea].nombre}
                      </Link>{" "}
                      <span className="text-[var(--gris)]">({redes.map((r) => NOMBRE_RED[r] + (conectadas[r] ? "" : " sin conectar")).join(", ")})</span>
                    </span>
                  ))
                : "nada"}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[var(--gris)]">
          El enlace abre la vista previa. Para publicar algo ya, sin esperar a las 10:00: en GitHub, Actions → «Publicar en redes» → «Run workflow» (puedes elegir la tarea).
        </p>
      </section>

      <section className={caja}>
        <h2 className="font-display text-xl">Lo publicado</h2>
        {historial.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--gris)]">Todavía nada.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {historial.slice(0, 60).map((a, i) => (
              <li key={`${a.hora}-${i}`}>
                {a.ok ? "✓" : "✗"} <span className="text-[var(--gris)]">{fechaHora(a.hora)}</span> · {TAREAS[a.tarea as keyof typeof TAREAS]?.nombre ?? a.tarea} ·{" "}
                {NOMBRE_RED[a.red as keyof typeof NOMBRE_RED] ?? a.red}: {a.detalle}
                {a.enlace && (
                  <>
                    {" "}
                    <a href={a.enlace} target="_blank" rel="noopener" className="underline">
                      ver
                    </a>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Conectada({ texto, red }: { texto: string; red: "meta" | "youtube" | "tiktok" }) {
  return (
    <form action={desconectarRed} className="mt-2 flex flex-wrap items-center gap-3 text-sm">
      <span>✓ {texto}</span>
      <input type="hidden" name="red" value={red} />
      <button className={botonSuave}>Desconectar</button>
    </form>
  );
}
