import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { cabeceraPontevedra, fechasEventON, fechasMEC, hora12, imagenDestacada, imagenFicha, textoPlano } from "../src/lib/importar/wordpress";

describe("Auditorio Mar de Vigo (Modern Events Calendar)", () => {
  const ficha = (hora: string, fin = "2026-12-29") => `
    <script type="application/ld+json">{"@type": "Event", "startDate": "2026-12-29", "endDate": "${fin}"}</script>
    <div class="mec-single-event-time"><i></i><h3 class="mec-time">Hora</h3><dd><abbr class="mec-events-abbr">${hora}</abbr></dd></div>`;

  test("hora de 12 a 24 horas", () => {
    assert.equal(hora12("5:00 pm"), "17:00");
    assert.equal(hora12("12:30 am"), "00:30");
    assert.equal(hora12("12:00 pm"), "12:00");
    assert.equal(hora12("9:05"), "09:05");
    assert.equal(hora12("Todo el día"), null);
  });

  test("el día del JSON-LD y la hora de la página (no la del iCal)", () => {
    assert.deepEqual(fechasMEC(ficha("5:00 pm")), { inicio: "2026-12-29T17:00", sinHora: false });
    assert.deepEqual(fechasMEC(ficha("8:30 pm - 10:00 pm")), { inicio: "2026-12-29T20:30", fin: "2026-12-29T22:00", sinHora: false });
  });

  test("varios días y sin hora", () => {
    assert.deepEqual(fechasMEC(ficha("", "2026-12-31")), { inicio: "2026-12-29", fin: "2026-12-31", sinHora: true });
    assert.equal(fechasMEC("<html>sin datos</html>"), null);
  });
});

describe("Cultura Pontevedra (EventON)", () => {
  test("cabecera de los conciertos en bares", () => {
    const t = textoPlano(
      "<p><strong>Data</strong>: 06/12/2026 (domingo)</p>\n<p><strong>Hora inicio</strong>: 17:30</p>\n<p><strong>Hora remate</strong>: 20:30</p>\n<p><strong>Nome do establecemento:</strong> Nasantiña</p>\n<p><strong>Enderezo:</strong> Rúa Santiña nº35</p>\n<p>&nbsp;</p>\n<p>Concerto a cargo de Hell Beer.</p>",
      { lineas: true },
    );
    assert.deepEqual(cabeceraPontevedra(t, "2026-12-01T10:00:00"), {
      inicio: "2026-12-06T17:30",
      fin: "2026-12-06T20:30",
      sinHora: false,
      lugar: "Nasantiña",
      direccion: "Rúa Santiña nº35",
    });
  });

  test("remate a medianoche: sin fin", () => {
    const d = cabeceraPontevedra(textoPlano('<p class="wp-block-paragraph"><strong>Data:</strong> 05/12/2026 (sábado)<br><strong>Hora inicio: </strong>22:00<br><strong>Hora remate: </strong>00:00<br><strong>Nome do establecemento: </strong>A Gramola<br><strong>Enderezo: </strong>Praza de Méndez Núñez nº1</p>', { lineas: true }), "2026-11-26");
    assert.equal(d?.inicio, "2026-12-05T22:00");
    assert.equal(d?.fin, undefined);
    assert.equal(d?.lugar, "A Gramola");
    assert.equal(d?.direccion, "Praza de Méndez Núñez nº1");
  });

  test("año equivocado: se corrige si el día de la semana cuadra con el anterior", () => {
    const d = cabeceraPontevedra("Data : 03/12/2027 (xoves) Hora inicio : 22:30 Nome do establecemento: Botica Enderezo: Praza", "2026-11-30T09:00:00");
    assert.equal(d?.inicio, "2026-12-03T22:30");
    assert.match(d?.nota ?? "", /cuadra con 2026/);
  });

  test("día de la semana que no cuadra pero fecha cercana: se deja y se avisa", () => {
    const d = cabeceraPontevedra("Data : 20/11/2026 (sábado) Hora inicio : 22:00 Nome do establecemento: A Gramola Enderezo: Praza", "2026-11-06");
    assert.equal(d?.inicio, "2026-11-20T22:00");
    assert.match(d?.nota ?? "", /no cuadra/);
  });

  test("sin cabecera: null (se mira la ficha)", () => {
    assert.equal(cabeceraPontevedra("HEVIA vístese de gala para celebrar…"), null);
  });

  test("ficha: data-time en UTC y lugar del enlace a Google Calendar", () => {
    const html = `<div data-time="1792600200-1792603800"></div><a href='https://www.google.com/calendar/event?action=TEMPLATE&dates=20261021T163000Z/20261021T173000Z&location=Auditorio%20do%20Pazo%20da%20Cultura' >`;
    const d = fechasEventON(html);
    assert.equal(d?.inicio, "2026-10-21T18:30");
    assert.equal(d?.fin, "2026-10-21T19:30");
    assert.equal(d?.lugar, "Auditorio do Pazo da Cultura");
  });
});

test("textoPlano quita etiquetas y entidades", () => {
  assert.equal(textoPlano("ROCK EN FAMILIA &#8211; CHRISTMAS&nbsp;PARTY <b>&amp;</b> m&aacute;s"), "ROCK EN FAMILIA – CHRISTMAS PARTY & m&aacute;s");
});

test("imagenFicha: og:image o la imagen del JSON-LD, solo http(s)", () => {
  assert.equal(imagenFicha('<meta property="og:image" content="https://a.com/x.png?a=1&amp;b=2" />'), "https://a.com/x.png?a=1&b=2");
  assert.equal(imagenFicha('{"@type": "Event", "startDate": "2027-01-01", "image": "https://a.com/c.jpg"}'), "https://a.com/c.jpg");
  assert.equal(imagenFicha('<meta property="og:image" content="javascript:alert(1)" />'), undefined);
  assert.equal(imagenFicha("<p>sin imagen</p>"), undefined);
});

test("imagenDestacada: la «large» de WordPress o la original", () => {
  const e = (m: object) => ({ id: 1, link: "https://a.com/e", title: { rendered: "x" }, _embedded: { "wp:featuredmedia": [m] } });
  assert.equal(imagenDestacada(e({ source_url: "https://a.com/o.jpg", media_details: { sizes: { large: { source_url: "https://a.com/l.jpg" } } } })), "https://a.com/l.jpg");
  assert.equal(imagenDestacada(e({ source_url: "https://a.com/o.jpg" })), "https://a.com/o.jpg");
  assert.equal(imagenDestacada({ id: 1, link: "https://a.com/e", title: { rendered: "x" } }), undefined);
});
