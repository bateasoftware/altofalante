import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { paradaDe } from "../src/lib/apalpador";
import { CONCELLOS_ZONA, comarcaDe, enZona, porComarca } from "../src/lib/zona";

describe("zona y extras", () => {
  test("los 61 concellos de la provincia de Pontevedra son la zona; el resto, extras", () => {
    assert.equal(enZona("Nigrán"), true);
    assert.equal(enZona("nigran"), true);
    assert.equal(enZona("Pontevedra"), true);
    assert.equal(enZona("Valga"), true);
    assert.equal(enZona("Cerdedo-Cotobade"), true);
    assert.equal(enZona("A Guarda"), true);
    assert.equal(enZona("Santiago de Compostela"), false);
    assert.equal(enZona("Ourense"), false);
    assert.equal(enZona(""), false);
  });

  test("cada concello tiene su comarca", () => {
    assert.equal(CONCELLOS_ZONA.length, 61);
    assert.deepEqual(CONCELLOS_ZONA.filter((c) => !comarcaDe(c)), []);
    assert.equal(comarcaDe("Nigrán"), "Vigo");
    assert.equal(comarcaDe("sanxenxo"), "O Salnés");
    assert.deepEqual(
      porComarca(["Sanxenxo", "Vigo", "Tui", "Madrid"], (c) => c).map((g) => `${g.comarca}: ${g.items.join(",")}`),
      ["Vigo: Vigo", "O Baixo Miño: Tui", "O Salnés: Sanxenxo"],
    );
  });

  test("Apalpador: la parada de su concello o, si no tiene, la más cercana", () => {
    assert.equal(paradaDe("vigo", undefined), "cies");
    assert.equal(paradaDe("nigran", { lat: 42.1417, lng: -8.8058 }), "baiona");
    assert.equal(paradaDe("cerdedo-cotobade", { lat: 42.5, lng: -8.47 }), "ponte");
    assert.equal(paradaDe("ribadavia", { lat: 42.288, lng: -8.143 }), "ourense");
    assert.equal(paradaDe("valga", undefined), null);
    // Lejos de cualquier parada (Madrid): ninguna
    assert.equal(paradaDe("madrid", { lat: 40.4168, lng: -3.7038 }), null);
  });
});
