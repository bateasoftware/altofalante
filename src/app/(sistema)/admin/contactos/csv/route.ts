import { almacen, almacenDisponible } from "@/lib/almacen";
import { autorizado } from "@/lib/admin/sesion";
import { csv, respuestaCsv } from "@/lib/csv";
import { filasCsv } from "@/lib/entidades";
import { fechaHoraGalicia } from "@/lib/fechas";

// GET /admin/contactos/csv — todos los contactos para Excel o Sheets (una fila por contacto, el historial en una celda).
// Solo con sesión del panel.
export async function GET() {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  if (!almacenDisponible()) return new Response("Sin base de datos", { status: 503 });
  const lista = (await almacen().entidades()).sort((a, b) => (a.concello ?? "").localeCompare(b.concello ?? "") || a.nombre.localeCompare(b.nombre));
  return respuestaCsv(csv(filasCsv(lista)), `altofalante-contactos-${fechaHoraGalicia().slice(0, 10)}.csv`);
}
