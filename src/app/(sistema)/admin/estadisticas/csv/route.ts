import { autorizado } from "@/lib/admin/sesion";
import { CATEGORIAS } from "@/lib/categorias";
import { csv, respuestaCsv } from "@/lib/csv";
import { concellos, organizadores, todosLosEventos } from "@/lib/eventos";
import { fechaHoraGalicia, primerInicio, sumarDias } from "@/lib/fechas";
import { almacenMetricas } from "@/lib/metricas/almacen";
import { ctr, desdeHace, ranking } from "@/lib/metricas/informes";
import { eventosEntre, kpis, lunesDe } from "@/lib/metricas/kpis";
import { ORIGENES, esOrigen, esVia, nombreCifra, NOMBRE_USO, NOMBRE_VIA, type Fila } from "@/lib/metricas/modelo";
import { realce } from "@/lib/realce";
import type { Categoria } from "@/lib/tipos";

// GET /admin/estadisticas/csv?p=30&formato=eventos|diario — las estadísticas para analizarlas fuera (Excel, Sheets…).
//  - eventos: una fila por evento con todas sus cifras del periodo (para ver qué funciona y para empresas).
//  - diario: todos los contadores día a día, en formato largo (día, ámbito, clave, nombre, tipo, cantidad).
//  - semanal: una fila por semana (de lunes a domingo) con los KPIs del informe semanal, para ver la evolución.
// Solo con sesión del panel.

