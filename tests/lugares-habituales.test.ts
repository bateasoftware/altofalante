import { test } from "node:test";
import assert from "node:assert/strict";
import { conLugaresHabituales } from "../src/lib/lugares-propagar";
import { MAR_DE_VIGO } from "../src/lib/importar/wordpress";

const habituales = [
  { nombre: "Auditorio Palacio de Congresos Mar de Vigo", concello: "Vigo", lat: 42.2314, lng: -8.7344 },
  { nombre: "Auditorio Municipal de Vigo", concello: "Vigo", lat: 42.1, lng: -8.1 },
];

test("al importar, un sitio con el nombre de un lugar habitual toma sus coordenadas y deja de ser aproximado", () => {
  const e = { concello: "Vigo", lugares: [{ nombre: "auditorio palacio de congresos MAR DE VIGO", lat: 42.2, lng: -8.7, aprox: true }], inferido: ["resumen", "coordenadas"] };
  const r = conLugaresHabituales(e, habituales);
  assert.deepEqual(r.lugares, [{ nombre: "Auditorio Palacio de Congresos Mar de Vigo", lat: 42.2314, lng: -8.7344 }]);
  assert.deepEqual(r.inferido, ["resumen"]);
});

test("solo con el nombre igual y del mismo concello: un nombre parecido no se toca", () => {
  const e = { concello: "Vigo", lugares: [{ nombre: "Auditorio Mar de Vigo", lat: 42.2, lng: -8.7, aprox: true }], inferido: ["coordenadas"] };
  assert.equal(conLugaresHabituales(e, habituales), e);
  const fuera = { concello: "Nigrán", lugares: [{ nombre: "Auditorio Municipal de Vigo", lat: 1, lng: 1 }] };
  assert.equal(conLugaresHabituales(fuera, habituales), fuera);
});

test("el importador del Auditorio usa el nombre del lugar habitual", () => {
  assert.equal(MAR_DE_VIGO.nombre, habituales[0].nombre);
  assert.equal(MAR_DE_VIGO.aprox, undefined);
});
