import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import fuentesJSON from "../../../../../../data/fuentes.json";
import { almacen, almacenDisponible } from "@/lib/almacen";
import { exigirAdmin } from "@/lib/admin/sesion";
import { organizadores } from "@/lib/eventos";
import { fechaHoraGalicia } from "@/lib/fechas";
import { SEMILLA } from "@/lib/lugares";
import { lugaresHabituales } from "@/lib/lugares-datos";
import { tokenInforme } from "@/lib/metricas/informes";
import FichaContacto from "./FichaContacto";

export default function Contacto(props: PageProps<"/admin/contactos/[id]">) {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Cargando…</p>}>
      <Contenido {...props} />
    </Suspense>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/admin/contactos/[id]">) {
  await exigirAdmin();
  await connection();
  if (!almacenDisponible()) return <p className="mt-6">Falta configurar la base de datos (ver docs/pendientes-juan.md).</p>;
  const { id } = await params;
  const a = almacen();
  const [entidades, lugares, orgs] = await Promise.all([a.entidades(), lugaresHabituales(a), organizadores()]);
  const entidad = id === "nuevo" ? null : entidades.find((e) => e.id === id);
  if (entidad === undefined) notFound();
  const org = entidad?.organizador ? orgs.find((o) => o.slug === entidad.organizador) : undefined;
  const nuevo = (await searchParams).nuevo === "1";

  return (
    <div>
      <Link href="/admin/contactos" className="text-sm text-[var(--gris)] hover:underline">
        ← Contactos
      </Link>
      <h1 className="mt-1 font-display text-3xl">{entidad?.nombre ?? "Nuevo contacto"}</h1>
      {nuevo && <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Creado. Ahora puedes anotar lo que habléis abajo.</p>}
      {entidad?.organizador && (
        <p className="mt-2 flex flex-wrap gap-2 text-sm">
          <Link href={`/organizador/${entidad.organizador}`} target="_blank" className="rounded-full border border-[var(--linea)] px-3 py-1 hover:border-[var(--tinta)]">
            Su página ({org ? `${org.total} ${org.total === 1 ? "evento" : "eventos"}` : "sin eventos todavía"})
          </Link>
          <Link href={`/informe/${entidad.organizador}/${tokenInforme(entidad.organizador)}`} target="_blank" className="rounded-full border border-[var(--linea)] px-3 py-1 hover:border-[var(--tinta)]">
            Su informe de visitas
          </Link>
        </p>
      )}
      <FichaContacto
        entidad={entidad}
        hoy={fechaHoraGalicia().slice(0, 10)}
        concellos={Object.keys(SEMILLA.concellos)}
        lugares={[...new Set(lugares.map((l) => l.nombre))].sort((x, y) => x.localeCompare(y))}
        organizadores={orgs.map((o) => ({ slug: o.slug, nombre: o.nombre }))}
        fuentes={fuentesJSON.fuentes.map((f) => ({ id: f.id, nombre: f.nombre }))}
        etiquetas={[...new Set(entidades.flatMap((e) => e.etiquetas))].sort()}
      />
    </div>
  );
}
