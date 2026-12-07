import assert from "node:assert/strict";
import { test } from "node:test";
import { filasDePagina, filasDeUso, nombreCifra, seccionDe } from "../src/lib/metricas/modelo";
import { leerPeticion } from "../src/lib/metricas/peticion";

test("sección e idioma de una página, sin guardar la dirección exacta", () => {
  assert.deepEqual(seccionDe("/"), { seccion: "portada", idioma: "es" });
  assert.deepEqual(seccionDe("/gl"), { seccion: "portada", idioma: "gl" });
  assert.deepEqual(seccionDe("/evento/magosto-2026"), { seccion: "evento", idioma: "es" });
  assert.deepEqual(seccionDe("/gl/concello/vigo/finde"), { seccion: "concello/vigo/finde", idioma: "gl" });
  assert.deepEqual(seccionDe("/concello/baiona"), { seccion: "concello/baiona", idioma: "es" });
  assert.deepEqual(seccionDe("/apalpador"), { seccion: "apalpador", idioma: "es" });
  assert.deepEqual(seccionDe("/algo-raro"), { seccion: "otra", idioma: "es" });
  assert.equal(seccionDe("/admin/estadisticas"), null);
  assert.equal(seccionDe("/informe/x/y"), null);
  assert.deepEqual(
    filasDePagina("/gl/ninos", "2026-12-07").map((f) => `${f.ambito}:${f.clave}`),
    ["pagina:ninos", "idioma:gl"],
  );
});

test("usos: solo los de la lista", () => {
  assert.equal(filasDeUso("filtro:concello:vigo", "2026-12-07").length, 1);
  assert.equal(filasDeUso("apalpador:estrela", "2026-12-07").length, 1);
  assert.equal(filasDeUso("filtro:texto:lo que escriba alguien", "2026-12-07").length, 0);
  assert.equal(filasDeUso("apalpador:otra", "2026-12-07").length, 0);
});

test("la petición acepta página y usos", () => {
  const cab = new Headers({ "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", origin: "https://altofalante.es", host: "altofalante.es" });
  assert.deepEqual(leerPeticion(cab, '{"p":"/gl/finde","u":["filtro:cuando:finde","mal"]}'), { pares: [], pagina: "/gl/finde", usos: ["filtro:cuando:finde"] });
  assert.deepEqual(leerPeticion(cab, '{"p":"https://otra.web/"}'), { estado: 204 });
});

test("en el CSV, las llegadas no se llaman «visitas a la ficha»", () => {
  assert.equal(nombreCifra("origen", "vista"), "Llegadas desde fuera");
  assert.equal(nombreCifra("pagina", "vista"), "Páginas vistas");
  assert.equal(nombreCifra("evento", "vista"), "Visitas a la ficha");
});
