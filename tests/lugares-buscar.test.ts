import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buscarLugares, dondeEsta } from "../src/lib/lugares-buscar";
import type { LugarConocido } from "../src/lib/lugares";

const l = (nombre: string, concello: string, parroquia?: string): LugarConocido => ({ nombre, concello, parroquia, lat: 42.1, lng: -8.7 });
const lista = [
  l("Auditorio Municipal de Nigrán", "Nigrán"),
  l("Auditorio Mar de Vigo", "Vigo"),
  l("Casa da Cultura", "Gondomar"),
  l("Casa da Cultura", "Baiona"),
  l("Praza do Concello", "Baiona", "Sabaris"),
];
const ver = (texto: string, concello = "") => buscarLugares(texto, concello, lista).map((x) => `${x.nombre} (${x.concello})`);

describe("buscar lugares habituales", () => {
  test("los del concello del evento, primero; mismo nombre en dos concellos se distinguen", () => {
    assert.deepEqual(ver("casa", "Baiona"), ["Casa da Cultura (Baiona)", "Casa da Cultura (Gondomar)"]);
    assert.deepEqual(ver("casa", "Gondomar"), ["Casa da Cultura (Gondomar)", "Casa da Cultura (Baiona)"]);
  });

  test("principio de palabra, sin tildes, y también por concello o parroquia", () => {
    assert.deepEqual(ver("audi nigran"), ["Auditorio Municipal de Nigrán (Nigrán)"]);
    assert.deepEqual(ver("auditorio vigo"), ["Auditorio Mar de Vigo (Vigo)"]);
    assert.deepEqual(ver("sabaris"), ["Praza do Concello (Baiona)"]);
    assert.deepEqual(ver("udito"), []);
    assert.deepEqual(ver("  "), []);
  });

  test("dónde está: concello y parroquia si es distinta", () => {
    assert.equal(dondeEsta(lista[4]), "Baiona · Sabaris");
    assert.equal(dondeEsta(l("X", "Baiona", "Baiona")), "Baiona");
  });
});
