import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Barras, Cifra, formato } from "@/components/Cifras";
import { exigirAdmin } from "@/lib/admin/sesion";
import { CATEGORIAS } from "@/lib/categorias";
import { concellos, organizadores, todosLosEventos } from "@/lib/eventos";
import { fechaCorta, fechaHoraGalicia } from "@/lib/fechas";
import { almacenMetricas } from "@/lib/metricas/almacen";
import { comparativaDestacados, ctr, desdeHace, evolucion, ranking, tokenInforme, totales, type Totales } from "@/lib/metricas/informes";
import { NOMBRE_TIPO, NOMBRE_USO, NOMBRE_VIA, ORIGENES, esOrigen, esVia, type Fila } from "@/lib/metricas/modelo";
import type { Categoria } from "@/lib/tipos";
import ControlNoContar from "./ControlNoContar";
import CopiarEnlace from "./CopiarEnlace";

export default function Estadisticas({ searchParams }: PageProps<"/admin/estadisticas">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Calculando…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

const PERIODOS = [
  ["7", "7 días"],
  ["30", "30 días"],
  ["90", "90 días"],
  ["365", "1 año"],
] as const;

async function Contenido({ searchParams }: Pick<PageProps<"/admin/estadisticas">, "searchParams">) {
  await exigirAdmin();
  await connection();
  const { p } = await searchParams;
  const dias = PERIODOS.some(([k]) => k === p) ? Number(p) : 30;
  const hoy = fechaHoraGalicia().slice(0, 10);
  const metricas = almacenMetricas();
  if (!metricas)
    return (
      <>
        <p className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          Las estadísticas se guardan en la base de datos (Turso o Supabase), y no está configurada. Sin ella no se registra nada.
        </p>
        <ControlNoContar />
      </>
    );
  let filas: Fila[] = [];
  let error: string | null = null;
  try {
    filas = await metricas.leer(desdeHace(hoy, dias));
  } catch (err) {
    error = (err as Error).message;
  }
  const desde = desdeHace(hoy, dias);
  const periodo = filas.filter((f) => f.dia >= desde);
  const t = totales(periodo);

  const eventos = new Map((await todosLosEventos()).map((e) => [e.slug, e]));
  const nombresConcello = new Map((await concellos()).map((c) => [c.slug, c.nombre]));
  const orgs = await organizadores();
  const nombresOrg = new Map(orgs.map((o) => [o.slug, o.nombre]));
  const topEventos = ranking(periodo, "evento").slice(0, 15);
  const porConcello = ranking(periodo, "concello");
  const porCategoria = ranking(periodo, "categoria");
  const porOrganizador = ranking(periodo, "organizador");
  const evo = evolucion(periodo, desde, hoy, "vista");
  const unidad = evo.porSemana ? "semana" : "día";
  const conDatos = evo.puntos.filter((p) => p.valor > 0);
  const mejor = conDatos.reduce<(typeof evo.puntos)[number] | null>((m, p) => (!m || p.valor > m.valor ? p : m), null);
  const media = evo.puntos.length ? Math.round((t.vista / evo.puntos.length) * 10) / 10 : 0;
  const { promocionado, destacado, normal } = comparativaDestacados(periodo);
  // Campañas (utm_*), desde dónde se abren las fichas y páginas de organizador
  const porCampana = ranking(periodo, "campana-pagina");
  const porVia = ranking(periodo, "via", "clic");
  const porPaginaOrg = ranking(periodo, "pagina-organizador");
  // Páginas vistas por sección e idioma, y lo que se usa (filtros, Apalpador). Se cuentan desde el 7/12/2026.
  const porSeccion = ranking(periodo, "pagina");
  const porIdioma = ranking(periodo, "idioma");
  const paginasVistas = porIdioma.reduce((n, r) => n + r.t.vista, 0);
  const porUso = ranking(periodo, "uso", "clic");
  // Llegadas desde fuera: por origen, y las fichas a las que más gente llegó directamente
  const porOrigen = ranking(periodo, "origen");
  const llegadasRedes = porOrigen.reduce((n, r) => n + r.t.vista, 0);
  const fichasDesdeRedes = [
    ...periodo
      .filter((f) => f.ambito === "origen-evento")
      .reduce((m, f) => m.set(f.clave.split("/")[1], (m.get(f.clave.split("/")[1]) ?? 0) + f.n), new Map<string, number>()),
  ]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  return (
    <>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl">Estadísticas</h1>
        <div className="flex gap-1 text-sm">
          {PERIODOS.map(([k, nombre]) => (
            <Link
              key={k}
              href={`/admin/estadisticas?p=${k}`}
              className={`rounded-full border px-3 py-1 ${String(dias) === k ? "border-[var(--tinta)] bg-[var(--arena)] font-medium" : "border-[var(--linea)] bg-white"}`}
            >
              {nombre}
            </Link>
          ))}
        </div>
      </div>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Del {fechaCorta(desde)} al {fechaCorta(hoy)}. Métricas propias, sin cookies: no cuentan los bots ni tus visitas con el panel abierto. Las visitas a
        cada sección (portada, concellos, finde…) se cuentan desde el 7/12/2026; antes solo estaban en Vercel Analytics. Hasta el 1/12/2026 se
        contaban también tus propias visitas: las cifras de antes de esa fecha salen infladas.{" "}
        <Link href="/admin/manual#estadisticas" className="underline">
          Qué es cada cifra
        </Link>
      </p>
      <ControlNoContar />
      {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">No se han podido leer las métricas: {error}</p>}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cifra titulo={NOMBRE_TIPO.vista} valor={formato(t.vista)} ayuda="Veces que alguien abrió la página de un evento." />
        <Cifra titulo={NOMBRE_TIPO.impresion} valor={formato(t.impresion)} ayuda="Veces que una tarjeta se vio en pantalla (al menos la mitad, un segundo)." />
        <Cifra
          titulo={NOMBRE_TIPO.clic}
          valor={formato(t.clic)}
          nota={ctr(t) !== null ? `${String(ctr(t)).replace(".", ",")} % de las apariciones` : undefined}
          ayuda="Veces que pulsaron una tarjeta para abrir el evento."
        />
        <Cifra titulo="Acciones" valor={formato(t["como-llegar"] + t.calendario + t.inscripcion + t.compartir)} ayuda="Suma de las cuatro de abajo: lo que hace alguien que piensa ir." />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Cifra titulo={NOMBRE_TIPO["como-llegar"]} valor={formato(t["como-llegar"])} ayuda="Abrieron la ruta en Google Maps." />
        <Cifra titulo={NOMBRE_TIPO.calendario} valor={formato(t.calendario)} ayuda="Descargaron el evento para su calendario." />
        <Cifra titulo={NOMBRE_TIPO.inscripcion} valor={formato(t.inscripcion)} ayuda="Pulsaron el enlace de inscripción." />
        <Cifra titulo={NOMBRE_TIPO.compartir} valor={formato(t.compartir)} ayuda="Usaron el botón Compartir de la ficha." />
        <Cifra titulo="Imagen para historias" valor={formato(t.imagen)} ayuda="Bajaron o compartieron la imagen vertical de la ficha para subirla a sus historias." />
      </div>

      <section className="mt-8">
        <h2 className="font-display text-xl">Visitas a fichas por {unidad}</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          {t.vista ? (
            <>
              Media de {String(media).replace(".", ",")} al {unidad}
              {mejor && (
                <>
                  {" "}· mejor {unidad}: {evo.porSemana ? `la del ${fechaCorta(mejor.clave)}` : fechaCorta(mejor.clave)} ({formato(mejor.valor)})
                </>
              )}
              . La última barra, más clara, es {evo.porSemana ? "esta semana" : "hoy"}, aún sin terminar.
            </>
          ) : (
            "Todavía no hay visitas en este periodo."
          )}
        </p>
        <div className="mt-3 rounded-2xl border border-[var(--linea)] bg-white p-4">
          <Barras
            etiqueta={`Visitas a fichas por ${unidad}`}
            parcial
            datos={evo.puntos.map((p) => ({ clave: p.clave, valor: p.valor, nombre: fechaCorta(p.clave) }))}
          />
        </div>
      </section>

      <section className="mt-8" id="redes">
        <h2 className="font-display text-xl">De dónde llegan</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          Personas que entraron en la web desde fuera: Instagram, Facebook, buscadores, correos de campaña u otras webs. Las historias y el enlace de la bio se
          distinguen por la marca que pone el panel de Instagram (<code>?de=ig-historia</code>, <code>?de=ig-bio</code>); los correos, por{" "}
          <code>utm_source=email</code>. Quien escribe la dirección o llega desde WhatsApp no deja rastro y no sale aquí.
        </p>
        {!llegadasRedes ? (
          <p className="mt-2 text-sm text-[var(--gris)]">Sin llegadas todavía en este periodo.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ul className="divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white text-sm">
              {porOrigen.map((r) => (
                <li key={r.clave} className="flex justify-between gap-3 px-3 py-2">
                  <span>{esOrigen(r.clave) ? ORIGENES[r.clave] : r.clave}</span>
                  <span className="font-medium tabular-nums">{formato(r.t.vista)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-3 px-3 py-2 font-medium">
                <span>Total</span>
                <span className="tabular-nums">{formato(llegadasRedes)}</span>
              </li>
            </ul>
            <div className="rounded-2xl border border-[var(--linea)] bg-white text-sm">
              <p className="px-3 pt-2 text-xs text-[var(--gris)]">Fichas a las que llegaron directamente</p>
              <ul className="divide-y divide-[var(--linea)]">
                {fichasDesdeRedes.length ? (
                  fichasDesdeRedes.map(([slug, n]) => (
                    <li key={slug} className="flex justify-between gap-3 px-3 py-2">
                      <span className="truncate">{eventos.get(slug)?.titulo ?? slug}</span>
                      <span className="font-medium tabular-nums">{formato(n)}</span>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-2 text-[var(--gris)]">Todas llegaron a otras páginas (portada, finde…).</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </section>

      <section className="mt-8" id="paginas">
        <h2 className="font-display text-xl">Qué se mira en la web</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          {paginasVistas ? `${formato(paginasVistas)} páginas vistas en el periodo. ` : ""}Por sección (sin guardar la dirección exacta), por idioma y qué se usa: filtros de la agenda y botones del Apalpador.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Cuenta titulo="Secciones" ayuda="Páginas vistas de cada sección; «evento» son todas las fichas juntas." filas={porSeccion.map((r) => ({ clave: r.clave, nombre: r.clave, n: r.t.vista }))} />
          <Cuenta
            titulo="Idioma"
            ayuda="Páginas vistas en castellano y en gallego (/gl)."
            filas={porIdioma.map((r) => ({ clave: r.clave, nombre: r.clave === "gl" ? "Gallego" : "Castellano", n: r.t.vista }))}
          />
          <Cuenta
            titulo="Qué usan"
            ayuda="Filtros de la agenda (con el valor elegido) y botones del Apalpador."
            filas={porUso.map((r) => {
              const [a, b, ...resto] = r.clave.split(":");
              return { clave: r.clave, nombre: [NOMBRE_USO[`${a}:${b}`] ?? `${a}:${b}`, ...resto].join(" → "), n: r.t.clic };
            })}
          />
        </div>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-3">
        <Cuenta
          titulo="Campañas (utm)"
          ayuda="Llegadas con enlaces marcados con utm_*, por campaña y página."
          filas={porCampana.map((r) => {
            const [campana, pagina] = r.clave.split("|");
            return { clave: r.clave, nombre: `${campana.split("/").filter(Boolean).at(-1) ?? campana} → ${pagina}`, n: r.t.vista };
          })}
        />
        <Cuenta
          titulo="Desde dónde abren las fichas"
          ayuda="Clics que abrieron una ficha desde la lista, el mapa o el calendario."
          filas={porVia.map((r) => ({ clave: r.clave, nombre: esVia(r.clave) ? NOMBRE_VIA[r.clave] : r.clave, n: r.t.clic }))}
        />
        <Cuenta
          titulo="Páginas de organizador"
          ayuda="Visitas a cada página de organizador (entre paréntesis, clics en su web o redes)."
          filas={porPaginaOrg.map((r) => ({ clave: r.clave, nombre: `${nombresOrg.get(r.clave) ?? r.clave}${r.t.clic ? ` (${formato(r.t.clic)} a su web)` : ""}`, n: r.t.vista }))}
        />
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl">Descargar los datos</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          En CSV, se abre con Excel, Numbers o Google Sheets. Son las cifras del periodo elegido arriba. Puedes pasárselos a Claude para analizarlos.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <a href={`/admin/estadisticas/csv?p=${dias}&formato=eventos`} className="rounded-full bg-[var(--tinta)] px-4 py-2 font-medium text-white">
            ⬇️ Por evento (una fila cada uno)
          </a>
          <a href={`/admin/estadisticas/csv?p=${dias}&formato=diario`} className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 font-medium">
            ⬇️ Todo, día a día
          </a>
        </div>
      </section>

      <Tabla
        titulo="Eventos más vistos"
        filas={topEventos.map((r) => ({ clave: r.clave, nombre: eventos.get(r.clave)?.titulo ?? `${r.clave} (ya no publicado)`, enlace: eventos.has(r.clave) ? `/evento/${r.clave}` : undefined, t: r.t }))}
      />
      <Tabla titulo="Por concello" filas={porConcello.map((r) => ({ clave: r.clave, nombre: nombresConcello.get(r.clave) ?? r.clave, t: r.t }))} />
      <Tabla titulo="Por categoría" filas={porCategoria.map((r) => ({ clave: r.clave, nombre: CATEGORIAS[r.clave as Categoria]?.nombre ?? r.clave, t: r.t }))} />

      <section className="mt-8">
        <h2 className="font-display text-xl">Promocionados y destacados frente a normales</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">Para vender promociones: cuánto más se ven y se pulsan. «Promocionados» son los de pago; «Destacados», los que elegimos nosotros. El porcentaje de clics sale a partir de 50 apariciones.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--linea)] bg-white">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--gris)]">
              <tr>
                <th className="px-3 py-2 font-medium"></th>
                <th className="px-3 py-2 text-right font-medium">Apariciones</th>
                <th className="px-3 py-2 text-right font-medium">Clics</th>
                <th className="px-3 py-2 text-right font-medium">% clics</th>
                <th className="px-3 py-2 text-right font-medium">Visitas</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Promocionados", promocionado],
                  ["Destacados", destacado],
                  ["Normales", normal],
                ] as [string, Totales][]
              ).map(([n, x]) => (
                <tr key={n} className="border-t border-[var(--linea)]">
                  <td className="px-3 py-2">{n}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.impresion)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.clic)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ctr(x) ?? "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.vista)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl">Informes para organizadores</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          Cada organizador tiene un enlace secreto (sin contraseña, no aparece en buscadores). De momento solo ve el total de visitas del mes a sus
          eventos y «Informe completo próximamente»; el informe completo y el CSV solo los ves tú, con la sesión del panel abierta. No lo uses como ejemplo
          público ni lo pongas en correos de captación.
        </p>
        <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
          {orgs
            .map((o) => ({ ...o, t: porOrganizador.find((r) => r.clave === o.slug)?.t }))
            .sort((a, b) => (b.t?.vista ?? 0) - (a.t?.vista ?? 0) || a.nombre.localeCompare(b.nombre))
            .map((o) => (
              <li key={o.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--linea)] bg-white p-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{nombresOrg.get(o.slug)}</span>
                  <span className="text-xs text-[var(--gris)]">
                    {o.total} {o.total === 1 ? "evento" : "eventos"} · {formato(o.t?.vista ?? 0)} visitas en el periodo
                  </span>
                </span>
                <span className="flex gap-2">
                  <Link href={`/informe/${o.slug}/${tokenInforme(o.slug)}`} target="_blank" className="rounded-full border border-[var(--linea)] px-3 py-1 hover:border-[var(--tinta)]">
                    Ver
                  </Link>
                  <a href={`/informe/${o.slug}/${tokenInforme(o.slug)}/csv`} className="rounded-full border border-[var(--linea)] px-3 py-1 hover:border-[var(--tinta)]">
                    CSV
                  </a>
                  <CopiarEnlace ruta={`/informe/${o.slug}/${tokenInforme(o.slug)}`} />
                </span>
              </li>
            ))}
        </ul>
      </section>
    </>
  );
}

function Cuenta({ titulo, ayuda, filas }: { titulo: string; ayuda: string; filas: { clave: string; nombre: string; n: number }[] }) {
  return (
    <div className="rounded-2xl border border-[var(--linea)] bg-white text-sm">
      <p className="px-3 pt-2 font-medium">{titulo}</p>
      <p className="px-3 text-xs text-[var(--gris)]">{ayuda}</p>
      <ul className="mt-1 divide-y divide-[var(--linea)]">
        {filas.length ? (
          filas.slice(0, 10).map((f) => (
            <li key={f.clave} className="flex justify-between gap-3 px-3 py-2">
              <span className="truncate">{f.nombre}</span>
              <span className="font-medium tabular-nums">{formato(f.n)}</span>
            </li>
          ))
        ) : (
          <li className="px-3 py-2 text-[var(--gris)]">Sin datos en este periodo.</li>
        )}
      </ul>
    </div>
  );
}

function Tabla({ titulo, filas }: { titulo: string; filas: { clave: string; nombre: string; enlace?: string; t: Totales }[] }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl">{titulo}</h2>
      {!filas.length ? (
        <p className="mt-2 text-sm text-[var(--gris)]">Sin datos todavía en este periodo.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--linea)] bg-white">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--gris)]">
              <tr>
                <th className="px-3 py-2 font-medium"></th>
                <th className="px-3 py-2 text-right font-medium">Visitas</th>
                <th className="px-3 py-2 text-right font-medium">Apariciones</th>
                <th className="px-3 py-2 text-right font-medium" title="Cómo llegar">🧭</th>
                <th className="px-3 py-2 text-right font-medium" title="Calendario">📅</th>
                <th className="px-3 py-2 text-right font-medium" title="Inscripción">✍️</th>
                <th className="px-3 py-2 text-right font-medium" title="Compartir">↗</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.clave} className="border-t border-[var(--linea)]">
                  <td className="max-w-[16rem] truncate px-3 py-2">
                    {f.enlace ? (
                      <Link href={f.enlace} target="_blank" className="hover:underline">
                        {f.nombre}
                      </Link>
                    ) : (
                      f.nombre
                    )}
                  </td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{formato(f.t.vista)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(f.t.impresion)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(f.t["como-llegar"])}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(f.t.calendario)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(f.t.inscripcion)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(f.t.compartir)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
