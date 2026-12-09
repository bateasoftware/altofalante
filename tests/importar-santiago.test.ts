import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { anioPara, categoriasCapitol, categoriasPalacio, fechasCapitol, leerCapitol, leerPalacioSantiago } from "../src/lib/importar/santiago";
import type { Fuente } from "../src/lib/fuentes";

const fuente = { id: "prueba", url: "https://ejemplo.gal/", concello: "Santiago de Compostela" } as Fuente;

const tarjeta = (titulo: string, fecha: string, copy: string, boton = "VENTA DE ENTRADAS") => `
<div class="max-card" data-href=""><div class="card"><img loading="lazy" src="https://images.ejemplo.com/x.jpg" alt="">
<div class="content"><p class="copy">${copy}</p>
</div></div><div class="tit-button-cont"><h2><span class="title">${titulo}</span><span class="title date">${fecha}</span></h2>
<a class="btn " href="https://entradas.ejemplo.com/x">${boton}</a></div></div>`;

const fila = (titulo: string, datos: string, texto = "<p>Texto do concerto.</p>", img = "SOLDOUT02-4.jpg") => `
<div class="et_pb_with_border et_pb_row et_pb_row_41_tb_body"><div class="et_pb_column">
<span class="et_pb_image_wrap "><img decoding="async" src="https://www.salacapitol.com/wp-content/uploads/2026/11/${img}" alt="" /></span></div>
<div class="et_pb_column"><div class="et_pb_module et_pb_toggle"><h2 class="et_pb_toggle_title">${titulo}</h2>
<div class="et_pb_toggle_content clearfix">${texto}</div></div>
<div class="et_pb_module et_pb_text"><div class="et_pb_text_inner">${datos}</div></div>
<a class="et_pb_button" href="https://entradas.ejemplo.com/x">TICKETS</a>
<div class="et_pb_module et_pb_text"><div class="et_pb_text_inner"><p>Prohibida a entrada a menores de 16 anos</p></div></div></div></div>`;

describe("Palacio de Congresos de Santiago", () => {
  test("lee título, fecha sin hora, texto y cartel; descarta los cancelados", () => {
    const html =
      tarjeta("Dani Mart&iacute;nez - &quot;﻿﻿REMEMBER&quot;", "23 de enero, 2027", "Humor e improvisación.<br><br>Director: X<br><br><a href='#'> Ver vídeo del concierto</a>") +
      tarjeta("Soul Mission", "16 de diciembre, 2026", "El evento ha sido <strong>cancelado</strong>.", "CANCELADO");
    const [c, ...resto] = leerPalacioSantiago(html, fuente, "2026-12-09T10:00");
    assert.equal(resto.length, 0);
    assert.equal(c.evento.titulo, 'Dani Martínez - "REMEMBER"');
    assert.deepEqual(c.evento.sesiones, [{ inicio: "2027-01-23" }]);
    assert.equal(c.evento.concello, "Santiago de Compostela");
    assert.equal(c.evento.descripcion, "Humor e improvisación.\nDirector: X");
    assert.equal(c.cartel, "https://images.ejemplo.com/x.jpg");
    assert.ok(c.evento.inferido?.includes("hora: la fuente no la da"));
    assert.deepEqual(c.evento.categorias, ["teatro"]);
  });

  test("categorías: sin pistas, concierto; nunca deporte ni mercado", () => {
    assert.deepEqual(categoriasPalacio("Passenger - Wild Love Tour"), ["musica"]);
    assert.deepEqual(categoriasPalacio("Gala", "Una ruta por la feria"), ["musica"]);
  });
});

describe("Sala Capitol", () => {
  test("fechas: un día, varios y hora con punto", () => {
    assert.deepEqual(fechasCapitol("12 abril · 21:00h"), { dias: [{ dia: 12, mes: 4 }], hora: "21:00" });
    assert.deepEqual(fechasCapitol("19 decembro · 22.00h"), { dias: [{ dia: 19, mes: 12 }], hora: "22:00" });
    assert.deepEqual(fechasCapitol("5, 6, 7, 8, 9 xaneiro · 22:00h")?.dias.map((d) => d.dia), [5, 6, 7, 8, 9]);
    assert.deepEqual(fechasCapitol("15 e 16 xaneiro · 21:00h")?.dias.map((d) => d.dia), [15, 16]);
    assert.equal(fechasCapitol("instagram.com/raulclyde"), null);
  });

  test("el año: este si no ha pasado, el siguiente si sí", () => {
    assert.equal(anioPara(12, 20, "2026-12-09"), 2026);
    assert.equal(anioPara(1, 14, "2026-12-09"), 2027);
    assert.equal(anioPara(12, 1, "2026-12-09"), 2026);
  });

  test("lee el concierto con la hora del concierto (no la de puertas), edad y cartel; descarta cancelados", () => {
    const html =
      fila("LOS REBELDES + Mad Mart&iacute;n Tr&iacute;o", "<p>Gira 2026</p><p>11 decembro</p><p>20:00h – portas</p><p>20:30h – concertos</p>") +
      fila("RUSLANA", "<p>Ruslana</p><p>10 decembro · 21:00h</p><p>&gt;&gt;&gt;COMUNICADO&lt;&lt;&lt;</p>", "", "CANCELADO.jpg") +
      fila("FIN DE ANO 2026", "<p>Prohibida a entrada</p>");
    const lista = leerCapitol(html, fuente, "2026-12-09", "2026-12-09T10:00");
    assert.equal(lista.length, 1);
    const [c] = lista;
    assert.deepEqual(c.evento.sesiones, [{ inicio: "2026-12-11T20:30" }]);
    assert.equal(c.evento.publico, "Mayores de 16 años");
    assert.equal(c.evento.descripcion, "Texto do concerto.");
    assert.deepEqual(c.evento.categorias, ["musica"]);
    assert.match(c.cartel ?? "", /SOLDOUT02-4\.jpg$/);
    assert.equal(c.evento.lugares[0].nombre, "Sala Capitol");
  });

  test("categorías: cabaré es teatro y Nadal es Navidad", () => {
    assert.deepEqual(categoriasCapitol("ULTRANOITE #118", "GRUPO CHÉVERE", "A Ultranoite, o cabaré político"), ["teatro"]);
    assert.deepEqual(categoriasCapitol("TODO MAL POLO NADAL"), ["navidad", "musica"]);
  });
});
