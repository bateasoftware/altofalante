import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generarICS, generarICSVarios } from "../src/lib/fechas";
import { limpiarGuardados, MAX_GUARDADOS } from "../src/lib/guardados";
import { resumenSemana } from "../src/lib/planes";
import { concellosCercanos } from "../src/lib/zona";
import { evento } from "./ayudas";

// 2026-11-26 es jueves: el fin de semana es 27 (viernes) a 29 (domingo)
const hoy = "2026-11-26";
const e = (slug: string, inicio: string, extra: Parameters<typeof evento>[0] = {}) => evento({ slug, sesiones: [{ inicio }], ...extra });

describe("páginas de concello", () => {
  test("resumen de la semana: hoy, finde, con niños y gratis, sin contar lo que pasó ni lo de después", () => {
    const r = resumenSemana(
      [
        e("ayer", "2026-11-25T20:00"),
        e("hoy", "2026-11-26T19:00", { precio: "Entrada libre" }),
        e("sabado", "2026-11-28T11:00", { categorias: ["infantil"] }),
        e("domingo", "2026-11-29T12:00", { precio: "5 €" }),
        e("miercoles", "2026-12-02T18:00"),
        e("lejos", "2026-12-10T18:00"),
      ],
      hoy,
    );
    assert.equal(r.semana, 4);
    assert.deepEqual(r.hoy.map((x) => x.slug), ["hoy"]);
    assert.equal(r.finde, 2);
    assert.equal(r.ninos, 1);
    assert.equal(r.gratis, 1);
    assert.equal(r.proximo, undefined);
  });

  test("sin nada hoy: lo próximo que viene", () => {
    const r = resumenSemana([e("lejos", "2026-12-10T18:00"), e("antes", "2026-12-01T18:00")], hoy);
    assert.equal(r.hoy.length, 0);
    assert.equal(r.proximo?.slug, "antes");
  });

  test("concellos cercanos: los más próximos primero, sin el propio", () => {
    const c = concellosCercanos("Nigrán", 3);
    assert.equal(c.length, 3);
    assert.ok(!c.some((x) => x.nombre === "Nigrán"));
    assert.ok(c.some((x) => x.nombre === "Baiona" || x.nombre === "Gondomar"));
    assert.ok(c[0].km <= c[1].km && c[1].km <= c[2].km);
    assert.deepEqual(concellosCercanos("Ourense"), []);
  });
});

describe("guardar planes", () => {
  test("solo slugs válidos, sin repetidos y con tope", () => {
    assert.deepEqual(limpiarGuardados(["a-1", "a-1", "Mal Slug", 3, "<x>", "b"]), ["a-1", "b"]);
    assert.deepEqual(limpiarGuardados("nada"), []);
    const muchos = Array.from({ length: MAX_GUARDADOS + 5 }, (_, i) => `e-${i}`);
    assert.equal(limpiarGuardados(muchos).length, MAX_GUARDADOS);
    assert.equal(limpiarGuardados(muchos).at(-1), `e-${MAX_GUARDADOS + 4}`);
  });

  test("un .ics con varios planes: una cabecera y un VEVENT por sesión", () => {
    const a = e("a", "2026-12-01T18:00");
    const b = e("b", "2026-12-02");
    const ics = generarICSVarios([
      { e: a, url: "https://altofalante.es/evento/a" },
      { e: b, url: "https://altofalante.es/evento/b" },
    ]);
    assert.equal(ics.match(/BEGIN:VCALENDAR/g)?.length, 1);
    assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2);
    assert.ok(ics.includes("UID:a-0@axenda") && ics.includes("UID:b-0@axenda"));
    assert.equal(generarICS(a, "https://altofalante.es/evento/a"), generarICSVarios([{ e: a, url: "https://altofalante.es/evento/a" }]));
  });
});
