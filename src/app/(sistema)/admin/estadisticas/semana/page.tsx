import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { formato } from "@/components/Cifras";
import { exigirAdmin } from "@/lib/admin/sesion";
import { CATEGORIAS } from "@/lib/categorias";
import { concellos, todosLosEventos } from "@/lib/eventos";
import { fechaCorta, fechaHoraGalicia, sumarDias } from "@/lib/fechas";
import { almacenMetricas } from "@/lib/metricas/almacen";
import { ranking } from "@/lib/metricas/informes";
import { eventosEntre, informeSemanal, lunesDe, resumenSemana, SERIES, variacion, type Kpis, type Serie } from "@/lib/metricas/kpis";
import { ORIGENES, esOrigen, type Fila } from "@/lib/metricas/modelo";
import type { Categoria } from "@/lib/tipos";
import CopiarTexto from "./CopiarTexto";
import Imprimir from "./Imprimir";

export default function InformeSemana({ searchParams }: PageProps<"/admin/estadisticas/semana">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Calculando…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

const SEMANAS = 8;

async function Contenido({ searchParams }: Pick<PageProps<"/admin/estadisticas/semana">, "searchParams">) {
  await exigirAdmin();
  await connection();
  const { s } = await searchParams;
  const hoy = fechaHoraGalicia().slice(0, 10);
  const esta = lunesDe(hoy);
  // Por defecto, la última semana entera; con ?s=AAAA-MM-DD, la de ese día
  const lunes = typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? lunesDe(s > hoy ? hoy : s) : sumarDias(esta, -7);
  const domingo = sumarDias(lunes, 6);
  const enCurso = lunes === esta;

  const metricas = almacenMetricas();
  let filas: Fila[] = [];
  let error: string | null = null;
  try {
    filas = metricas ? await metricas.leer(sumarDias(lunes, -7 * (SEMANAS - 1))) : [];
  } catch (err) {
    error = (err as Error).message;
  }
  const inf = informeSemanal(filas, lunes, SEMANAS);
  const k = inf.actual;
  const a = inf.anterior;
  const deLaSemana = filas.filter((f) => f.dia >= lunes && f.dia <= domingo);

  const todos = await todosLosEventos();
  const eventos = new Map(todos.map((e) => [e.slug, e]));
  const oferta = eventosEntre(todos, lunes, domingo);
  const ofertaAntes = eventosEntre(todos, sumarDias(lunes, -7), sumarDias(lunes, -1));
  const concellosConPlanes = new Set(todos.filter((e) => eventosEntre([e], lunes, domingo)).map((e) => e.concello)).size;
  const nombresConcello = new Map((await concellos()).map((c) => [c.slug, c.nombre]));

  const topEventos = ranking(deLaSemana, "evento").filter((r) => r.t.vista > 0).slice(0, 8);
  const topConcellos = ranking(deLaSemana, "concello").filter((r) => r.t.vista > 0).slice(0, 6);
  const topCategorias = ranking(deLaSemana, "categoria").filter((r) => r.t.vista > 0).slice(0, 6);
  const origenes = ranking(deLaSemana, "origen").filter((r) => r.t.vista > 0);
  const secciones = ranking(deLaSemana, "pagina").filter((r) => r.t.vista > 0).slice(0, 6);

  const tarjetas: { clave: Serie | "ctr" | "tasa" | "oferta"; titulo: string; valor: string; antes: number | null; ahora: number | null; ayuda: string; serie?: number[] }[] = [
    { clave: "oferta", titulo: "Eventos en la agenda", valor: formato(oferta), ahora: oferta, antes: ofertaAntes, ayuda: `Con alguna sesión esta semana, en ${concellosConPlanes} concellos.` },
    ...(["paginas", "vistas", "apariciones", "acciones", "llegadas"] as Serie[]).map((x) => ({
      clave: x,
      titulo: SERIES[x].nombre,
      valor: formato(k[x]),
      ahora: k[x],
      antes: a[x],
      ayuda: SERIES[x].ayuda,
      serie: inf.tendencia.map((t) => t.k[x]),
    })),
    { clave: "ctr", titulo: "% de clics", valor: k.ctr === null ? "—" : `${String(k.ctr).replace(".", ",")} %`, ahora: k.ctr, antes: a.ctr, ayuda: "Clics ÷ apariciones: lo atractivas que resultan las tarjetas (desde 50 apariciones)." },
    { clave: "tasa", titulo: "Acciones por 100 visitas", valor: k.tasaAccion === null ? "—" : String(k.tasaAccion).replace(".", ","), ahora: k.tasaAccion, antes: a.tasaAccion, ayuda: "De cada 100 que abren una ficha, cuántos hacen algo (cómo llegar, calendario…)." },
  ];

  const resumen = resumenSemana({ desde: fechaCorta(lunes), hasta: fechaCorta(domingo), k, eventos: oferta, concellos: concellosConPlanes });

  return (
    <div className="informe-semana">
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/estadisticas" className="text-sm text-[var(--gris)] hover:underline print:hidden">
            ← Estadísticas
          </Link>
          <h1 className="font-display text-3xl">Informe semanal</h1>
          <p className="text-[var(--gris)]">
            Del lunes {fechaCorta(lunes)} al domingo {fechaCorta(domingo)}
            {enCurso && " · semana en curso, aún sin terminar"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-sm print:hidden">
          <Link href={`/admin/estadisticas/semana?s=${sumarDias(lunes, -7)}`} className="rounded-full border border-[var(--linea)] bg-white px-3 py-1">
            ← Anterior
          </Link>
          {lunes < esta && (
            <Link href={`/admin/estadisticas/semana?s=${sumarDias(lunes, 7)}`} className="rounded-full border border-[var(--linea)] bg-white px-3 py-1">
              Siguiente →
            </Link>
          )}
          <Imprimir />
        </div>
      </div>
      {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">No se han podido leer las métricas: {error}</p>}

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tarjetas.map((t) => {
          const v = t.ahora !== null && t.antes !== null ? variacion(t.ahora, t.antes) : null;
          return (
            <div key={t.clave} className="break-inside-avoid rounded-2xl border border-[var(--linea)] bg-white p-4">
              <p className="text-xs text-[var(--gris)]">{t.titulo}</p>
              <p className="mt-1 font-display text-2xl tabular-nums">{t.valor}</p>
              <p className={`text-[11px] font-medium ${v === null ? "text-[var(--gris)]" : v >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {v === null ? "sin semana anterior para comparar" : `${v >= 0 ? "▲" : "▼"} ${Math.abs(v)} % frente a la anterior`}
              </p>
              {t.serie && <Mini valores={t.serie} />}
              <p className="mt-1 text-[11px] leading-snug text-[var(--gris)]">{t.ayuda}</p>
            </div>
          );
        })}
      </section>

      <section className="mt-8 break-inside-avoid">
        <h2 className="font-display text-xl">Las últimas {SEMANAS} semanas</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">Cada fila es una semana, de lunes a domingo. La última es la de este informe.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--linea)] bg-white">
          <table className="w-full text-sm">
            <thead className="text-right text-xs text-[var(--gris)]">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Semana del</th>
                <th className="px-3 py-2 font-medium">Páginas</th>
                <th className="px-3 py-2 font-medium">Visitas a fichas</th>
                <th className="px-3 py-2 font-medium">Apariciones</th>
                <th className="px-3 py-2 font-medium">% clics</th>
                <th className="px-3 py-2 font-medium">Acciones</th>
                <th className="px-3 py-2 font-medium">Desde fuera</th>
                <th className="px-3 py-2 font-medium">% gallego</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {inf.tendencia.map((t) => (
                <tr key={t.lunes} className={`border-t border-[var(--linea)] text-right ${t.lunes === lunes ? "bg-[var(--arena)] font-medium" : ""}`}>
                  <td className="px-3 py-2 text-left">
                    <Link href={`/admin/estadisticas/semana?s=${t.lunes}`} className="hover:underline">
                      {fechaCorta(t.lunes)}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{formato(t.k.paginas)}</td>
                  <td className="px-3 py-2">{formato(t.k.vistas)}</td>
                  <td className="px-3 py-2">{formato(t.k.apariciones)}</td>
                  <td className="px-3 py-2">{t.k.ctr === null ? "—" : String(t.k.ctr).replace(".", ",")}</td>
                  <td className="px-3 py-2">{formato(t.k.acciones)}</td>
                  <td className="px-3 py-2">{formato(t.k.llegadas)}</td>
                  <td className="px-3 py-2">{t.k.gallego ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-[var(--gris)] print:hidden">
          <a href={`/admin/estadisticas/csv?formato=semanal&p=${7 * 26}`} className="underline">
            ⬇️ CSV semana a semana (últimos 6 meses)
          </a>{" "}
          · para hacer gráficas en Excel o Sheets, o pasárselo a Claude para analizarlo.
        </p>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <Lista
          titulo="Eventos más vistos"
          filas={topEventos.map((r) => ({ clave: r.clave, nombre: eventos.get(r.clave)?.titulo ?? r.clave, n: r.t.vista, enlace: eventos.has(r.clave) ? `/evento/${r.clave}` : undefined }))}
        />
        <Lista
          titulo="De dónde llegan"
          filas={origenes.map((r) => ({ clave: r.clave, nombre: esOrigen(r.clave) ? ORIGENES[r.clave] : r.clave, n: r.t.vista }))}
          vacio="Nadie llegó desde fuera con rastro (Instagram, buscadores…)."
        />
        <Lista titulo="Concellos con más visitas" filas={topConcellos.map((r) => ({ clave: r.clave, nombre: nombresConcello.get(r.clave) ?? r.clave, n: r.t.vista }))} />
        <Lista titulo="Categorías con más visitas" filas={topCategorias.map((r) => ({ clave: r.clave, nombre: CATEGORIAS[r.clave as Categoria]?.nombre ?? r.clave, n: r.t.vista }))} />
        <Lista titulo="Secciones más vistas" filas={secciones.map((r) => ({ clave: r.clave, nombre: r.clave, n: r.t.vista }))} />
        <Lectura k={k} a={a} oferta={oferta} ofertaAntes={ofertaAntes} />
      </section>

      <section className="mt-8 break-inside-avoid">
        <h2 className="font-display text-xl">Para enseñar</h2>
        <p className="mt-1 text-sm text-[var(--gris)]">
          Resumen con las cifras que se pueden compartir con organizadores, comercios o anunciantes (nada de nombres de otros eventos). Cópialo o imprime
          esta página como PDF.
        </p>
        <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-[var(--linea)] bg-white p-4 text-sm">{resumen}</pre>
        <div className="mt-2 print:hidden">
          <CopiarTexto texto={resumen} />
        </div>
      </section>
    </div>
  );
}

/** Minigráfica de barras de las últimas semanas (la última, la de este informe, en color) */
function Mini({ valores }: { valores: number[] }) {
  const max = Math.max(1, ...valores);
  return (
    <div className="mt-2 flex h-8 items-end gap-[2px]" aria-hidden>
      {valores.map((v, i) => (
        <span key={i} className={`flex-1 rounded-t-[2px] ${i === valores.length - 1 ? "bg-[var(--mar)]" : "bg-[var(--arena)]"}`} style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }} />
      ))}
    </div>
  );
}

function Lista({ titulo, filas, vacio = "Sin datos esta semana." }: { titulo: string; filas: { clave: string; nombre: string; n: number; enlace?: string }[]; vacio?: string }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  return (
    <div className="break-inside-avoid rounded-2xl border border-[var(--linea)] bg-white text-sm">
      <p className="px-3 pt-2 font-medium">{titulo}</p>
      <ul className="mt-1 divide-y divide-[var(--linea)]">
        {filas.length ? (
          filas.map((f) => (
            <li key={f.clave} className="relative px-3 py-2">
              <span aria-hidden className="absolute inset-y-1 left-0 rounded-r bg-[var(--arena)]" style={{ width: `${(f.n / max) * 100}%` }} />
              <span className="relative flex justify-between gap-3">
                <span className="truncate">
                  {f.enlace ? (
                    <Link href={f.enlace} target="_blank" className="hover:underline">
                      {f.nombre}
                    </Link>
                  ) : (
                    f.nombre
                  )}
                </span>
                <span className="font-medium tabular-nums">{formato(f.n)}</span>
              </span>
            </li>
          ))
        ) : (
          <li className="px-3 py-2 text-[var(--gris)]">{vacio}</li>
        )}
      </ul>
    </div>
  );
}

/** Frases automáticas con lo que más ha cambiado, para leer el informe de un vistazo */
function Lectura({ k, a, oferta, ofertaAntes }: { k: Kpis; a: Kpis; oferta: number; ofertaAntes: number }) {
  const frases: string[] = [];
  const cambio = (nombre: string, ahora: number, antes: number) => {
    const v = variacion(ahora, antes);
    if (v !== null && Math.abs(v) >= 20 && Math.max(ahora, antes) >= 10) frases.push(`${nombre} ${v > 0 ? "suben" : "bajan"} un ${Math.abs(v)} % (${formato(antes)} → ${formato(ahora)}).`);
  };
  cambio("Las visitas a fichas", k.vistas, a.vistas);
  cambio("Las páginas vistas", k.paginas, a.paginas);
  cambio("Las llegadas desde fuera", k.llegadas, a.llegadas);
  cambio("Las acciones", k.acciones, a.acciones);
  if (oferta && ofertaAntes && Math.abs(variacion(oferta, ofertaAntes) ?? 0) >= 15) frases.push(`Había ${formato(oferta)} eventos en la agenda frente a ${formato(ofertaAntes)} la semana anterior.`);
  if (k.vistas && oferta) frases.push(`Cada evento de la agenda tuvo de media ${String(Math.round((k.vistas / oferta) * 10) / 10).replace(".", ",")} visitas.`);
  if (k.redes) frases.push(`${formato(k.redes)} llegadas vinieron de Instagram o Facebook.`);
  if (k.gallego !== null) frases.push(`El ${k.gallego} % de las páginas se vieron en gallego.`);
  return (
    <div className="break-inside-avoid rounded-2xl border border-[var(--linea)] bg-[var(--arena)] p-3 text-sm">
      <p className="font-medium">Lo más destacado</p>
      <ul className="mt-1 list-inside list-disc space-y-1">
        {frases.length ? frases.map((f) => <li key={f}>{f}</li>) : <li>Semana sin cambios grandes respecto a la anterior.</li>}
      </ul>
    </div>
  );
}
