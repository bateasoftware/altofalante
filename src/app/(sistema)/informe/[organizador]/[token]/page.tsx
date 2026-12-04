import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Cifra, formato } from "@/components/Cifras";
import { capitalizar, fechaLarga, fechaHoraGalicia, primerInicio } from "@/lib/fechas";
import { fraseInforme, tokenValido } from "@/lib/metricas/informes";
import { informeOrganizador } from "@/lib/metricas/organizador";
import { autorizado } from "@/lib/admin/sesion";
import { SITIO } from "@/lib/sitio";
import Acciones from "./Acciones";

// Informe privado de un organizador: se llega con un enlace secreto (firma del organizador), sin contraseña.
// Versión gratuita: solo el total de visitas del mes a sus eventos. El informe completo (que será de pago) solo lo ve
// quien tiene sesión del panel. No enseñar más al organizador hasta tener la versión de pago (docs/vision.md).
export const metadata: Metadata = { title: "Informe de tus eventos", robots: { index: false, follow: false } };

export default function Informe({ params }: PageProps<"/informe/[organizador]/[token]">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Preparando el informe…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: Pick<PageProps<"/informe/[organizador]/[token]">, "params">) {
  await connection();
  const { organizador, token } = await params;
  if (!tokenValido(organizador, token)) notFound();
  const hoy = fechaHoraGalicia().slice(0, 10);
  const inf = await informeOrganizador(organizador, hoy);
  if (!inf) notFound();
  const admin = await autorizado();
  const mes = new Date(`${hoy}T12:00:00`).toLocaleDateString("es-ES", { month: "long" });

  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-sm text-[var(--gris)]">Informe de {SITIO.nombre} · {capitalizar(fechaLarga(hoy))}</p>
      <h1 className="mt-1 font-display text-3xl sm:text-4xl">{inf.nombre}</h1>

      {!inf.conDatos && <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Las estadísticas aún no están activadas.</p>}

      <div className="mt-6 rounded-2xl border border-[var(--linea)] bg-white p-6 text-center">
        <p className="text-sm text-[var(--gris)]">Visitas a vuestros eventos en {mes}</p>
        <p className="mt-1 font-display text-5xl tabular-nums">{formato(inf.vistasMes)}</p>
        <p className="mt-2 text-xs text-[var(--gris)]">Personas que abrieron la ficha de alguno de vuestros eventos este mes. Sin contar buscadores ni robots.</p>
      </div>
      <p className="mt-4 rounded-2xl bg-[var(--arena)] p-4 text-center text-[15px]">Informe completo próximamente.</p>

      <p className="mt-8 text-sm text-[var(--gris)]">
        ¿Tenéis más actividades? Mandadnos los carteles y los publicamos gratis:{" "}
        <Link href="/organizadores" className="underline">
          {SITIO.url.replace(/^https?:\/\//, "")}/organizadores
        </Link>
        .
      </p>

      {admin && <Completo inf={inf} organizador={organizador} token={token} />}
    </article>
  );
}

/** El informe completo: solo con sesión del panel, hasta que exista la versión de pago */
function Completo({ inf, organizador, token }: { inf: NonNullable<Awaited<ReturnType<typeof informeOrganizador>>>; organizador: string; token: string }) {
  const t = inf.total;
  const redes = inf.eventos.reduce((n, x) => n + x.redes, 0);
  const frases = inf.eventos.filter((x) => x.t.vista || x.t.impresion).map((x) => fraseInforme(x.evento.titulo, x.t));
  return (
    <section className="mt-10 rounded-2xl border-2 border-dashed border-[var(--linea)] p-4">
      <p className="rounded-xl bg-amber-50 p-3 text-sm">
        🔒 Solo lo ves tú, porque tienes abierta la sesión del panel. El organizador solo ve lo de arriba. Es el informe completo, desde que se publicaron sus eventos.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Cifra titulo="Eventos publicados" valor={formato(inf.eventos.length)} />
        <Cifra titulo="Visitas a las fichas" valor={formato(t.vista)} />
        <Cifra titulo="Apariciones en la agenda" valor={formato(t.impresion)} />
        <Cifra titulo="Pidieron cómo llegar" valor={formato(t["como-llegar"])} />
        <Cifra titulo="Lo añadieron al calendario" valor={formato(t.calendario)} />
        <Cifra titulo="Lo compartieron" valor={formato(t.compartir)} />
        {redes > 0 && <Cifra titulo="Llegaron desde Instagram o Facebook" valor={formato(redes)} />}
      </div>

      {frases.length > 0 && (
        <section className="mt-8 rounded-2xl bg-[var(--arena)] p-4">
          <h2 className="font-display text-xl">En resumen</h2>
          <ul className="mt-2 list-inside list-disc space-y-1 text-[15px]">
            {frases.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-xl">Evento a evento</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--linea)] bg-white">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--gris)]">
              <tr>
                <th className="px-3 py-2 font-medium">Evento</th>
                <th className="px-3 py-2 text-right font-medium">Visitas</th>
                <th className="px-3 py-2 text-right font-medium">Apariciones</th>
                <th className="px-3 py-2 text-right font-medium">Cómo llegar</th>
                <th className="px-3 py-2 text-right font-medium">Calendario</th>
                <th className="px-3 py-2 text-right font-medium">Inscripción</th>
                <th className="px-3 py-2 text-right font-medium">Compartido</th>
              </tr>
            </thead>
            <tbody>
              {inf.eventos.map(({ evento: e, t: x }) => (
                <tr key={e.slug} className="border-t border-[var(--linea)]">
                  <td className="px-3 py-2">
                    <Link href={`/evento/${e.slug}`} className="hover:underline">
                      {e.titulo}
                    </Link>
                    <span className="block text-xs text-[var(--gris)]">{capitalizar(fechaLarga(primerInicio(e)))}</span>
                  </td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{formato(x.vista)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.impresion)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x["como-llegar"])}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.calendario)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.inscripcion)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formato(x.compartir)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Acciones csv={`/informe/${organizador}/${token}/csv`} titulo={`Informe de ${inf.nombre} en ${SITIO.nombre}`} />
    </section>
  );
}
