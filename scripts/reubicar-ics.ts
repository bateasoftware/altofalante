/**
 * Corrige el concello de lo que ya entró desde la agenda de Cultura de Galicia antes del arreglo de la provincia
 * (el sitio viene como «Lugar - Concello - Provincia» y «… - Bueu - Pontevedra» se tomaba por la ciudad de Pontevedra).
 * Vuelve a descargar el iCal, busca cada evento por su UID y lo ubica otra vez.
 *
 *   npm run reubicar-ics              → solo lo lista
 *   npm run reubicar-ics -- --aplicar → descarta los pendientes de fuera de la zona y corrige el concello de los demás
 *
 * Los publicados nunca se tocan: se listan con su enlace para retirarlos o corregirlos en el panel.
 */
import { almacen, NOMBRE_ALMACEN } from "../src/lib/almacen";
import { leerFuentes } from "../src/lib/fuentes";
import { leerICS } from "../src/lib/importar/ics";
import { ubicar } from "../src/lib/importar/ubicar";
import type { EventoBorrador } from "../src/lib/tipos";

const ID = "cultura-gal";
const aplicar = process.argv.includes("--aplicar");

type Revision = { tipo: "fuera" } | { tipo: "cambio"; evento: EventoBorrador; de: string; a: string } | { tipo: "bien" } | { tipo: "sin-datos" };

function revisar(e: EventoBorrador, lugares: Map<string, string>): Revision {
  const texto = e.fuente.uid ? lugares.get(e.fuente.uid) : undefined;
  if (texto === undefined) return { tipo: "sin-datos" };
  const u = ubicar(texto);
  if (!u) return { tipo: "fuera" };
  if (u.concello === e.concello) return { tipo: "bien" };
  const { parroquia: _p, ...resto } = e;
  void _p;
  return { tipo: "cambio", de: e.concello ?? "?", a: u.concello, evento: { ...resto, concello: u.concello, ...(u.parroquia ? { parroquia: u.parroquia } : {}), lugares: [u.lugar] } };
}

async function main() {
  const fuente = leerFuentes().find((f) => f.id === ID);
  if (!fuente?.url_datos) throw new Error(`No encuentro la fuente ${ID}`);
  const ics = leerICS(await (await fetch(fuente.url_datos)).text());
  const lugares = new Map(ics.filter((e) => e.lugar).map((e) => [e.uid, e.lugar!]));

  const a = almacen();
  console.log(`Destino: ${NOMBRE_ALMACEN[a.tipo]}. ${ics.length} eventos en el iCal.${aplicar ? "" : " Solo se lista (añade --aplicar para corregir los pendientes)."}\n`);

  const pendientes = (await a.pendientes()).filter((p) => p.evento.fuente.id_fuente === ID);
  const sinDatos: string[] = [];
  console.log(`Pendientes de ${ID}: ${pendientes.length}`);
  for (const p of pendientes) {
    const r = revisar(p.evento, lugares);
    if (r.tipo === "fuera") {
      console.log(`  ✗ fuera de la zona: ${p.evento.titulo} (${lugares.get(p.evento.fuente.uid!)})${aplicar ? " → descartado" : ""}`);
      if (aplicar) await a.descartar(p.id);
    } else if (r.tipo === "cambio") {
      console.log(`  ↻ ${r.de} → ${r.a}: ${p.evento.titulo}${aplicar ? " → corregido" : ""}`);
      if (aplicar) await a.guardar(p.id, r.evento);
    } else if (r.tipo === "sin-datos" && p.evento.concello === "Pontevedra") sinDatos.push(`  ? ${p.evento.titulo} (${p.evento.lugares?.[0]?.nombre ?? "sin lugar"}) → /admin/${p.id}`);
  }

  const publicados = (await a.publicadosConId()).filter((p) => p.evento.fuente.id_fuente === ID);
  console.log(`\nPublicados de ${ID}: ${publicados.length} (no se tocan: corrígelos o retíralos en el panel)`);
  for (const p of publicados) {
    const r = revisar(p.evento, lugares);
    if (r.tipo === "fuera") console.log(`  ✗ fuera de la zona: ${p.evento.titulo} (${lugares.get(p.evento.fuente.uid!)}) → /admin/publicados/${p.id}`);
    else if (r.tipo === "cambio") console.log(`  ↻ ${r.de} → ${r.a}: ${p.evento.titulo} → /admin/publicados/${p.id}`);
    else if (r.tipo === "sin-datos" && p.evento.concello === "Pontevedra") sinDatos.push(`  ? ${p.evento.titulo} (${p.evento.lugares[0]?.nombre}) → /admin/publicados/${p.id}`);
  }

  if (sinDatos.length) console.log(`\nYa no están en el iCal y dicen «Pontevedra»: mira a mano si son de la ciudad\n${sinDatos.join("\n")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
