import { redirect } from "next/navigation";
import { almacen, almacenDisponible } from "@/lib/almacen";
import { autorizado } from "@/lib/admin/sesion";
import { eventosDelRepositorio } from "@/lib/eventos";

/**
 * Atajo desde la ficha pública (botón «Editar», solo en el navegador de quien administra):
 * con sesión, al editor de ese evento publicado; sin sesión, a la pantalla de entrar.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await autorizado())) redirect("/admin/entrar");
  const { slug } = await params;
  if (!almacenDisponible()) redirect("/admin/publicados");
  const a = almacen();
  // Primero la base de datos (gana a data/eventos); si no, el del repositorio
  const enBase = (await a.publicadosConId()).find((x) => x.evento.slug === slug);
  if (enBase) redirect(`/admin/publicados/${enBase.id}`);
  if (a.tipo !== "local" && eventosDelRepositorio().some((e) => e.slug === slug)) redirect(`/admin/publicados/git.${slug}`);
  redirect("/admin/publicados");
}
