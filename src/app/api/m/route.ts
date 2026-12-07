import { after } from "next/server";
import { autorizado } from "@/lib/admin/sesion";
import { organizadores, todosLosEventos } from "@/lib/eventos";
import { tieneFicha } from "@/lib/organizadores";
import { fechaHoraGalicia } from "@/lib/fechas";
import { almacenMetricas } from "@/lib/metricas/almacen";
import { filasDeCampana, filasDeHits, filasDeLlegada, filasDeOrganizador, filasDePagina, filasDeUso, type Hit } from "@/lib/metricas/modelo";
import { leerPeticion } from "@/lib/metricas/peticion";

// POST /api/m — registro de métricas propias (vistas, clics, apariciones en listados…).
// Cuerpo: {"e": [["vista", "slug-del-evento"], ["impresion", "otro-slug"], …]} (máx. 80), enviado con sendBeacon.
// Los clics llevan a veces un tercer dato: desde dónde se abrió la ficha (["clic", "slug", "mapa"]).
// Al llegar desde fuera (Instagram, Facebook, buscadores, correo…), además "l": ["ig-historia", "slug de la ficha o vacío"];
// con utm_*, "c": ["source/medium/campaign", "/ruta"]; en la página de un organizador, "o": ["vista" | "web", "slug"];
// cada página vista, "p": "/ruta" (se guarda solo la sección y el idioma); lo que se usa, "u": ["filtro:concello:vigo", …].
// Sin cookies ni datos personales: no se guarda IP, ni navegador, ni identificador; solo contadores por día.
// Se responde al momento (204) y se escribe después. Sin base de datos configurada, no hace nada.

const vacia = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const metricas = almacenMetricas();
  if (!metricas) return vacia();
  const r = leerPeticion(request.headers, await request.text());
  if ("estado" in r) return new Response(null, { status: r.estado });
  // Las visitas de quien administra no cuentan
  if (await autorizado()) return vacia();
  const { pares: validos, llegada, campana, organizador, pagina, usos } = r;

  after(async () => {
    try {
      // Solo eventos publicados (y así se sabe su concello, organizadores y categorías)
      const porSlug = new Map((await todosLosEventos()).map((e) => [e.slug, e]));
      const hits: Hit[] = validos.flatMap(([tipo, slug, via]) => {
        const evento = porSlug.get(slug);
        return evento ? [{ tipo, evento, via }] : [];
      });
      const dia = fechaHoraGalicia().slice(0, 10);
      const filas = filasDeHits(hits, dia);
      // La llegada a una ficha solo se apunta a ese evento si está publicado
      if (llegada) filas.push(...filasDeLlegada(llegada.origen, llegada.slug && porSlug.has(llegada.slug) ? llegada.slug : null, dia));
      if (campana) filas.push(...filasDeCampana(campana.campana, campana.ruta, dia));
      // Solo organizadores que existen (con eventos publicados o con ficha en data/organizadores.json)
      if (organizador && (tieneFicha(organizador.slug) || (await organizadores()).some((o) => o.slug === organizador.slug))) filas.push(...filasDeOrganizador(organizador.accion, organizador.slug, dia));
      if (pagina) filas.push(...filasDePagina(pagina, dia));
      for (const u of usos ?? []) filas.push(...filasDeUso(u, dia));
      if (!filas.length) return;
      await metricas.registrar(filas);
    } catch (err) {
      console.error("[metricas]", (err as Error).message);
    }
  });
  return vacia();
}