export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const q = new URL(req.url).searchParams;
  const dias = Math.min(3650, Math.max(1, Number(q.get("p")) || 30));
  const formato = q.get("formato") === "diario" ? "diario" : q.get("formato") === "semanal" ? "semanal" : "eventos";
  const hoy = fechaHoraGalicia().slice(0, 10);
  const desde = desdeHace(hoy, dias);
  const metricas = almacenMetricas();
  const filas: Fila[] = metricas ? await metricas.leer(desde) : [];

  const eventos = new Map((await todosLosEventos()).map((e) => [e.slug, e]));
  const nombre: Record<string, Map<string, string>> = {
    evento: new Map([...eventos].map(([s, e]) => [s, e.titulo])),
    concello: new Map((await concellos()).map((c) => [c.slug, c.nombre])),
    organizador: new Map((await organizadores()).map((o) => [o.slug, o.nombre])),
    categoria: new Map(Object.entries(CATEGORIAS).map(([k, c]) => [k, c.nombre])),
    origen: new Map(Object.entries(ORIGENES)),
    via: new Map(Object.entries(NOMBRE_VIA)),
  };
  nombre["pagina-organizador"] = nombre.organizador;
  const archivo = `altofalante-${formato}-${desde}-a-${hoy}.csv`;

  if (formato === "semanal") {
    const todos = [...eventos.values()];
    const filasCsv: (string | number)[][] = [];
    for (let l = lunesDe(desde); l <= hoy; l = sumarDias(l, 7)) {
      const d = sumarDias(l, 6);
      const k = kpis(filas, l, d);
      const dec = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
      filasCsv.push([l, d, d > hoy ? "sí" : "no", eventosEntre(todos, l, d), k.paginas, k.vistas, k.eventosVistos, k.apariciones, k.clics, dec(k.ctr), k.acciones, dec(k.tasaAccion), k.llegadas, k.redes, k.gallego ?? ""]);
    }
    return respuestaCsv(
      csv([
        ["Lunes", "Domingo", "En curso", "Eventos en la agenda", "Páginas vistas", "Visitas a fichas", "Eventos con visitas", "Apariciones", "Clics", "% clics", "Acciones", "Acciones por 100 visitas", "Llegadas desde fuera", "Desde Instagram o Facebook", "% en gallego"],
        ...filasCsv,
      ]),
      archivo,
    );
  }

  if (formato === "diario") {
    const nombreDe = (f: Fila) => {
      if (f.ambito === "origen-evento") {
        const [o, slug] = f.clave.split("/");
        return `${esOrigen(o) ? ORIGENES[o] : o} → ${eventos.get(slug)?.titulo ?? slug}`;
      }
      if (f.ambito === "via-evento") {
        const [v, slug] = f.clave.split("/");
        return `${esVia(v) ? NOMBRE_VIA[v] : v} → ${eventos.get(slug)?.titulo ?? slug}`;
      }
      if (f.ambito === "uso") {
        const [a, b, ...resto] = f.clave.split(":");
        return [NOMBRE_USO[`${a}:${b}`] ?? `${a}:${b}`, ...resto].join(" → ");
      }
      if (f.ambito === "pagina" || f.ambito === "idioma") return { es: "Castellano", gl: "Gallego" }[f.clave] ?? f.clave;
      return nombre[f.ambito]?.get(f.clave) ?? f.clave;
    };
    const filasCsv = [...filas]
      .sort((a, b) => a.dia.localeCompare(b.dia) || a.ambito.localeCompare(b.ambito) || a.clave.localeCompare(b.clave) || a.tipo.localeCompare(b.tipo))
      .map((f) => [f.dia, f.ambito, f.clave, nombreDe(f), nombreCifra(f.ambito, f.tipo), f.n]);
    return respuestaCsv(csv([["Día", "Ámbito", "Clave", "Nombre", "Qué", "Cantidad"], ...filasCsv]), archivo);
  }

  // Llegadas directas a cada ficha desde fuera, y desde dónde se abrió dentro de la web (mapa, calendario)
  const llegadas = new Map<string, { ig: number; fb: number; buscador: number; otras: number; mapa: number; calendario: number }>();
  const de = (slug: string) => {
    const x = llegadas.get(slug) ?? { ig: 0, fb: 0, buscador: 0, otras: 0, mapa: 0, calendario: 0 };
    llegadas.set(slug, x);
    return x;
  };
  for (const f of filas) {
    if (f.ambito === "origen-evento") {
      const [o, slug] = f.clave.split("/");
      const x = de(slug);
      if (o === "facebook") x.fb += f.n;
      else if (o.startsWith("ig") || o === "instagram") x.ig += f.n;
      else if (o === "buscador") x.buscador += f.n;
      else x.otras += f.n;
    } else if (f.ambito === "via-evento") {
      const [v, slug] = f.clave.split("/");
      if (v === "mapa" || v === "calendario") de(slug)[v] += f.n;
    }
  }
  const porEvento = ranking(filas, "evento");
  const filasCsv = porEvento.map(({ clave, t }) => {
    const e = eventos.get(clave);
    const r = e ? (realce(e, hoy) ?? "normal") : "";
    const c = ctr(t, 1);
    return [
      e?.titulo ?? `${clave} (ya no publicado)`,
      clave,
      e ? primerInicio(e).replace("T", " ") : "",
      e?.concello ?? "",
      e?.organizadores.join(", ") ?? "",
      e?.categorias.map((k) => CATEGORIAS[k as Categoria]?.nombre ?? k).join(", ") ?? "",
      r,
      e?.cartel ? "sí" : e ? "no" : "",
      t.vista,
      t.impresion,
      t.clic,
      c === null ? "" : String(c).replace(".", ","),
      t["como-llegar"],
      t.calendario,
      t.inscripcion,
      t.compartir,
      t.imagen,
      llegadas.get(clave)?.ig ?? 0,
      llegadas.get(clave)?.fb ?? 0,
      llegadas.get(clave)?.buscador ?? 0,
      llegadas.get(clave)?.otras ?? 0,
      llegadas.get(clave)?.mapa ?? 0,
      llegadas.get(clave)?.calendario ?? 0,
    ];
  });
  const cabecera = [
    "Evento",
    "Slug",
    "Fecha",
    "Concello",
    "Organizadores",
    "Categorías",
    "Realce hoy",
    "Con cartel",
    "Visitas a la ficha",
    "Apariciones en listados",
    "Clics desde listados",
    "% clics",
    "Cómo llegar",
    "Calendario",
    "Inscripción",
    "Compartido",
    "Imagen para historias",
    "Llegadas desde Instagram",
    "Llegadas desde Facebook",
    "Llegadas desde buscadores",
    "Llegadas desde correo u otras webs",
    "Abiertos desde el mapa",
    "Abiertos desde el calendario",
  ];
  return respuestaCsv(csv([cabecera, ...filasCsv]), archivo);
}
