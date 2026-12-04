import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { candidatos, enlaceConOrigen, esGratis, leerFiltro, paginaWeb, rangoPublicacion, textoHistorias, textoPublicacion, textoSticker, tituloPublicacion, MAX_TEXTO_STICKER } from "../src/lib/instagram";
import { evento } from "./ayudas";

// 2026-12-03 es jueves
const hoy = "2026-12-03";

describe("Instagram: temas e historias", () => {
  const lista = [
    evento({ slug: "cuentos", concello: "Baiona", categorias: ["infantil"], sesiones: [{ inicio: "2026-12-05T11:00" }] }),
    evento({ slug: "concierto", concello: "Nigrán", categorias: ["musica"], precio: "Entrada libre", sesiones: [{ inicio: "2026-12-05T21:00" }] }),
    evento({ slug: "mercadillo", concello: "Baiona", categorias: ["navidad"], precio: "10 €", sesiones: [{ inicio: "2026-12-06T12:00" }] }),
    evento({ slug: "hoy", concello: "Gondomar", sesiones: [{ inicio: "2026-12-03T19:00" }] }),
  ];

  test("filtros válidos", () => {
    assert.equal(leerFiltro("ninos"), "ninos");
    assert.equal(leerFiltro("c:baiona"), "c:baiona");
    assert.equal(leerFiltro("c:../x"), "");
    assert.equal(leerFiltro("otro"), "");
  });

  test("gratis solo si el cartel lo dice", () => {
    assert.equal(esGratis({ precio: "Gratuito" }), true);
    assert.equal(esGratis({ precio: "Entrada libre" }), true);
    assert.equal(esGratis({ precio: "De balde" }), true);
    assert.equal(esGratis({ precio: "0 €" }), true);
    assert.equal(esGratis({ precio: "10 €" }), false);
    assert.equal(esGratis({}), false);
  });

  test("el carrusel se queda con los planes del tema o del concello", () => {
    assert.deepEqual(candidatos(lista, "finde", hoy, "ninos").map((p) => p.e.slug), ["cuentos"]);
    assert.deepEqual(candidatos(lista, "finde", hoy, "gratis").map((p) => p.e.slug), ["concierto"]);
    assert.deepEqual(candidatos(lista, "finde", hoy, "navidad").map((p) => p.e.slug), ["mercadillo"]);
    assert.deepEqual(candidatos(lista, "finde", hoy, "c:baiona").map((p) => p.e.slug), ["cuentos", "mercadillo"]);
  });

  test("título y página de la web según el tema", () => {
    assert.equal(tituloPublicacion("finde", "es", "ninos"), "Plan de finde con niños");
    assert.equal(tituloPublicacion("semana", "gl", "c:a-guarda", "A Guarda"), "Esta semana en A Guarda");
    assert.equal(paginaWeb("finde", "c:baiona"), "/concello/baiona/finde");
    assert.equal(paginaWeb("semana", "ninos"), "/ninos");
    assert.equal(paginaWeb("inscripciones"), "/inscripciones");
    const texto = textoPublicacion({ tipo: "finde", lang: "es", hoy, dentro: candidatos(lista, "finde", hoy, "c:baiona"), total: 2, filtro: "c:baiona", nombreConcello: "Baiona" });
    assert.match(texto, /^🗓️ Plan de finde en Baiona · 4–6 de diciembre/);
    assert.match(texto, /\/concello\/baiona\/finde/);
  });

  test("historias de hoy: solo hoy y un enlace marcado por historia", () => {
    assert.deepEqual(rangoPublicacion("hoy", hoy), [hoy, hoy]);
    const dentro = candidatos(lista, "hoy", hoy);
    assert.deepEqual(dentro.map((p) => p.e.slug), ["hoy"]);
    const t = textoHistorias({ lang: "gl", dentro });
    assert.match(t, /1\. Portada\n {3}https:\/\/[^\s]+\/gl\/\?de=ig-historia/);
    assert.match(t, /2\. .+\n {3}https:\/\/[^\s]+\/gl\/evento\/hoy\?de=ig-historia/);
    assert.match(enlaceConOrigen("/finde", "ig-bio"), /\/finde\?de=ig-bio$/);
  });
});

describe("textoSticker", () => {
  test("deja igual un título corto", () => {
    assert.equal(textoSticker("Concierto en Baiona"), "Concierto en Baiona");
  });
  test("corta un título largo por una palabra y añade …", () => {
    const t = textoSticker("Festival de panxoliñas e vilancicos tradicionais de Nigrán");
    assert.ok(t.length <= MAX_TEXTO_STICKER, t);
    assert.equal(t, "Festival de panxoliñas e…");
  });
  test("no deja comas ni guiones antes de los puntos suspensivos", () => {
    assert.equal(textoSticker("Obradoiro infantil, contacontos e merenda"), "Obradoiro infantil…");
  });
});
