import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { metricasTurso } from "../src/lib/metricas/almacen";
import { ctr, fraseInforme, ranking, semanal, tokenInforme, tokenValido, totales, totalesVacios } from "../src/lib/metricas/informes";
import { esBot, esDestacado, filasDeHits } from "../src/lib/metricas/modelo";
import { evento } from "./ayudas";

const e1 = evento({ slug: "magosto-2026", concello: "Nigrán", organizadores: ["ANPA Panxón", "Concello de Nigrán"], categorias: ["gastronomia", "infantil"] });
const e2 = evento({ slug: "concierto-2026", concello: "Baiona", categorias: ["musica"], destacado_hasta: "2026-12-31" });

describe("filasDeHits", () => {
  test("agrega por evento, organizador, concello, categoría, segmento y total", () => {
    const f = filasDeHits([{ tipo: "vista", evento: e1 }, { tipo: "vista", evento: e1 }, { tipo: "como-llegar", evento: e1 }], "2026-11-25");
    const n = (ambito: string, clave: string, tipo = "vista") => f.find((x) => x.ambito === ambito && x.clave === clave && x.tipo === tipo)?.n;
    assert.equal(n("total", "todo"), 2);
    assert.equal(n("evento", "magosto-2026"), 2);
    assert.equal(n("concello", "nigran"), 2);
    assert.equal(n("organizador", "anpa-panxon"), 2);
    assert.equal(n("organizador", "concello-de-nigran"), 2);
    assert.equal(n("categoria", "infantil"), 2);
    assert.equal(n("segmento", "normal"), 2);
    assert.equal(n("evento", "magosto-2026", "como-llegar"), 1);
  });
  test("el destacado se cuenta aparte mientras dura", () => {
    assert.equal(filasDeHits([{ tipo: "impresion", evento: e2 }], "2026-12-31").find((x) => x.ambito === "segmento")?.clave, "destacado");
    assert.equal(filasDeHits([{ tipo: "impresion", evento: e2 }], "2027-01-01").find((x) => x.ambito === "segmento")?.clave, "normal");
    assert.equal(esDestacado({}, "2026-01-01"), false);
  });
});

test("esBot filtra buscadores, previsualizaciones y herramientas, no navegadores", () => {
  for (const ua of [null, "", "Googlebot/2.1 (+http://www.google.com/bot.html)", "WhatsApp/2.23", "facebookexternalhit/1.1", "curl/8.4.0", "python-requests/2.31", "Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/120.0", "Mozilla/5.0 Chrome-Lighthouse"])
    assert.equal(esBot(ua), true, String(ua));
  assert.equal(esBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"), false);
});

describe("informes", () => {
  const filas = [
    ...filasDeHits([{ tipo: "vista", evento: e1 }, { tipo: "vista", evento: e1 }, { tipo: "impresion", evento: e1 }, { tipo: "vista", evento: e2 }], "2026-11-24"),
    ...filasDeHits([{ tipo: "vista", evento: e2 }, { tipo: "vista", evento: e2 }, { tipo: "vista", evento: e2 }], "2026-11-10"),
  ];
  test("totales, ranking y semanas", () => {
    assert.equal(totales(filas).vista, 6);
    assert.deepEqual(ranking(filas, "evento").map((r) => [r.clave, r.t.vista]), [["concierto-2026", 4], ["magosto-2026", 2]]);
    const s = semanal(filas, "2026-11-25", 3);
    assert.deepEqual(s.map((x) => [x.lunes, x.t.vista]), [["2026-11-09", 3], ["2026-11-16", 0], ["2026-11-23", 3]]);
  });
  test("CTR solo con suficientes apariciones", () => {
    assert.equal(ctr({ ...totalesVacios(), impresion: 200, clic: 9 }), 4.5);
    assert.equal(ctr({ ...totalesVacios(), impresion: 10, clic: 5 }), null);
  });
  test("frase en singular", () => {
    assert.equal(
      fraseInforme("Cine", { ...totalesVacios(), impresion: 1, vista: 1, "como-llegar": 1, compartir: 2 }),
      "Tu evento «Cine» apareció 1 vez en la agenda y tuvo 1 visita; 1 persona pidió cómo llegar, 2 lo compartieron.",
    );
  });

  test("frase para el organizador", () => {
    assert.equal(
      fraseInforme("Magosto", { ...totalesVacios(), impresion: 120, vista: 40, "como-llegar": 7 }),
      "Tu evento «Magosto» apareció 120 veces en la agenda y tuvo 40 visitas; 7 pidieron cómo llegar.",
    );
  });
  test("enlace secreto: firma por organizador y depende de la clave", () => {
    const env = { INFORMES_SECRETO: "x".repeat(32) };
    const t = tokenInforme("anpa-panxon", env);
    assert.equal(t.length, 24);
    assert.ok(tokenValido("anpa-panxon", t, env));
    assert.ok(!tokenValido("otro", t, env));
    assert.ok(!tokenValido("anpa-panxon", t, { INFORMES_SECRETO: "y".repeat(32) }));
    assert.ok(!tokenValido("anpa-panxon", t, {}), "sin clave configurada no vale ningún enlace");
  });
});

test("metricasTurso suma contadores y filtra por ámbito (libSQL real en memoria)", async () => {
  const c = createClient({ url: ":memory:" });
  const m = metricasTurso(async () => c);
  const filas = filasDeHits([{ tipo: "vista", evento: e1 }], "2026-11-25");
  await m.registrar(filas);
  await m.registrar(filas);
  const leidas = await m.leer("2026-11-01", { ambito: "evento", clave: "magosto-2026" });
  assert.deepEqual(leidas, [{ dia: "2026-11-25", ambito: "evento", clave: "magosto-2026", tipo: "vista", n: 2 }]);
  assert.equal((await m.leer("2026-12-01")).length, 0);
});

describe("evolución de las visitas", () => {
  const fila = (dia: string, n: number) => ({ dia, ambito: "total" as const, clave: "todo", tipo: "vista" as const, n });
  test("periodo corto: por días, empezando en el primer día con datos (al menos 7)", async () => {
    const { evolucion } = await import("../src/lib/metricas/informes");
    const r = evolucion([fila("2026-11-27", 5), fila("2026-11-29", 3)], "2026-10-31", "2026-11-29");
    assert.equal(r.porSemana, false);
    assert.equal(r.puntos.length, 7);
    assert.deepEqual(r.puntos.at(-1), { clave: "2026-11-29", valor: 3 });
    assert.equal(r.puntos.reduce((s, p) => s + p.valor, 0), 8);
  });
  test("periodo largo: por semanas (lunes)", async () => {
    const { evolucion } = await import("../src/lib/metricas/informes");
    const r = evolucion([fila("2026-09-02", 1), fila("2026-11-24", 4), fila("2026-11-29", 2)], "2026-08-31", "2026-11-29");
    assert.equal(r.porSemana, true);
    assert.equal(r.puntos[0].clave, "2026-08-31");
    assert.deepEqual(r.puntos.at(-1), { clave: "2026-11-23", valor: 6 });
  });
});

describe("no contar mis visitas", () => {
  test("el parámetro de la dirección activa y desactiva la marca y se quita de la URL", async () => {
    const guardado = new Map<string, string>();
    const eventos: string[] = [];
    const url = { href: "https://altofalante.es/?no-contar=1&cuando=finde#x" };
    // Un navegador mínimo
    Object.assign(globalThis, {
      localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) },
      window: {
        location: { get href() { return url.href; } },
        history: { replaceState: (_a: unknown, _b: string, u: string) => void (url.href = `https://altofalante.es${u}`) },
        dispatchEvent: (e: { type: string }) => void eventos.push(e.type),
      },
    });
    const { aplicarParametroNoContar, noContar, noContarPorDefecto, fijarNoContar } = await import("../src/lib/metricas/sin-contar");
    assert.equal(noContar(), false);
    assert.equal(aplicarParametroNoContar(), true);
    assert.equal(noContar(), true);
    assert.equal(url.href, "https://altofalante.es/?cuando=finde#x");
    assert.equal(aplicarParametroNoContar(), false); // ya sin parámetro
    url.href = "https://altofalante.es/?no-contar=0";
    aplicarParametroNoContar();
    assert.equal(noContar(), false);
    // Al abrir el panel se activa, salvo que se haya apagado a propósito
    noContarPorDefecto();
    assert.equal(guardado.get("altofalante-no-contar"), "0");
    guardado.delete("altofalante-no-contar");
    noContarPorDefecto();
    assert.equal(noContar(), true);
    fijarNoContar(false);
    assert.equal(noContar(), false);
  });
});

