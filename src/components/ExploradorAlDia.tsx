import { connection } from "next/server";
import { hoyGalicia } from "@/lib/fechas";
import type { Evento } from "@/lib/tipos";
import Explorador from "./Explorador";

/**
 * La agenda con «hoy» calculado en el servidor en cada visita (va dentro de un <Suspense>):
 * así el HTML ya trae los próximos eventos y los buscadores los ven sin ejecutar JavaScript.
 * El HTML estático (el fallback) sigue siendo el esqueleto.
 */
export default async function ExploradorAlDia(props: { eventos: Evento[]; concelloFijo?: string }) {
  await connection();
  return <Explorador {...props} hoyServidor={hoyGalicia()} />;
}
