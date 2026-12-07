import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { almacen, almacenDisponible } from "@/lib/almacen";
import { exigirAdmin } from "@/lib/admin/sesion";
import { fechaHoraGalicia } from "@/lib/fechas";
import ListaContactos from "./ListaContactos";

export default function Contactos() {
  return (
    <Suspense fallback={<p className="py-10 text-[var(--gris)]">Cargando contactos…</p>}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  await exigirAdmin();
  await connection();
  if (!almacenDisponible()) return <p className="mt-6">Falta configurar la base de datos (ver docs/pendientes-juan.md).</p>;
  const entidades = await almacen().entidades();
  return (
    <div className="lg:relative lg:left-1/2 lg:w-[min(calc(100vw-3rem),72rem)] lg:-translate-x-1/2">
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl">Contactos ({entidades.length})</h1>
        <div className="flex gap-2">
          {/* Descarga de un fichero, no una página: enlace normal */}
          <a href={`/admin/contactos/csv`} download className="rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 text-sm hover:border-[var(--tinta)]">
            ⬇️ CSV
          </a>
          <Link href="/admin/contactos/nuevo" className="rounded-full bg-[var(--tinta)] px-3 py-1.5 text-sm text-white">
            + Nuevo
          </Link>
        </div>
      </div>
      <p className="mt-1 text-sm text-[var(--gris)]">
        Salas, teatros, concellos, asociaciones y comercios: cómo contactarles, si publican programación que podamos leer, qué hablamos y en qué punto está
        el negocio. Privado: solo se ve con sesión.
      </p>
      <ListaContactos entidades={entidades} hoy={fechaHoraGalicia().slice(0, 10)} />
    </div>
  );
}
