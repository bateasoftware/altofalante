import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ordenDelDia, realce } from "../src/lib/realce";
import { filasDeHits } from "../src/lib/metricas/modelo";
import { evento } from "./ayudas";

const hoy = "2026-12-05";
const e = (slug: string, inicio: string, extra: Parameters<typeof evento>[0] = {}) => evento({ slug, sesiones: [{ inicio }], ...extra });

describe("destacados (nuestros) y promocionados (de pago)", () => {
  test("cada uno dura hasta su día incluido; si tiene los dos, se dice que es promoción", () => {
    assert.equal(realce(e("a", "2026-12-06T10:00", { destacado_hasta: "2026-12-05" }), hoy), "destacado");
    assert.equal(realce(e("a", "2026-12-06T10:00", { destacado_hasta: "2026-12-04" }), hoy), null);
    assert.equal(realce(e("a", "2026-12-06T10:00", { promocionado_hasta: "2026-12-10" }), hoy), "promocionado");
    assert.equal(realce(e("a", "2026-12-06T10:00", { promocionado_hasta: "2026-12-10", destacado_hasta: "2026-12-10" }), hoy), "promocionado");
    assert.equal(realce(e("a", "2026-12-06T10:00", { promocionado_hasta: "2026-12-10" }), null), null);
  });

  test("dentro del día: promocionados, destacados y el resto, cada grupo por hora", () => {
    const lista = [
      e("normal-temprano", "2026-12-06T10:00"),
      e("destacado-tarde", "2026-12-06T20:00", { destacado_hasta: "2026-12-06" }),
      e("promo", "2026-12-06T18:00", { promocionado_hasta: "2026-12-06" }),
      e("destacado-manana", "2026-12-06T11:00", { destacado_hasta: "2026-12-06" }),
      e("normal-tarde", "2026-12-06T19:00"),
    ];
    assert.deepEqual(
      ordenDelDia(lista, (x) => x, hoy).map((x) => x.slug),
      ["promo", "destacado-manana", "destacado-tarde", "normal-temprano", "normal-tarde"],
    );
    // Sin «hoy» (HTML estático) no se reordena: solo por hora
    assert.deepEqual(ordenDelDia(lista, (x) => x, null).map((x) => x.slug)[0], "normal-temprano");
  });

  test("las métricas separan promocionados, destacados y normales", () => {
    const seg = (ev: ReturnType<typeof e>) => filasDeHits([{ tipo: "impresion", evento: ev }], hoy).find((f) => f.ambito === "segmento")?.clave;
    assert.equal(seg(e("p", "2026-12-06T10:00", { promocionado_hasta: hoy })), "promocionado");
    assert.equal(seg(e("d", "2026-12-06T10:00", { destacado_hasta: hoy })), "destacado");
    assert.equal(seg(e("n", "2026-12-06T10:00")), "normal");
  });
});

describe("campañas con fecha de inicio y texto propio", () => {
  test("el realce solo vale entre su inicio y su fin, ambos incluidos", () => {
    const campana = e("c", "2026-12-20T10:00", { promocionado_desde: "2026-12-10", promocionado_hasta: "2026-12-12" });
    assert.equal(realce(campana, "2026-12-09"), null);
    assert.equal(realce(campana, "2026-12-10"), "promocionado");
    assert.equal(realce(campana, "2026-12-12"), "promocionado");
    assert.equal(realce(campana, "2026-12-13"), null);
    const destacado = e("d", "2026-12-20T10:00", { destacado_desde: "2026-12-15", destacado_hasta: "2026-12-20" });
    assert.equal(realce(destacado, "2026-12-14"), null);
    assert.equal(realce(destacado, "2026-12-15"), "destacado");
  });
});

describe("realce en un día de la lista", () => {
  test("un destacado hasta el fin de la inscripción no lleva la marca en las fechas del evento", async () => {
    const { realceEnDia } = await import("../src/lib/realce");
    const camp = e("camp", "2026-12-22", { destacado_hasta: "2026-11-30" });
    assert.equal(realceEnDia(camp, "2026-11-29", "2026-11-30"), "destacado");
    assert.equal(realceEnDia(camp, "2026-11-29", "2026-12-22"), null);
    assert.equal(realceEnDia(camp, "2026-11-29"), "destacado");
  });
});
