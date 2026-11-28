import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { alternativas, esIdioma, ruta, separarIdioma } from "../src/lib/i18n/idiomas";
import { TEXTOS } from "../src/lib/i18n/textos";
import { fechaCorta, fechaLarga, nombreMes } from "../src/lib/fechas";
import { nombreCategoria, CATEGORIAS } from "../src/lib/categorias";
import type { Categoria } from "../src/lib/tipos";

describe("idiomas de la web", () => {
  test("el castellano no lleva prefijo y el gallego va bajo /gl", () => {
    assert.equal(ruta("es", "/"), "/");
    assert.equal(ruta("gl", "/"), "/gl");
    assert.equal(ruta("es", "/concello/baiona"), "/concello/baiona");
    assert.equal(ruta("gl", "/concello/baiona"), "/gl/concello/baiona");
    assert.equal(ruta("gl", "/exposiciones?concello=vigo"), "/gl/exposiciones?concello=vigo");
    assert.equal(ruta("gl", "/?cuando=finde"), "/gl?cuando=finde");
  });
  test("se separa el prefijo de idioma de una dirección", () => {
    assert.deepEqual(separarIdioma("/gl"), { lang: "gl", path: "/" });
    assert.deepEqual(separarIdioma("/gl/evento/x"), { lang: "gl", path: "/evento/x" });
    assert.deepEqual(separarIdioma("/es/evento/x"), { lang: "es", path: "/evento/x" });
    assert.deepEqual(separarIdioma("/evento/x"), { lang: "es", path: "/evento/x" });
    assert.deepEqual(separarIdioma("/glorieta"), { lang: "es", path: "/glorieta" });
  });
  test("hreflang: cada versión apunta a las dos", () => {
    const a = alternativas("gl", "/concello/baiona");
    assert.equal(a.canonical, "/gl/concello/baiona");
    assert.deepEqual(a.languages, { es: "/concello/baiona", gl: "/gl/concello/baiona", "x-default": "/concello/baiona" });
    assert.equal(esIdioma("gl") && esIdioma("es") && !esIdioma("en"), true);
  });
  test("fechas en gallego", () => {
    assert.equal(fechaLarga("2026-11-27T17:00", "gl"), "venres 27 de novembro");
    assert.equal(fechaLarga("2026-11-27T17:00"), "viernes 27 de noviembre");
    assert.equal(fechaCorta("2026-06-02", "gl"), "2 xuñ");
    assert.equal(fechaCorta("2026-06-02"), "2 jun");
    assert.equal(nombreMes(2026, 5, "gl"), "Maio 2026");
  });
  test("las categorías tienen nombre en los dos idiomas", () => {
    for (const c of Object.keys(CATEGORIAS) as Categoria[]) {
      assert.ok(nombreCategoria(c, "es") && nombreCategoria(c, "gl"), c);
    }
    assert.equal(nombreCategoria("navidad", "gl"), "Nadal");
  });
  test("el gallego no deja textos en castellano sin traducir por descuido", () => {
    const es = JSON.stringify(Object.keys(TEXTOS.es));
    const gl = JSON.stringify(Object.keys(TEXTOS.gl));
    assert.equal(es, gl);
    assert.notEqual(TEXTOS.gl.lema, TEXTOS.es.lema);
    assert.equal(TEXTOS.gl.planes.finde.titulo("Baiona"), "Que facer este fin de semana en Baiona");
  });
});
