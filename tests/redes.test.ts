import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigSchema, planDelDia, redesConectadas, type Apunte } from "../src/lib/redes/estado";
import { sinSecretos } from "../src/lib/redes/http";

const todas = { instagram: true, facebook: true, youtube: true, tiktok: true };
const config = (c: object = {}) => ConfigSchema.parse({ activo: true, ...c });

test("plan del día: historias a diario, carrusel el jueves y vídeo el viernes", () => {
  assert.deepEqual(planDelDia("2026-12-09", config(), todas), [{ tarea: "historias", redes: ["instagram"] }]); // miércoles
  assert.deepEqual(
    planDelDia("2026-12-10", config(), todas).map((p) => p.tarea),
    ["historias", "carrusel-finde"],
  ); // jueves
  const viernes = planDelDia("2026-12-11", config(), todas);
  assert.deepEqual(viernes.find((p) => p.tarea === "video-finde")?.redes, ["instagram", "facebook", "youtube", "tiktok"]);
  assert.deepEqual(
    planDelDia("2026-12-14", config(), todas).map((p) => p.tarea),
    ["historias", "carrusel-semana", "video-semana"],
  ); // lunes
});

test("plan del día: apagado, en pausa, tareas y redes apagadas, sin conectar y ya hecho", () => {
  assert.deepEqual(planDelDia("2026-12-11", config({ activo: false }), todas), []);
  assert.deepEqual(planDelDia("2026-12-11", config({ pausaHasta: "2026-12-11" }), todas), []);
  assert.equal(planDelDia("2026-12-12", config({ pausaHasta: "2026-12-11" }), todas).length, 1);
  assert.deepEqual(planDelDia("2026-12-11", config({ tareas: { historias: false } }), todas).map((p) => p.tarea), ["video-finde"]);
  const sinTiktok = planDelDia("2026-12-11", config({ redes: { tiktok: false } }), { ...todas, youtube: false });
  assert.deepEqual(sinTiktok.find((p) => p.tarea === "video-finde")?.redes, ["instagram", "facebook"]);
  const hecho: Apunte[] = [{ fecha: "2026-12-11", hora: "", tarea: "historias", red: "instagram", ok: true, detalle: "" }];
  assert.deepEqual(planDelDia("2026-12-11", config(), todas, hecho).map((p) => p.tarea), ["video-finde"]);
  const fallo: Apunte[] = [{ ...hecho[0], ok: false }];
  assert.equal(planDelDia("2026-12-11", config(), todas, fallo).length, 2); // lo que falló se reintenta
});

test("conexiones: TikTok caducado no cuenta", () => {
  const tiktok = { access: "a", accessCaduca: 0, refresh: "r", refreshCaduca: Date.now() - 1, usuario: "", desde: "" };
  assert.equal(redesConectadas({ tiktok }).tiktok, false);
  assert.equal(redesConectadas({}).instagram, false);
});

test("sin secretos en los mensajes de error", () => {
  assert.equal(sinSecretos("GET /x?access_token=EAAB123&y=1"), "GET /x?access_token=…&y=1");
  assert.equal(sinSecretos("Authorization: Bearer abc.def-ghi"), "Authorization: Bearer …");
});
