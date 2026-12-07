import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { almacenLocal } from "../src/lib/almacen";
import { claveEntidad, compararNombres, EntidadSchema, filasCsv, fusionar, sinRespuesta, tocaHoy, usuarioInstagram, type Entidad } from "../src/lib/entidades";
import { accesoDe, desdeFila, leerCsv, mismoCorreo, tipoDe } from "../src/lib/entidades-importar";

const base = (o: Partial<Entidad> = {}): Entidad => ({
  id: "1",
  nombre: "Sala Rouge",
  tipo: "sala",
  concello: "Vigo",
  prioridad: "media",
  estado: "sin-contactar",
  comercial: "ninguno",
  etiquetas: [],
  historial: [],
  creado: "2026-12-07T10:00:00Z",
  actualizado: "2026-12-07T10:00:00Z",
  ...o,
});

describe("contactos", () => {
  test("usuario de Instagram desde enlace o @", () => {
    assert.equal(usuarioInstagram("https://www.instagram.com/Teatro_Ensalle/?hl=es"), "teatro_ensalle");
    assert.equal(usuarioInstagram("@rougesoundclub"), "rougesoundclub");
    assert.equal(usuarioInstagram("no vale con espacios"), undefined);
    assert.equal(usuarioInstagram(""), undefined);
  });

  test("misma entidad sin tildes ni mayúsculas", () => {
    assert.equal(claveEntidad({ nombre: "Asociación Veciñal", concello: "Nigrán" }), claveEntidad({ nombre: "ASOCIACION VECIÑAL", concello: "nigran" }));
  });

  test("orden igual en servidor y navegador (sin localeCompare)", () => {
    assert.deepEqual(["Ásubio", "Abella", "auga"].sort(compararNombres), ["Abella", "Ásubio", "auga"]);
  });

  test("toca hoy y sin respuesta", () => {
    assert.equal(tocaHoy(base({ proximo_fecha: "2026-12-07" }), "2026-12-07"), true);
    assert.equal(tocaHoy(base({ proximo_fecha: "2026-12-08" }), "2026-12-07"), false);
    assert.equal(tocaHoy(base({ proximo_fecha: "2026-12-01", estado: "descartado" }), "2026-12-07"), false);
    const escrita = base({ estado: "contactado", historial: [{ fecha: "2026-11-25", canal: "email", texto: "Correo" }] });
    assert.equal(sinRespuesta(escrita, "2026-12-07"), true);
    assert.equal(sinRespuesta(escrita, "2026-11-30"), false);
  });

  test("fusionar rellena lo vacío, suma historial y el estado solo avanza", () => {
    const actual = base({ estado: "respondio", email: "a@b.es", etiquetas: ["locales"], historial: [{ fecha: "2026-12-05", canal: "email", texto: "Hola" }] });
    const nueva = base({ id: "2", estado: "contactado", email: "otro@b.es", web: "https://rouge.es", etiquetas: ["provincia"], historial: [{ fecha: "2026-12-05", canal: "email", texto: "Hola" }, { fecha: "2026-12-06", canal: "instagram", texto: "DM" }] });
    const r = fusionar(actual, nueva);
    assert.equal(r.id, "1");
    assert.equal(r.estado, "respondio");
    assert.equal(r.email, "a@b.es");
    assert.equal(r.web, "https://rouge.es");
    assert.deepEqual(r.etiquetas, ["locales", "provincia"]);
    assert.deepEqual(r.historial.map((n) => n.texto), ["DM", "Hola"]);
  });

  test("CSV: una fila por contacto, sin arroba que Excel tome por fórmula", () => {
    const f = filasCsv([base({ instagram: "rougesoundclub", historial: [{ fecha: "2026-12-06", canal: "instagram", texto: "DM" }] })]);
    assert.equal(f.length, 2);
    assert.ok(f[1].includes("rougesoundclub"));
    assert.ok(f[1].includes("2026-12-06 (Instagram): DM"));
  });
});

