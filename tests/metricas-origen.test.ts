import assert from "node:assert/strict";
import { test } from "node:test";
import { campanaDe, filasDeHits, origenDe } from "../src/lib/metricas/modelo";
import { leerPeticion } from "../src/lib/metricas/peticion";
import { leerFichas } from "../src/lib/organizadores";
import { evento } from "./ayudas";

test("origen: marca propia, utm_source y página anterior", () => {
  assert.equal(origenDe("ig-bio", "https://www.google.com/"), "ig-bio");
  assert.equal(origenDe(null, "", "email"), "email");
  assert.equal(origenDe(null, "", "Instagram"), "instagram");
  assert.equal(origenDe(null, "https://www.google.es/"), "buscador");
  assert.equal(origenDe(null, "https://duckduckgo.com/"), "buscador");
  assert.equal(origenDe(null, "https://l.instagram.com/?u=x"), "instagram");
  assert.equal(origenDe(null, "https://www.concellodegondomar.org/axenda", null, "altofalante.es"), "otra-web");
  // Desde nuestra propia web no es una llegada
  assert.equal(origenDe(null, "https://altofalante.es/finde", null, "altofalante.es"), null);
  assert.equal(origenDe(null, ""), null);
});

test("campaña: solo utm limpios", () => {
  const p = new URLSearchParams("utm_source=email&utm_medium=outreach&utm_campaign=asociacions_2026-12");
  assert.equal(campanaDe(p), "email/outreach/asociacions_2026-12");
  assert.equal(campanaDe(new URLSearchParams("utm_source=Email")), "email//");
  assert.equal(campanaDe(new URLSearchParams("utm_campaign=x")), null);
  assert.equal(campanaDe(new URLSearchParams("utm_source=<script>")), null);
});

const NAVEGADOR = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const cab = () => new Headers({ "user-agent": NAVEGADOR, host: "axenda.test", origin: "https://axenda.test" });

test("petición: vía de los clics, campaña y organizador", () => {
  const r = leerPeticion(
    cab(),
    JSON.stringify({ e: [["clic", "a", "mapa"], ["vista", "b", "mapa"], ["clic", "c", "otra"]], c: ["email/outreach/x", "/gl/organizadores"], o: ["web", "concello-de-gondomar"] }),
  );
  assert.deepEqual(r, {
    pares: [["clic", "a", "mapa"], ["vista", "b"], ["clic", "c"]],
    campana: { campana: "email/outreach/x", ruta: "/gl/organizadores" },
    organizador: { accion: "web", slug: "concello-de-gondomar" },
  });
  assert.deepEqual(leerPeticion(cab(), JSON.stringify({ e: [], c: ["mal campaña", "/"], o: ["borrar", "x"] })), { estado: 204 });
});

test("los clics desde el mapa cuentan su vía pero no como clic de listado", () => {
  const e = evento({ slug: "magosto" });
  const filas = filasDeHits([{ tipo: "clic", evento: e, via: "mapa" }], "2026-12-04");
  assert.deepEqual(
    filas.map((f) => `${f.ambito}:${f.clave}`),
    ["via:mapa", "via-evento:mapa/magosto"],
  );
  const cal = filasDeHits([{ tipo: "clic", evento: e, via: "calendario" }], "2026-12-04");
  assert.ok(cal.some((f) => f.ambito === "via" && f.clave === "calendario"));
  assert.ok(cal.some((f) => f.ambito === "evento" && f.tipo === "clic"));
});

test("fichas de organizadores: solo enlaces http(s) y logos seguros", () => {
  const m = leerFichas({
    _ayuda: "comentario",
    buena: { web: "https://ejemplo.gal", instagram: "@asoc.vecinal" },
    otra: { instagram: "asoc_vecinal", logo: "/organizadores/logo.png" },
    mala: { web: "javascript:alert(1)" },
    logo: { logo: "//otro.com/x.png" },
  });
  assert.deepEqual([...m.keys()], ["buena", "otra"]);
  assert.equal(m.get("buena")?.instagram, "asoc.vecinal");
  assert.equal(m.get("otra")?.instagram, "asoc_vecinal");
});
