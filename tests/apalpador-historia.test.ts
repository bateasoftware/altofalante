import { test } from "node:test";
import assert from "node:assert/strict";
import { cuentaApalpador } from "../src/lib/apalpador";

test("cuenta atrás de la historia del Apalpador", () => {
  assert.deepEqual(cuentaApalpador("2026-12-08"), { tipo: "faltan", noites: 16, ano: 2026 });
  assert.deepEqual(cuentaApalpador("2026-12-01"), { tipo: "faltan", noites: 23, ano: 2026 });
  assert.deepEqual(cuentaApalpador("2026-12-23"), { tipo: "faltan", noites: 1, ano: 2026 });
  assert.deepEqual(cuentaApalpador("2026-12-24"), { tipo: "hoxe", ano: 2026 });
  assert.deepEqual(cuentaApalpador("2026-12-31"), { tipo: "pasou", ano: 2026 });
  assert.deepEqual(cuentaApalpador("2027-01-06"), { tipo: "pasou", ano: 2026 });
  assert.equal(cuentaApalpador("2027-01-07"), null);
  assert.equal(cuentaApalpador("2026-11-30"), null);
});