import { filasDeLlegada, origenDe } from "../src/lib/metricas/modelo";
import { leerPeticion as leer } from "../src/lib/metricas/peticion";
import { csv } from "../src/lib/csv";

describe("llegadas desde redes", () => {
  test("origen: la marca de nuestros enlaces o la página anterior", () => {
    assert.equal(origenDe("ig-historia", ""), "ig-historia");
    assert.equal(origenDe("ig-bio", "https://l.instagram.com/"), "ig-bio");
    assert.equal(origenDe("tt-bio", ""), "tt-bio");
    assert.equal(origenDe(null, "https://www.tiktok.com/"), "tiktok");
    assert.equal(origenDe(null, "https://m.youtube.com/"), "youtube");
    assert.equal(origenDe(null, "", "TikTok"), "tiktok");
    assert.equal(origenDe(null, "https://l.instagram.com/?u=x"), "instagram");
    assert.equal(origenDe("cualquiera", "https://m.facebook.com/"), "facebook");
    assert.equal(origenDe(null, "https://www.google.com/"), "buscador");
    assert.equal(origenDe(null, ""), null);
    // Una web que se hace pasar por Instagram es «otra web», no Instagram
    assert.equal(origenDe(null, "https://instagram.com.malo.example/"), "otra-web");
  });

  test("filas: la llegada y, si fue a una ficha, también para ese evento", () => {
    assert.deepEqual(filasDeLlegada("ig-historia", "magosto-2026", "2026-12-03"), [
      { dia: "2026-12-03", ambito: "origen", clave: "ig-historia", tipo: "vista", n: 1 },
      { dia: "2026-12-03", ambito: "origen-evento", clave: "ig-historia/magosto-2026", tipo: "vista", n: 1 },
    ]);
    assert.equal(filasDeLlegada("facebook", null, "2026-12-03").length, 1);
  });

  test("la petición acepta una llegada sola y descarta orígenes desconocidos", () => {
    const cab = new Headers({ "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15", origin: "https://altofalante.es", host: "altofalante.es" });
    assert.deepEqual(leer(cab, '{"e":[],"l":["ig-historia","magosto-2026"]}'), { pares: [], llegada: { origen: "ig-historia", slug: "magosto-2026" } });
    assert.deepEqual(leer(cab, '{"e":[],"l":["ig-bio","../x"]}'), { pares: [], llegada: { origen: "ig-bio", slug: null } });
    assert.deepEqual(leer(cab, '{"e":[],"l":["myspace",""]}'), { estado: 204 });
  });
});

describe("csv", () => {
  test("separado por punto y coma, con BOM y sin fórmulas", () => {
    assert.equal(csv([["a", 1], ["=SUMA(A1)", 'di "hola"']]), '﻿"a";1\r\n"\'=SUMA(A1)";"di ""hola"""\r\n');
  });
});
