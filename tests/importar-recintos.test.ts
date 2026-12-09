import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { candidatoCoruna, descripcionCoruna, leerListadoCoruna, paginasCoruna } from "../src/lib/importar/coruna";
import { candidatoTribe } from "../src/lib/importar/tribe";
import { textoPlano } from "../src/lib/importar/wordpress";
import type { Fuente } from "../src/lib/fuentes";

type Opciones = { titulo?: string; dia?: string; fin?: string; recinto?: string; hora?: string };
const item = ({ titulo = "Concerto de BUNBURY", dia = "2026-12-10", fin, recinto = "Coliseum", hora = "21.00 h" }: Opciones = {}) => `
<li id="item_1" class="listadoEvento"><div class="imagen" property="image" typeof="ImageObject"><picture><img src="/IMG/x.png" /></picture><meta property="url" content='https://www.coruna.gal/IMG/x.png' /></div>
<section class="fechas"><p class="fechas">10/12/2026</p><meta property="startDate" content="${dia} 00:00:00.0" /><meta property="endDate" content="${fin ?? dia} 00:00:00.0" /></section>
<header><h1 property="name"><a href='/cultura/gl/axenda/historico/detalle-asset/x/suceso/1453930287738'>${titulo}</a></h1></header>
<section class="horario"><h2>Horario<span>: </span></h2><div class="horario" property='duration' ><p>${hora}</p> <p>(apertura de portas: 19.30 h)</p> </div></section>
<section class="direccion"><p class="direccion" property="location" typeof="Place"><strong><a href='#' property='url'><span property='name'>${recinto}</span></a></strong>. <a href='#' property='address' typeof='PostalAddress'><span property='streetAddress'>Rúa Francisco Pérez Carballo 2. </span></a><span property='geo' typeof='GeoCoordinates'><meta property='latitude' content='43.3386616571' /><meta property='longitude' content='-8.4095009331' /></span></p></section>
<section class="preciosuceso"><h2>Prezo<span>: </span></h2><div class="preciosuceso" property='offers' ><p>Pista: 70,00 &euro; + gastos de xesti&oacute;n</p></div></section></li>`;

const coruna = { id: "coruna-cultura", recintos: ["Coliseum", "Teatro Colón"] } as Fuente;

describe("agenda de A Coruña", () => {
  test("lee fecha, hora, recinto con coordenadas, precio e imagen", () => {
    const [e] = leerListadoCoruna(item());
    assert.equal(e.inicio, "2026-12-10T21:00");
    assert.equal(e.recinto, "Coliseum");
    assert.equal(e.direccion, "Rúa Francisco Pérez Carballo 2");
    assert.equal(e.lat, 43.3386616571);
    assert.equal(e.precio, "Pista: 70,00 € + gastos de xestión");
    assert.equal(e.imagen, "https://www.coruna.gal/IMG/x.png");
    assert.equal(e.url, "https://www.coruna.gal/cultura/gl/axenda/historico/detalle-asset/x/suceso/1453930287738");
  });

  test("candidato: extra en A Coruña, sin «Concerto de» en el título y con el cartel", () => {
    const c = candidatoCoruna(leerListadoCoruna(item())[0], coruna)!;
    assert.equal(c.evento.concello, "A Coruña");
    assert.equal(c.evento.titulo, "BUNBURY");
    assert.deepEqual(c.evento.categorias, ["musica"]);
    assert.equal(c.cartel, "https://www.coruna.gal/IMG/x.png");
  });

  test("fuera: otros recintos, avisos de cancelación y ciclos de meses", () => {
    const no = (o: Opciones) => candidatoCoruna(leerListadoCoruna(item(o))[0], coruna);
    assert.equal(no({ recinto: "Biblioteca Municipal Ágora" }), null);
    assert.equal(no({ titulo: "Cancelación - RAPHAELísimo" }), null);
    assert.equal(no({ titulo: "Aprazamento do concerto de CAMELA" }), null);
    assert.equal(no({ dia: "2026-09-24", fin: "2027-05-30", recinto: "Teatro Colón" }), null);
    assert.ok(no({ recinto: "Teatro Colón" }));
  });

  test("sin hora, solo el día; el paginador da el número de páginas", () => {
    assert.equal(leerListadoCoruna(item({ hora: "Consultar" }))[0].inicio, "2026-12-10");
    assert.equal(paginasCoruna('<li class="numPags">20 Páxinas</li>'), 20);
  });
});

describe("The Events Calendar (IFEVI)", () => {
  const ifevi = { id: "ifevi", nombre: "IFEVI", concello: "Vigo", lugar: { nombre: "IFEVI", lat: 42.223442, lng: -8.63917 } } as Fuente;
  const ev = { id: 5431, title: "VIGOLANDIA 2026 &#8211; XXII Edición", url: "https://ifevi.com/evento/vigolandia-2026/", start_date: "2026-12-26 00:00:00", end_date: "2027-01-04 23:59:59", all_day: true, cost: "€9", image: { url: "https://ifevi.com/x.jpg" }, venue: { venue: "IFEVI", city: "Vigo", geo_lat: null, geo_lng: null } };

  test("todo el día y varios días: solo fechas; sin coordenadas, el lugar fijo de la fuente", () => {
    const c = candidatoTribe(ev, ifevi)!;
    assert.equal(c.evento.titulo, "VIGOLANDIA 2026 – XXII Edición");
    assert.deepEqual(c.evento.sesiones, [{ inicio: "2026-12-26", fin: "2027-01-04" }]);
    assert.equal(c.evento.concello, "Vigo");
    assert.equal(c.evento.lugares[0].lat, 42.223442);
    assert.equal(c.evento.precio, "€9");
    assert.equal(c.cartel, "https://ifevi.com/x.jpg");
  });

  test("con hora; de fuera de la provincia solo si la fuente admite extras", () => {
    const c = candidatoTribe({ ...ev, all_day: false, start_date: "2027-02-01 18:00:00", end_date: "2027-02-01 20:00:00" }, ifevi)!;
    assert.deepEqual(c.evento.sesiones, [{ inicio: "2027-02-01T18:00", fin: "2027-02-01T20:00" }]);
    const fuera = { ...ev, venue: { venue: "Expourense", city: "Ourense", geo_lat: 42.3, geo_lng: -7.9 } };
    assert.equal(candidatoTribe(fuera, { ...ifevi, concello: "Ourense" }), null);
    assert.equal(candidatoTribe(fuera, { ...ifevi, concello: "Ourense", extra: true })?.evento.concello, "Ourense");
  });
});

test("textoPlano traduce letras con tilde y el euro", () => {
  assert.equal(textoPlano("xesti&oacute;n &Ntilde;o&ntilde;o 10 &euro; ping&uuml;ino"), "xestión Ñoño 10 € pingüino");
});

test("descripción completa de la ficha de A Coruña: párrafos, sin cortar palabras ni dejar la línea de enlaces vacía", () => {
  const html = `<section class="cuerpo"><div class="cuerpo" property='description' ><p>A xira chega tras &quot;<strong>De</strong>&nbsp;<strong>un siglo anterior</strong>&quot;, o novo disco.</p>

<p>Con banda: Robert Castellanos (baixo)<br/>e Jordi Mena (guitarras).</p>

<p>Venda de localidades:<a href="https://x.test"> </a></p>
</div></section></section>`;
  assert.equal(descripcionCoruna(html), 'A xira chega tras "De un siglo anterior", o novo disco.\nCon banda: Robert Castellanos (baixo)\ne Jordi Mena (guitarras).');
  assert.equal(descripcionCoruna("<html>sin ficha</html>"), undefined);
});
