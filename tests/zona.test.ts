import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { paradaDe } from "../src/lib/apalpador";
import { enZona } from "../src/lib/zona";

describe("zona y extras", () => {
  test("los concellos de data/lugares.json son la zona; el resto, extras", () => {
    assert.equal(enZona("Nigrán"), true);
    assert.equal(enZona("nigran"), true);
    assert.equal(enZona("Pontevedra"), true);
    assert.equal(enZona("Valga"), false);
    assert.equal(enZona("Cerdedo-Cotobade"), false);
    assert.equal(enZona(""), false);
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
