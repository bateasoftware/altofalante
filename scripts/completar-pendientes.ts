/**
 * Completa los pendientes que llegaron de una fuente importada volviendo a leer la ficha de cada uno en su web:
 *  - pone el cartel si no tiene y la fuente lo da (salvo `carteles: false` en data/fuentes.json): ficha del Auditorio
 *    Mar de Vigo, imagen destacada de Cultura Pontevedra, imagen de la agenda de Vigo;
 *  - comprueba el día y la hora y los corrige si la ficha dice otra cosa;
 *  - pone la descripción completa de la ficha si no la tiene (agenda de A Coruña);
 *  - con --correcciones, aplica lo que haya revisado una persona (o el agente) para cada uno, por su uid:
 *    {"7453": {"titulo": "…", "resumen": "…", "categorias": ["teatro"], "publico": "…"}}
 *
 *   npm run completar-pendientes -- auditorio-mar-de-vigo                     → solo lista lo que cambiaría
 *   npm run completar-pendientes -- auditorio-mar-de-vigo --aplicar [--correcciones fichero.json]
 *
 * Nunca publica: los pendientes siguen esperando la revisión en /admin.
 */
import fs from "node:fs";
import { z } from "zod";
import { almacen, NOMBRE_ALMACEN } from "../src/lib/almacen";
import { leerFuentes } from "../src/lib/fuentes";
import { cartelDeLaFuente } from "../src/lib/importar/cartel";
import { enlaceOrigen } from "../src/lib/admin/origen";
import type { Fuente } from "../src/lib/fuentes";
import { descripcionCoruna } from "../src/lib/importar/coruna";
import { descargar } from "../src/lib/importar/importadores";
import { fechasEventON, fechasMEC, imagenDestacada, imagenFicha, type EntradaWP } from "../src/lib/importar/wordpress";
import { EventoBase, type EventoBorrador } from "../src/lib/tipos";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--correcciones");
const aplicar = args.includes("--aplicar");
const fichero = args.includes("--correcciones") ? args[args.indexOf("--correcciones") + 1] : undefined;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Lo que se puede corregir a mano: textos y clasificación (las fechas salen de la ficha) */
const CorreccionSchema = EventoBase.pick({ titulo: true, titulo_gl: true, resumen: true, categorias: true, publico: true, precio: true, organizadores: true, idioma: true }).partial().strict();
/** Lo que deja de ser «inferido» cuando alguien lo revisa */
const REVISADO: Record<string, RegExp> = { resumen: /^resumen$/, categorias: /^categorías$/, titulo: /^título/ };

/** Dirección del cartel de un pendiente en su fuente, a partir de su ficha (`html`) o de la API */
async function cartelEnLaFuente(fuente: Fuente, uid: string | undefined, html: string): Promise<string | undefined> {
  if (fuente.importador === "cultura-pontevedra" && uid && fuente.url_datos) {
    const api = new URL(`${fuente.url_datos.replace(/\/$/, "")}/${uid}`);
    api.searchParams.set("_fields", "id,link,title,_links,_embedded");
    api.searchParams.set("_embed", "wp:featuredmedia");
    return imagenDestacada((await (await descargar(api.toString())).json()) as EntradaWP);
  }
  if (fuente.importador === "vigo-agenda" && uid) {
    const re = new RegExp(`https://axenda-files\\.vigo\\.org/media/${uid}/[\\w.%-]+?\\.(?:jpe?g|png|webp)`, "gi");
    const imgs = html.match(re) ?? [];
    return imgs.find((u) => /_lg\.\w+$/.test(u)) ?? imgs[0];
  }
  return imagenFicha(html);
}

async function main() {
  const fuente = leerFuentes().find((f) => f.id === id);
  if (!fuente) throw new Error(`Uso: npm run completar-pendientes -- <id de data/fuentes.json> [--aplicar] [--correcciones fichero.json]`);
  const leerFechas = fuente.importador === "mar-de-vigo" ? fechasMEC : fuente.importador === "cultura-pontevedra" ? fechasEventON : null;
  const correcciones = fichero ? z.record(z.string(), CorreccionSchema).parse(JSON.parse(fs.readFileSync(fichero, "utf8"))) : {};

  const a = almacen();
  // De cultura.gal no se mira la ficha: no trae cartel y pide 10 s entre peticiones
  if (fuente.importador === "ics") throw new Error(`${fuente.id}: su ficha no trae cartel`);
  const pendientes = (await a.pendientes()).filter((p) => p.evento.fuente.id_fuente === fuente.id && enlaceOrigen(p.evento));
  console.log(`Destino: ${NOMBRE_ALMACEN[a.tipo]}. ${pendientes.length} pendientes de ${fuente.nombre}.${aplicar ? "" : " Solo se lista (añade --aplicar)."}\n`);

  let carteles = 0;
  let cambiados = 0;
  for (const p of pendientes) {
    const e = p.evento;
    const cambios: string[] = [];
    let nuevo: EventoBorrador = { ...e };
    await esperar(600);
    let html = "";
    try {
      html = await (await descargar(enlaceOrigen(e)!)).text();
    } catch (err) {
      console.log(`✗ ${e.titulo}: no se pudo leer la ficha (${(err as Error).message})`);
      continue;
    }

    // Día y hora
    const d = leerFechas?.(html);
    if (d && e.sesiones.length === 1 && (e.sesiones[0].inicio !== d.inicio || (e.sesiones[0].fin ?? "") !== (d.fin ?? ""))) {
      cambios.push(`fecha ${e.sesiones[0].inicio} → ${d.inicio}${d.fin ? ` a ${d.fin}` : ""}`);
      nuevo.sesiones = [{ inicio: d.inicio, ...(d.fin ? { fin: d.fin } : {}) }];
    }

    // Descripción completa
    const descripcion = !e.descripcion && fuente.importador === "coruna-cultura" ? descripcionCoruna(html) : undefined;
    if (descripcion) {
      cambios.push(`descripción completa (${descripcion.length} letras)`);
      nuevo.descripcion = descripcion;
    }

    // Correcciones revisadas
    const c = e.fuente.uid ? correcciones[e.fuente.uid] : undefined;
    if (c) {
      cambios.push(`textos revisados (${Object.keys(c).join(", ")})`);
      const quitar = Object.keys(c).flatMap((k) => (REVISADO[k] ? [REVISADO[k]] : []));
      nuevo = { ...nuevo, ...c, inferido: (nuevo.inferido ?? []).filter((x) => !quitar.some((re) => re.test(x))) };
      if (c.titulo) nuevo.confianza = Math.max(nuevo.confianza, 0.85);
    }

    // Cartel
    const img = !p.cartel && fuente.carteles !== false ? await cartelEnLaFuente(fuente, e.fuente.uid, html).catch(() => undefined) : undefined;
    if (img) cambios.push(`cartel de ${img}`);

    if (!cambios.length) {
      console.log(`· ${e.titulo}: sin cambios`);
      continue;
    }
    console.log(`✓ ${e.titulo}\n    ${cambios.join("\n    ")}`);
    if (!aplicar) continue;
    if (img) {
      const cartel = await cartelDeLaFuente(img).catch(() => null);
      if (cartel) {
        await a.ponerCartel(p.id, cartel, "pendiente");
        carteles++;
      } else console.log(`    ✗ no se pudo bajar el cartel`);
    }
    if (nuevo !== e) {
      await a.guardar(p.id, nuevo);
      cambiados++;
    }
  }
  if (aplicar) console.log(`\nHecho: ${carteles} carteles puestos y ${cambiados} pendientes actualizados. Revísalos en /admin.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
