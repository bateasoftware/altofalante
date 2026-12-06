import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { distanciaKm, finSesion, hastaDelPeriodo, planesCerca, proximaSesion, textoKm } from "../src/lib/cerca";
import { evento } from "./ayudas";

// Punto de partida: Praza Paradela (Gondomar), el lugar de los eventos de prueba
const gondomar = { lat: 42.1115, lng: -8.7608 };
const vigo = { nombre: "Porta do Sol", lat: 42.2376, lng: -8.7247 }; // a unos 14 km
const baiona = { nombre: "Porto de Baiona", lat: 42.1203, lng: -8.8497 }; // a unos 7,4 km

describe("cerca de ti", () => {
  test("distancias aproximadas entre concellos", () => {
    assert.equal(distanciaKm(gondomar, gondomar), 0);
    const kmVigo = distanciaKm(gondomar, vigo);
    assert.ok(kmVigo > 13 && kmVigo < 15, `Gondomar–Vigo: ${kmVigo}`);
    const kmBaiona = distanciaKm(gondomar, baiona);
    assert.ok(kmBaiona > 7 && kmBaiona < 8, `Gondomar–Baiona: ${kmBaiona}`);
  });

  test("periodos: hoy, dos días (hoy y mañana) y una semana", () => {
    assert.equal(hastaDelPeriodo("2026-12-06", "hoy"), "2026-12-06");
    assert.equal(hastaDelPeriodo("2026-12-06", "2dias"), "2026-12-07");
    assert.equal(hastaDelPeriodo("2026-12-31", "semana"), "2027-01-06");
  });

  test("una sesión sin fin dura 2 horas; sin hora, todo el día", () => {
    assert.equal(finSesion({ inicio: "2026-12-06T10:00" }), "2026-12-06T12:00");
    assert.equal(finSesion({ inicio: "2026-12-06" }), "2026-12-06");
    assert.equal(finSesion({ inicio: "2026-12-06T10:00", fin: "2026-12-06T14:00" }), "2026-12-06T14:00");
  });

  test("hoy por la tarde no salen los planes de la mañana; los de todo el día sí", () => {
    const ahora = "2026-12-06T17:30";
    const r = planesCerca(
      [
        evento({ slug: "manana", sesiones: [{ inicio: "2026-12-06T11:00" }] }),
        evento({ slug: "comida-larga", sesiones: [{ inicio: "2026-12-06T13:00", fin: "2026-12-06T18:00" }] }),
        evento({ slug: "en-marcha", sesiones: [{ inicio: "2026-12-06T16:30" }] }),
        evento({ slug: "tarde", sesiones: [{ inicio: "2026-12-06T19:00" }] }),
        evento({ slug: "todo-el-dia", sesiones: [{ inicio: "2026-12-06" }] }),
        evento({ slug: "manana-dia-7", sesiones: [{ inicio: "2026-12-07T10:00" }] }),
      ],
      gondomar,
      5,
      "hoy",
      ahora,
    );
    assert.deepEqual(
      r.planes.map((x) => [x.e.slug, x.enCurso]),
      [
        ["comida-larga", true],
        ["en-marcha", true],
        ["todo-el-dia", false],
        ["tarde", false],
      ],
    );
  });

  test("dos días y una semana amplían el periodo; las sesiones ya pasadas se saltan", () => {
    const ahora = "2026-12-06T20:00";
    const ciclo = evento({ slug: "ciclo", sesiones: [{ inicio: "2026-12-06T10:00" }, { inicio: "2026-12-08T18:00" }] });
    const eventos = [evento({ slug: "manana", sesiones: [{ inicio: "2026-12-07T10:00" }] }), ciclo];
    assert.deepEqual(planesCerca(eventos, gondomar, 5, "2dias", ahora).planes.map((x) => x.e.slug), ["manana"]);
    const semana = planesCerca(eventos, gondomar, 5, "semana", ahora).planes;
    assert.deepEqual(semana.map((x) => x.e.slug), ["manana", "ciclo"]);
    assert.equal(semana[1].sesion.inicio, "2026-12-08T18:00");
    assert.equal(proximaSesion(ciclo, ahora, "2026-12-07"), null);
  });

  test("el radio filtra por el lugar más cercano del evento y, si no hay nada, dice a cuánto está lo más próximo", () => {
    const ahora = "2026-12-06T09:00";
    const enVigo = evento({ slug: "vigo", lugares: [vigo], sesiones: [{ inicio: "2026-12-06T12:00" }] });
    const enDosSitios = evento({ slug: "dos-sitios", lugares: [vigo, baiona], sesiones: [{ inicio: "2026-12-06T12:00" }] });
    const r10 = planesCerca([enVigo, enDosSitios], gondomar, 10, "hoy", ahora);
    assert.deepEqual(r10.planes.map((x) => x.e.slug), ["dos-sitios"]);
    assert.ok(r10.planes[0].km > 7 && r10.planes[0].km < 8);
    assert.equal(r10.masCercano, null);
    const r5 = planesCerca([enVigo, enDosSitios], gondomar, 5, "hoy", ahora);
    assert.equal(r5.planes.length, 0);
    assert.ok(r5.masCercano !== null && r5.masCercano > 7 && r5.masCercano < 8);
  });

  test("las exposiciones abiertas van aparte, por cercanía", () => {
    const ahora = "2026-12-06T12:00";
    const expo = (slug: string, lugar: typeof vigo, inicio: string, fin: string) =>
      evento({ slug, lugares: [lugar], categorias: ["cultura"], sesiones: [{ inicio, fin }] });
    const r = planesCerca(
      [
        expo("lejos", vigo, "2026-11-01", "2027-01-10"),
        expo("cerca", baiona, "2026-11-15", "2026-12-20"),
        expo("cerrada", baiona, "2026-10-01", "2026-12-05"),
        expo("abre-el-10", baiona, "2026-12-10", "2027-01-10"),
      ],
      gondomar,
      25,
      "semana",
      ahora,
    );
    assert.equal(r.planes.length, 0);
    assert.deepEqual(r.abiertas.map((x) => x.e.slug), ["cerca", "abre-el-10", "lejos"]);
  });

  test("texto de la distancia", () => {
    assert.equal(textoKm(0.04), "100 m");
    assert.equal(textoKm(0.84), "800 m");
    assert.equal(textoKm(1.25), "1,3 km");
    assert.equal(textoKm(12.4), "12 km");
  });
});