describe("importar listados", () => {
  test("CSV con «;», comillas y BOM", () => {
    const filas = leerCsv('﻿nombre;notas\n"Sala; con punto y coma";"Dice ""hola"""\r\nOtra;\n');
    assert.deepEqual(filas, [
      { nombre: "Sala; con punto y coma", notas: 'Dice "hola"' },
      { nombre: "Otra", notas: "" },
    ]);
  });

  test("tipo y acceso", () => {
    assert.equal(tipoDe("Sala de conciertos"), "sala");
    assert.equal(tipoDe("Sala de teatro"), "teatro");
    assert.equal(tipoDe("Bar con música en directo"), "bar");
    assert.equal(tipoDe("Deportiva"), "deporte");
    assert.equal(tipoDe("Veciñal"), "asociacion");
    assert.equal(accesoDe("API + JSON-LD + iCal"), "api");
    assert.equal(accesoDe("Solo con JavaScript"), "js");
    assert.equal(accesoDe("Bloqueada (403)"), "bloqueada");
    assert.equal(accesoDe(""), undefined);
  });

  test("mismo correo aunque cambien los puntos", () => {
    assert.ok(mismoCorreo("concelleria.deportes@baiona.gal", "concelleriadeportes@baiona.gal"));
    assert.ok(!mismoCorreo("a@baiona.gal", "a@nigran.gal"));
  });

  test("fila de difusión ya enviada: contactado, con la nota del envío y sin «borrador»", () => {
    const e = desdeFila(
      { prioridad: "alta", concello: "Nigrán", tipo: "Cultural", nombre: "Asociación X", email: "x.y@gmail.com", telefono: "", enlace: "https://facebook.com/x", notas: "Borrador en Gmail (2026-12-04), sin enviar" },
      { etiqueta: "asociaciones", enviados: { correos: ["xy@gmail.com"], fecha: "2026-12-04", texto: "Correo de presentación" } },
    )!;
    assert.equal(EntidadSchema.safeParse(e).success, true);
    assert.equal(e.estado, "contactado");
    assert.equal(e.facebook, "https://facebook.com/x");
    assert.equal(e.notas, undefined);
    assert.deepEqual(e.historial, [{ fecha: "2026-12-04", canal: "email", texto: "Correo de presentación" }]);
  });

  test("fila de locales de la provincia: contacto con teléfono, acceso y fuente", () => {
    const e = desdeFila(
      { concello: "Vigo", nombre: "Auditorio Mar de Vigo", tipo: "Auditorio", web: "https://auditoriomardevigo.com", instagram: "", contacto: "626442740", programacion: "https://auditoriomardevigo.com/programacion/", acceso: "API + JSON-LD", como_leerla: "WordPress", notas: "" },
      { fuentes: [{ id: "auditorio-mar-de-vigo", nombre: "Auditorio Mar de Vigo" }] },
    )!;
    assert.equal(e.telefono, "626442740");
    assert.equal(e.acceso, "api");
    assert.equal(e.prioridad, "alta");
    assert.equal(e.fuente, "auditorio-mar-de-vigo");
    assert.equal(e.estado, "sin-contactar");
  });
});

test("almacén local: en privado/contactos.json, fuera de data/", async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "contactos-"));
  const a = almacenLocal(raiz);
  assert.deepEqual(await a.entidades(), []);
  await a.guardarEntidad(base());
  await a.guardarEntidad(base({ estado: "contactado" }));
  await a.guardarEntidad(base({ id: "2", nombre: "Otra" }));
  assert.equal((await a.entidades()).length, 2);
  assert.equal((await a.entidades()).find((e) => e.id === "1")?.estado, "contactado");
  await a.borrarEntidad("2");
  assert.deepEqual((await a.entidades()).map((e) => e.id), ["1"]);
  assert.ok(fs.existsSync(path.join(raiz, "privado", "contactos.json")));
});
