import assert from "node:assert/strict";
import { test } from "node:test";
import { firmaValida, firmar } from "../src/lib/redes/firma";

test("enlace firmado: vale con los mismos parámetros y caduca", () => {
  const ahora = 1_000_000;
  const q = firmar({ tipo: "finde", i: "0", slugs: "a,b" }, 24, ahora, "clave");
  assert.equal(firmaValida(q, ahora + 1000, "clave"), true);
  assert.equal(firmaValida(q, ahora + 25 * 3600_000, "clave"), false); // caducado
  assert.equal(firmaValida(q, ahora, "otra"), false);
  const cambiado = new URLSearchParams(q);
  cambiado.set("slugs", "a,b,c");
  assert.equal(firmaValida(cambiado, ahora, "clave"), false);
  const desordenado = new URLSearchParams([...q].reverse());
  assert.equal(firmaValida(desordenado, ahora, "clave"), true);
});
