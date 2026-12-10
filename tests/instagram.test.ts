import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { candidatos, elegir, etiquetas, textoPublicacion, textoRango, usarCartel } from "../src/lib/instagram";
import { evento } from "./ayudas";

// 2026-12-03 es jueves: el fin de semana es 4–6 de diciembre
const hoy = "2026-12-03";
const e = (slug: string, inicio: string, extra: Parameters<typeof evento>[0] = {}) => evento({ slug, sesiones: [{ inicio }], ...extra });

describe("publicaciones de Instagram", () => {
  test("rango en texto", () => {
    assert.equal(textoRango("2026-12-04", "2026-12-06", "es"), "4–6 de diciembre");
    assert.equal(textoRango("2026-11-29", "2026-12-05", "gl"), "29 de novembro – 5 de decembro");
  });

  test("va el mismo cartel que en la web, venga por donde venga y en cualquier formato", () => {
    const base = { canal: "whatsapp" as const, recibido: "2026-11-19T09:52" };
    assert.equal(usarCartel({ cartel: "/carteles/a.jpg", fuente: base }), true);
    assert.equal(usarCartel({ cartel: "/carteles/a.webp", fuente: base }), true);
    assert.equal(usarCartel({ cartel: "/carteles/a.jpg", fuente: { ...base, canal: "manual" } }), true);
    assert.equal(usarCartel({ cartel: undefined, fuente: base }), false);
  });

  test("entran los del fin de semana; si no caben, primero promocionados y destacados, y van por fecha", () => {
    const lista = candidatos(
      [
        e("jueves", "2026-12-03T20:00"),
        e("v1", "2026-12-04T18:00"),
        e("s1", "2026-12-05T11:00"),
        e("s2", "2026-12-05T12:00"),
        e("promo", "2026-12-06T19:00", { promocionado_hasta: "2026-12-06" }),
        e("dest", "2026-12-06T12:00", { destacado_hasta: "2026-12-06" }),
        e("lunes", "2026-12-07T10:00"),
      ],
      "finde",
      hoy,
    );
    assert.deepEqual(lista.map((p) => p.e.slug), ["v1", "s1", "s2", "promo", "dest"]);
    const { dentro, fuera } = elegir(lista, hoy, [], 3);
    assert.deepEqual(dentro.map((p) => p.e.slug), ["v1", "promo", "dest"]);
    assert.deepEqual(fuera.map((p) => p.e.slug), ["s1", "s2"]);
    assert.deepEqual(elegir(lista, hoy, ["v1"], 3).dentro.map((p) => p.e.slug), ["s1", "promo", "dest"]);
  });

  test("el texto lista los planes, marca la publicidad y lleva enlace y etiquetas", () => {
    const lista = candidatos(
      [e("a", "2026-12-05T11:00", { titulo: "Cuentacuentos", categorias: ["infantil"], concello: "Nigrán" }), e("b", "2026-12-06T19:00", { titulo: "Mercado", promocionado_hasta: "2026-12-06" })],
      "finde",
      hoy,
    );
    const t = textoPublicacion({ tipo: "finde", lang: "es", hoy, dentro: lista, total: 3 });
    assert.match(t, /^🗓️ Plan de finde en la provincia de Pontevedra · 4–6 de diciembre/);
    assert.match(t, /▸ Sábado 5 · 11:00 — Cuentacuentos/);
    assert.match(t, /Mercado \(promocionado\)/);
    assert.match(t, /…y 1 plan más en la web\./);
    assert.match(t, /altofalante\.es\/finde/);
    assert.match(t, /#Nigrán/);
    assert.match(t, /#PlanesConNiños/);
    const gl = textoPublicacion({ tipo: "finde", lang: "gl", hoy, dentro: lista, total: 2 });
    assert.match(gl, /Plan de fin de semana na provincia de Pontevedra · 4–6 de decembro/);
    assert.match(gl, /altofalante\.es\/gl\/finde/);
    assert.ok(etiquetas(lista, "finde", "es").split(" ").length <= 12);
  });
});

describe("Instagram e inscripciones", () => {
  test("un campamento cuya inscripción acaba el finde entra con su aviso", () => {
    const camp = evento({ slug: "camp", titulo: "Campamento de Navidad", sesiones: [{ inicio: "2026-12-22", fin: "2027-01-05" }], inscripcion: { hasta: "2026-12-05" } });
    const lista = candidatos([camp], "finde", "2026-12-03");
    assert.deepEqual(lista.map((p) => [p.e.slug, p.inscripcion]), [["camp", true]]);
    const t = textoPublicacion({ tipo: "finde", lang: "es", hoy: "2026-12-03", dentro: lista, total: 1 });
    assert.match(t, /Campamento de Navidad \(inscripción hasta el sábado 5\)/);
    assert.match(t, /22 de diciembre – 5 de enero/);
  });
});

import { leerColaboradores, resumenDescripcion, zonaPublicacion } from "../src/lib/instagram";

describe("Instagram: zona, colaboradores y «Un plan»", () => {
  test("la zona dice si entran los grandes de Galicia", () => {
    assert.equal(zonaPublicacion("es", "", [{ e: { concello: "Vigo" } }]), "en la provincia de Pontevedra");
    assert.equal(zonaPublicacion("gl", "", [{ e: { concello: "Vigo" } }, { e: { concello: "A Coruña" } }]), "en Pontevedra e os grandes de Galicia");
    assert.equal(zonaPublicacion("es", "", [{ e: { concello: "Santiago de Compostela" } }]), "en Galicia");
    assert.equal(zonaPublicacion("es", "c:vigo", [{ e: { concello: "Vigo" } }]), "");
  });

  test("cuentas para etiquetar", () => {
    assert.deepEqual(leerColaboradores("@SalaCapitol, grupo.oficial  @salacapitol mal@cuenta"), ["salacapitol", "grupo.oficial"]);
    assert.equal(leerColaboradores("a b c d e f g").length, 5);
  });

  test("resumen de la descripción", () => {
    assert.equal(resumenDescripcion("Corto."), "Corto.");
    const largo = `${"Primera frase bastante larga para el resumen del evento. ".repeat(3)}${"palabra ".repeat(60)}`;
    const r = resumenDescripcion(largo);
    assert.ok(r.length <= 280);
    assert.match(r, /\.$/);
  });
});
