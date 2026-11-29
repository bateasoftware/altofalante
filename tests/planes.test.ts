import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { esParaNinos, planesFinde, planesNinos } from "../src/lib/planes";
import { evento } from "./ayudas";

// 2026-11-26 es jueves: el fin de semana es 27 (viernes) a 29 (domingo)
const hoy = "2026-11-26";
const e = (slug: string, inicio: string, extra: Parameters<typeof evento>[0] = {}) => evento({ slug, sesiones: [{ inicio }], ...extra });

describe("páginas de fin de semana y de planes con niños", () => {
  test("los planes con niños se reconocen por categoría o por «para quién»", () => {
    assert.equal(esParaNinos({ categorias: ["infantil"], publico: undefined }), true);
    assert.equal(esParaNinos({ categorias: ["cine"], publico: "Para niños de 4 a 8 años" }), true);
    assert.equal(esParaNinos({ categorias: ["cine"], publico: "Público familiar" }), true);
    assert.equal(esParaNinos({ categorias: ["cine"], publico: "Adultos" }), false);
    assert.equal(esParaNinos({ categorias: ["musica"], publico: undefined }), false);
  });

  test("fin de semana: de viernes a domingo, por día, y lo siguiente aparte", () => {
    const r = planesFinde(
      [
        e("jueves", "2026-11-26T20:00"),
        e("viernes", "2026-11-27T20:00"),
        e("sabado-tarde", "2026-11-28T18:00"),
        e("sabado-manana", "2026-11-28T11:00"),
        e("domingo", "2026-11-29"),
        e("lunes", "2026-11-30T10:00"),
        e("proxima", "2026-12-05T10:00"),
      ],
      hoy,
    );
    assert.deepEqual([r.desde, r.hasta], ["2026-11-27", "2026-11-29"]);
    assert.deepEqual(r.dias.map((g) => g.dia), ["2026-11-27", "2026-11-28", "2026-11-29"]);
    assert.deepEqual(r.dias[1].eventos.map((x) => x.e.slug), ["sabado-manana", "sabado-tarde"]);
    assert.deepEqual(r.siguientes.map((x) => x.slug), ["lunes", "proxima"]);
  });

  test("fin de semana: un evento de varios días que ya empezó sale desde el día que queda", () => {
    const sabado = "2026-11-28";
    const feria = evento({ slug: "feria", sesiones: [{ inicio: "2026-11-27", fin: "2026-11-29" }] });
    const r = planesFinde([feria], sabado);
    assert.deepEqual(r.dias.map((g) => g.dia), ["2026-11-28"]);
  });

  test("fin de semana: las exposiciones largas solo salen si abren o cierran esos días", () => {
    const abre = evento({ slug: "abre", sesiones: [{ inicio: "2026-11-28", fin: "2027-02-01" }] });
    const enCurso = evento({ slug: "en-curso", sesiones: [{ inicio: "2026-10-01", fin: "2027-02-01" }] });
    const r = planesFinde([abre, enCurso], hoy);
    assert.deepEqual(r.dias.flatMap((g) => g.eventos.map((x) => [x.e.slug, x.etiqueta])), [["abre", "Inaugura"]]);
    assert.deepEqual(r.siguientes, []);
  });

  test("con niños: solo los que no han terminado, y los que ya empezaron salen hoy", () => {
    const g = planesNinos(
      [
        e("pasado", "2026-11-20T11:00", { categorias: ["infantil"] }),
        e("cuentos", "2026-11-28T11:00", { categorias: ["infantil"] }),
        e("adultos", "2026-11-28T21:00", { categorias: ["musica"] }),
        evento({ slug: "taller", categorias: ["infantil"], sesiones: [{ inicio: "2026-11-20", fin: "2026-12-10" }] }),
      ],
      hoy,
    );
    assert.deepEqual(g.map((x) => [x.dia, x.eventos.map((y) => y.e.slug)]), [
      ["2026-11-26", ["taller"]],
      ["2026-11-28", ["cuentos"]],
    ]);
  });
});

describe("inscripción que acaba antes del evento", () => {
  const campamento = evento({
    slug: "campamento",
    categorias: ["infantil"],
    sesiones: [{ inicio: "2026-12-22", fin: "2027-01-05" }],
    inscripcion: { hasta: "2026-11-28" },
  });
  test("sale también el día que acaba la inscripción, marcado", async () => {
    const { cierreInscripcion } = await import("../src/lib/inscripcion");
    assert.equal(cierreInscripcion(campamento), "2026-11-28");
    assert.equal(cierreInscripcion({ ...campamento, inscripcion: { hasta: "2026-12-23" } }), null); // ya dentro del evento
    const r = planesFinde([campamento], hoy);
    assert.deepEqual(r.dias.map((g) => [g.dia, g.eventos.map((x) => [x.e.slug, !!x.inscripcion])]), [["2026-11-28", [["campamento", true]]]]);
  });
  test("cuando ya pasó la inscripción, solo en sus fechas", () => {
    assert.deepEqual(planesFinde([campamento], "2026-11-29").dias, []);
  });
});
