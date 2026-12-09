import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarLugar, conLugaresHabituales, habitualDe, nombreSinConcello } from "../src/lib/lugares-propagar";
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

test("un nombre parecido pero lejos, o de otro concello, no se toca", () => {
  const e = { concello: "Vigo", lugares: [{ nombre: "Auditorio Mar de Vigo", lat: 42.2, lng: -8.7, aprox: true }], inferido: ["coordenadas"] };
  assert.equal(conLugaresHabituales(e, habituales), e);
  const fuera = { concello: "Nigrán", lugares: [{ nombre: "Auditorio Municipal de Vigo", lat: 1, lng: 1 }] };
  assert.equal(conLugaresHabituales(fuera, habituales), fuera);
});

test("el importador del Auditorio usa el nombre del lugar habitual", () => {
  assert.equal(MAR_DE_VIGO.nombre, habituales[0].nombre);
  assert.equal(MAR_DE_VIGO.aprox, undefined);
});

test("el nombre sin el del concello", () => {
  assert.equal(nombreSinConcello("Coliseum A Coruña", "A Coruña"), "coliseum");
  assert.equal(nombreSinConcello("Palacio da Ópera da Coruña", "A Coruña"), "palacio da opera");
  assert.equal(nombreSinConcello("Palacio da Ópera A Coruña", "A Coruña"), "palacio da opera");
  assert.equal(nombreSinConcello("Auditorio Mar de Vigo", "Vigo"), "auditorio mar");
  assert.equal(nombreSinConcello("IFEVI", "Vigo"), "ifevi");
});

test("casa sin el nombre del concello aunque la fuente traiga otras coordenadas", () => {
  const coruna = [
    { nombre: "Coliseum A Coruña", concello: "A Coruña", lat: 43.3389, lng: -8.4098 },
    { nombre: "Palacio da Ópera", concello: "A Coruña", lat: 43.3622, lng: -8.4095 },
  ];
  const e = { concello: "A Coruña", lugares: [{ nombre: "Palacio da Ópera A Coruña", direccion: "Glorieta de América s/n", lat: 43.3386, lng: -8.4095 }] };
  assert.deepEqual(conLugaresHabituales(e, coruna).lugares, [{ nombre: "Palacio da Ópera", direccion: "Glorieta de América s/n", lat: 43.3622, lng: -8.4095 }]);
  assert.equal(habitualDe({ nombre: "Coliseum", lat: 0, lng: 0 }, "A Coruña", coruna)?.nombre, "Coliseum A Coruña");
});

test("un nombre parecido casa si está a menos de 150 m del lugar habitual", () => {
  const cerca = { nombre: "Auditorio Mar de Vigo", lat: 42.2318, lng: -8.7346 };
  assert.equal(habitualDe(cerca, "Vigo", habituales)?.nombre, "Auditorio Palacio de Congresos Mar de Vigo");
  // Cerca pero con un nombre que no se parece: no
  assert.equal(habitualDe({ ...cerca, nombre: "Bar O Recanto" }, "Vigo", habituales), undefined);
});

test("al fijar un lugar en /admin/lugares se corrigen también los eventos con su nombre sin el concello", () => {
  const coliseum = { nombre: "Coliseum A Coruña", concello: "A Coruña", lat: 43.3389, lng: -8.4098 };
  const e = { concello: "A Coruña", lugares: [{ nombre: "Coliseum", direccion: "Rúa Francisco Pérez Carballo 2", lat: 43.3386, lng: -8.4095 }] };
  assert.deepEqual(aplicarLugar(e, coliseum)?.lugares, [{ nombre: "Coliseum A Coruña", direccion: "Rúa Francisco Pérez Carballo 2", lat: 43.3389, lng: -8.4098 }]);
  // Otro concello, o un sitio que ya es otro lugar habitual: no
  assert.equal(aplicarLugar({ ...e, concello: "Vigo" }, coliseum), null);
  assert.equal(aplicarLugar(e, coliseum, undefined, new Set(["a coruna|coliseum"])), null);
});
