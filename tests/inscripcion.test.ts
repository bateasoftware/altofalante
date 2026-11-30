import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { diasParaCierre, estadoInscripcion, repartirInscripciones } from "../src/lib/inscripcion";
import { candidatos, textoPublicacion } from "../src/lib/instagram";
import { evento } from "./ayudas";
import type { Evento } from "../src/lib/tipos";

const hoy = "2026-11-29";
const con = (slug: string, inicio: string, inscripcion: Evento["inscripcion"]) => evento({ slug, sesiones: [{ inicio }], inscripcion });

describe("inscripciones abiertas", () => {
  test("estado según las fechas de inscripción y del evento", () => {
    assert.equal(estadoInscripcion(con("a", "2026-12-22", { desde: "2026-11-23", hasta: "2026-11-30" }), hoy), "abierta");
    assert.equal(estadoInscripcion(con("b", "2026-12-22", { desde: "2026-12-01", hasta: "2026-12-10" }), hoy), "proxima");
    assert.equal(estadoInscripcion(con("c", "2026-12-22", { telefono: "986000000" }), hoy), "sin-fecha");
    assert.equal(estadoInscripcion(con("d", "2026-12-22", { hasta: "2026-11-28" }), hoy), null); // ya cerró
    assert.equal(estadoInscripcion(con("e", "2026-11-20", { telefono: "986000000" }), hoy), null); // ya empezó
    assert.equal(estadoInscripcion(evento({ slug: "f", sesiones: [{ inicio: "2026-12-22" }] }), hoy), null); // sin inscripción
  });
  test("reparto: abiertas por cierre, próximas por apertura, sin fecha por inicio", () => {
    const r = repartirInscripciones(
      [
        con("tarde", "2026-12-22", { hasta: "2026-12-15" }),
        con("pronto", "2027-01-10", { hasta: "2026-11-30" }),
        con("abre", "2027-02-01", { desde: "2026-12-05", hasta: "2027-01-20" }),
        con("tel", "2026-12-05", { telefono: "1" }),
      ],
      hoy,
    );
    assert.deepEqual(r.abiertas.map((e) => e.slug), ["pronto", "tarde"]);
    assert.deepEqual(r.proximas.map((e) => e.slug), ["abre"]);
    assert.deepEqual(r.sinFecha.map((e) => e.slug), ["tel"]);
    assert.equal(diasParaCierre("2026-11-30", hoy), 1);
  });
  test("Instagram: las que cierran en los próximos 7 días, con su plazo y las fechas del evento", () => {
    const lista = candidatos(
      [
        con("camp", "2026-12-22", { hasta: "2026-11-30" }),
        con("lejos", "2027-03-01", { hasta: "2027-02-01" }),
        evento({ slug: "normal", sesiones: [{ inicio: "2026-11-30T20:00" }] }),
      ],
      "inscripciones",
      hoy,
    );
    assert.deepEqual(lista.map((p) => [p.e.slug, p.dia, p.inscripcion]), [["camp", "2026-11-30", true]]);
    const t = textoPublicacion({ tipo: "inscripciones", lang: "gl", hoy, dentro: lista, total: 1 });
    assert.match(t, /^🗓️ Inscricións que pechan no Val Miñor, Vigo e Pontevedra/);
    assert.match(t, /inscrición ata o luns 30/);
    assert.match(t, /altofalante\.es\/gl\/inscripciones/);
    assert.match(t, /#Inscricións/);
  });
});
