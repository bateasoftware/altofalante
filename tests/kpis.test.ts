import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { eventosEntre, informeSemanal, kpis, lunesDe, porSemanas, resumenSemana, seriesDiarias, variacion } from "../src/lib/metricas/kpis";
import type { Fila } from "../src/lib/metricas/modelo";

const f = (dia: string, ambito: Fila["ambito"], clave: string, tipo: Fila["tipo"], n: number): Fila => ({ dia, ambito, clave, tipo, n });

const filas: Fila[] = [
  f("2026-12-07", "total", "", "vista", 10),
  f("2026-12-07", "total", "", "impresion", 100),
  f("2026-12-07", "total", "", "clic", 5),
  f("2026-12-07", "total", "", "como-llegar", 2),
  f("2026-12-08", "total", "", "guardar", 1),
  f("2026-12-08", "pagina", "portada", "vista", 30),
  f("2026-12-08", "pagina", "evento", "vista", 12),
  f("2026-12-08", "idioma", "gl", "vista", 10),
  f("2026-12-08", "idioma", "es", "vista", 30),
  f("2026-12-08", "origen", "ig-bio", "vista", 3),
  f("2026-12-08", "origen", "buscador", "vista", 2),
  f("2026-12-08", "evento", "a", "vista", 6),
  f("2026-12-08", "evento", "b", "vista", 4),
  f("2026-12-01", "total", "", "vista", 5),
];

describe("KPIs", () => {
  test("lunes de una fecha", () => {
    assert.equal(lunesDe("2026-12-10"), "2026-12-07");
    assert.equal(lunesDe("2026-12-07"), "2026-12-07");
    assert.equal(lunesDe("2026-12-13"), "2026-12-07");
  });

  test("KPIs de una semana", () => {
    const k = kpis(filas, "2026-12-07", "2026-12-13");
    assert.equal(k.vistas, 10);
    assert.equal(k.paginas, 42);
    assert.equal(k.apariciones, 100);
    assert.equal(k.ctr, 5);
    assert.equal(k.acciones, 3);
    assert.equal(k.tasaAccion, 30);
    assert.equal(k.llegadas, 5);
    assert.equal(k.redes, 3);
    assert.equal(k.gallego, 25);
    assert.equal(k.eventosVistos, 2);
  });

  test("series diarias y por semanas", () => {
    const s = seriesDiarias(filas, "2026-12-01", "2026-12-08");
    assert.equal(s.dias.length, 8);
    assert.deepEqual(s.valores.vistas, [5, 0, 0, 0, 0, 0, 10, 0]);
    const w = porSemanas(s.dias, s.valores.vistas);
    assert.deepEqual(w, { claves: ["2026-11-30", "2026-12-07"], valores: [5, 10] });
  });

  test("informe semanal: actual, anterior y tendencia", () => {
    const inf = informeSemanal(filas, "2026-12-07", 4);
    assert.equal(inf.domingo, "2026-12-13");
    assert.equal(inf.actual.vistas, 10);
    assert.equal(inf.anterior.vistas, 5);
    assert.deepEqual(inf.tendencia.map((t) => t.lunes), ["2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07"]);
    assert.equal(variacion(inf.actual.vistas, inf.anterior.vistas), 100);
    assert.equal(variacion(3, 0), null);
  });

  test("eventos de la agenda en una semana y resumen", () => {
    const ev = [{ sesiones: [{ inicio: "2026-12-08T20:00" }] }, { sesiones: [{ inicio: "2026-11-01", fin: "2026-12-31" }] }, { sesiones: [{ inicio: "2026-12-20" }] }];
    assert.equal(eventosEntre(ev, "2026-12-07", "2026-12-13"), 2);
    const r = resumenSemana({ desde: "7 dic", hasta: "13 dic", k: kpis(filas, "2026-12-07", "2026-12-13"), eventos: 2, concellos: 1 });
    assert.match(r, /2 eventos en la agenda, en 1 concello$/m);
    assert.match(r, /25 % de las visitas, en gallego/);
  });
});
