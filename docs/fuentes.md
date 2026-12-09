# Fuentes de eventos

Cómo conseguir eventos de forma recurrente más allá del grupo de WhatsApp. El registro vivo está en [`data/fuentes.json`](../data/fuentes.json); este documento explica la estrategia y las reglas.

## Principios

1. **Lo mejor es que nos lo manden** (envío directo): el organizador da su consentimiento, el cartel es suyo y la información es la buena. Todo lo demás sirve para descubrir eventos y para convencer a los organizadores de que nos escriban.
2. **Automatizar solo lo que es abierto**: calendarios ICS, APIs y datos abiertos con licencia que permite reutilizar. Respetamos `robots.txt` y guardamos la atribución que pida la licencia.
3. **Nada se publica solo**: todo lo importado entra como pendiente y una persona lo revisa en `/admin`.
4. **Resumen siempre propio**: nunca copiamos el texto de la fuente.

## Niveles de fuentes

| Nivel | Qué | Método | Ejemplos |
|---|---|---|---|
| 1. Oficiales automatizables | Calendarios y datos abiertos | `ics`, `api`, `pdf` con `npm run importar` | Cultura de Galicia (iCal), datos.vigo.org, boletín Axenda Saudable del SERGAS |
| 2. Concellos e instituciones | Webs municipales, bibliotecas, auditorios, cines, turismo | `revision-manual` con `npm run revisar-fuentes` | nigran.es, baiona.gal, concellodegondomar.gal |
| 3. Tejido asociativo | Asociaciones, ANPAs, clubes, comercios | `envio-directo`: contactarlos para que manden el cartel | Directorio de asociaciones de Gondomar |
| 4. Prensa y agregadores | Faro de Vigo, Atlántico, Metropolitano, Páxinas Galegas, Treintayseis | `revision-manual`, **solo como alerta** | — |
| 5. Redes sociales | Instagram y Facebook de concellos y asociaciones | `revision-manual`, **sin extracción automática** | — |

### 1. Fuentes automatizables (comprobado el 2026-11-24)

- **Agenda de Cultura de Galicia** (la misma que muestra turismo.gal). Tiene un iCal público en `https://www.cultura.gal/gl/ical`, con unos 110 eventos de toda Galicia, y un RSS en `/gl/rssaxenda`. El importador `ics` se queda con los de Baiona, Nigrán, Gondomar y Vigo según `LOCATION`. Ya incluye el Auditorio Municipal de Nigrán y la Biblioteca Pública de Vigo.
  - **Licencia:** el aviso legal permite reutilizar citando la fuente y sin desnaturalizar el contenido. Guardamos "Fuente: Cultura de Galicia (Xunta de Galicia), cultura.gal" y el enlace original en cada evento.
  - **robots.txt:** pide `Crawl-delay: 10`, así que basta una descarga al día.
  - **No usar turismo.gal:** su robots.txt prohíbe `/axenda-cultural/`.
- **Agenda cultural del Concello de Vigo** (datos.vigo.org, dataset `agenda-cultura` del catálogo CKAN `datos-ckan.vigo.org`). Es un JSON en `https://datos.vigo.org/data/axenda/agenda-hoy.json` con licencia **ODC-BY**: hay que atribuir.
  - **Limitación:** solo trae lo que está en curso **hoy**, sin hora. Detecta los eventos tarde, el mismo día que empiezan, y sirve sobre todo para exposiciones y programas largos.
  - El importador `vigo-agenda` ignora los permanentes (museos, rutas) y marca la hora como deducida.
  - No hay feed de eventos futuros. El resto del catálogo de Vigo (avisos, noticias, RSS de Turismo de Vigo) son noticias, no eventos.
- **Axenda Saudable del Área Sanitaria de Vigo** (SERGAS). Es un PDF mensual con paseos, charlas y talleres por concello.
  - **URL:** `…/PDFS_ACTIVIDADES/{MES}_{AÑO}_BOLETIN_ACTIVIDADES_MENSUAL_Vigo.pdf`. El importador `pdf-mensual` descarga el del mes en curso y la IA saca un pendiente por actividad.
  - **Aviso:** el 2026-11-24 el último disponible era el de junio de 2026 (`XUNO_2026`); los de octubre y noviembre daban 404. Si cambian el nombre, actualiza `url_datos`.

- **Auditorio Mar de Vigo** (importador `mar-de-vigo`, desde el 7/12/2026). WordPress con Modern Events Calendar: la API (`/wp-json/wp/v2/mec-events`) da la lista sin fechas, así que se mira la ficha de los 40 últimos publicados (día del JSON-LD `Event`, hora del bloque «Hora»). Su iCal por evento pone la hora local con «Z» (una hora de más en invierno): no se usa. Lugar fijo con el nombre del lugar habitual («Auditorio Palacio de Congresos Mar de Vigo»), así que toma las coordenadas de `/admin/lugares`.
- **Cultura Pontevedra** (importador `cultura-pontevedra`, desde el 7/12/2026). WordPress con EventON (`/wp-json/wp/v2/ajde_events`, los 40 últimos). Los conciertos en bares traen una cabecera con «Data», «Hora inicio», «Hora remate», «Nome do establecemento» y «Enderezo»; si el año está mal (pasa: «03/12/2027 (xoves)») y el día de la semana cuadra con el anterior, se corrige y se avisa en «inferido». Lo demás (teatro, Pazo da Cultura) se fecha con el `data-time` de la ficha, en UTC.
- **Agenda cultural de A Coruña** (importador `coruna-cultura`, desde el 9/12/2026). Es un extra de fuera de la provincia (`"extra": true`) y solo trae los `recintos` grandes: Coliseum, Teatro Colón, Teatro Rosalía de Castro y Palacio da Ópera. Cómo funciona:
  - Lee el listado de próximos eventos de 150 días. Lleva schema.org en RDFa: fecha, recinto con coordenadas, precio e imagen.
  - Va de 5 en 5 con `argPag` y espera 1,5 s entre páginas.
  - La hora es la primera del bloque «Horario», sin contar la de apertura de puertas.
  - Descarta los avisos («Cancelación», «Aprazamento») y los ciclos de más de 14 días («Colón Cinema»).
  - Quita «Concerto de» del título.
  - De cada evento nuevo lee su ficha (1,5 s entre peticiones) y trae la descripción completa en `descripcion`, tal como la publica el Concello (decisión de Juan, 9/12/2026). Sale en la ficha bajo «Sobre el evento». Para los que ya estaban: `npm run completar-pendientes -- coruna-cultura --aplicar`.
- **IFEVI** (importador `tribe-events`, desde el 9/12/2026). Usa la API de The Events Calendar (`/wp-json/tribe/events/v1/events`), así que vale para cualquier web con ese plugin. Como no da coordenadas, se usa el `lugar` fijo de la fuente, tomado de OpenStreetMap.
- **Santiago de Compostela: Palacio de Congresos y Sala Capitol** (importadores `palacio-santiago` y `sala-capitol`, desde el 9/12/2026). Son extras de fuera de la provincia (`"extra": true`). Ninguna de las dos webs da datos estructurados, así que se lee el HTML de una sola página, sin pedir fichas (`src/lib/importar/santiago.ts`):
  - **Palacio** (`palaciosantiago.com/eventos.html`): tarjetas con título, «19 de diciembre, 2026» sin hora, texto, imagen y botón de entradas. El texto va en `descripcion` y la imagen es el cartel. Los «CANCELADO» se descartan.
  - **Capitol** (`salacapitol.com`, Divi): una fila por concierto con imagen, texto, «12 abril · 21:00h» sin año (se deduce: el primero en que la fecha no ha pasado), a veces varios días («5, 6, 7, 8, 9 xaneiro», «15 e 16 xaneiro») y la hora de puertas y la del concierto (se coge la del concierto). La edad mínima va en «para quién» («Mayores de 16 años»). Categoría: música, salvo cabaré o humor (teatro) y Navidad si lo dice el título. Se descartan los cancelados y lo que no tiene fecha («Fin de ano»). Las imágenes se llaman `SOLDOUT…jpg`, pero son el cartel de cada concierto.
  - Lugares fijos con coordenadas de OpenStreetMap: «Palacio de Congresos de Santiago» y «Sala Capitol». Si se dan de alta en `/admin/lugares` con el mismo nombre, toman las de allí.
- Los de WordPress solo piden la ficha de lo que no llegó antes (`yaVisto`), con una pausa entre peticiones, y, salvo la agenda de A Coruña, no copian la descripción.
- **Carteles de la web de la fuente**: siempre que la fuente da imagen, el importador la baja y la pone en el pendiente. Lo decidió Juan el 9/12/2026. Se guarda como JPEG de 1600 px como mucho (`src/lib/importar/cartel.ts`); si no se puede bajar, el pendiente llega igual, sin cartel. Para no hacerlo en una fuente concreta, `"carteles": false` en `data/fuentes.json`. De dónde sale la imagen en cada fuente:
  - Auditorio Mar de Vigo: el `og:image` de la ficha, que es el cartel oficial.
  - Cultura Pontevedra: la imagen destacada de WordPress (`_embed=wp:featuredmedia`); la traen más o menos 4 de cada 10.
  - Agenda de Vigo: el campo `imagen` del JSON, en `axenda-files.vigo.org/media/<id>/`.
  - Cultura de Galicia (iCal): no da imagen.
- Lo que llega por otras vías (prensa, agregadores, Instagram, Facebook) sigue sin bajarse.
- `npm run completar-pendientes -- <id de la fuente> [--aplicar] [--correcciones fichero.json]` vuelve a leer la ficha de los pendientes de una fuente ya importados. Hace tres cosas:
  - pone el cartel si falta (solo con `carteles: true`);
  - corrige el día y la hora si la ficha dice otra cosa;
  - con `--correcciones`, aplica títulos, resúmenes propios y categorías revisados, por `uid`.

  Sin `--aplicar` solo enseña lo que cambiaría. Nunca publica.

Lo que **no** existe (comprobado): no hay conjunto de datos de agenda en abertos.xunta.gal, ni API de eventos en las webs de Baiona, Nigrán o Gondomar. Son WordPress sin calendario de eventos: publican las convocatorias como noticias, con RSS.

### 2. Concellos e instituciones

Se revisan a mano con la frecuencia de `fuentes.json`. Las webs municipales publican las convocatorias como noticias y los programas grandes (Nadal, fiestas, Folla informativa de Nigrán) en PDF. **Los PDF se cargan con `npm run extraer`**, que crea un pendiente por acto (ver "Programas en PDF" más abajo).

### 3. Tejido asociativo (la fuente que más vale)

El objetivo es que cada organizador mande sus carteles sin que se lo pidamos. Para eso:

- Formulario en `/enviar`, email y, cuando exista, el número de WhatsApp.
- Al publicar, el panel genera el mensaje "Tu evento ya está en altofalante: <enlace>" para devolvérselo al organizador. Si vino por WhatsApp, se le manda solo.
- Página pública `/organizador/<slug>` con todos sus eventos, para que la compartan.
- Widget "Agenda de la zona" (`/widget`) para webs de concellos, hoteles y asociaciones.

**Listado para escribirles:** `privado/contactos-difusion.csv` (se abre con Numbers o Excel). Está **solo en local**: lleva correos y teléfonos y el repositorio es público, así que `privado/` está en `.gitignore`. Columnas: prioridad, concello, tipo, nombre, email, teléfono, enlace, fuente, si ya sale en altofalante, y dos para ir apuntando (`escrito_el`, `respuesta`).

De dónde sale (diciembre de 2026; repetir cada año):

| Concello | Fuente | Qué trae |
|---|---|---|
| Gondomar | [Directorio de asociacións](https://concellodegondomar.gal/asociacions/) (culturais, deportivas, de mulleres) | Nombre, teléfono y email |
| Pontevedra | [Rexistro de asociacións](https://sede.pontevedra.gal/public/asociacions/asociacions-index.xhtml) de la sede (305; la tabla solo carga en el navegador) | Nombre, tipo y email. Guardadas solo las de Pontevedra con email y que organizan cosas (culturais, veciñais, ANPAs, deportivas, mulleres, xuvenís, recreativas y comercio); fuera asistenciais, ONG, sindicatos y federaciones de fuera |
| Vigo | [Asociacións en Rede](https://asociacions.vigo.org/listassociations.php) (solo las que crearon su espacio) | Nombre y página, sin email. El registro completo no es público: pedir difusión a Participación Cidadá, FAVEC y FOANPAS |
| Baiona, Nigrán | No publican directorio | Escribir o llamar al concello (asociacionismo, cultura) para que lo reenvíen |
| Todos | Organizadores que ya tienen página en altofalante | Enlace a su página; su contacto hay que buscarlo |

Guion de contacto (email o WhatsApp a asociaciones y ANPAs):

> Hola, somos altofalante, una agenda gratuita de eventos de Val Miñor, Vigo y Pontevedra. Si nos reenviáis el cartel de vuestras actividades a [email / WhatsApp], lo publicamos gratis en la agenda, en el mapa y en el calendario, con enlace a vuestra página. Así es como queda: [enlace a /organizador/…].

### 4. Prensa y agregadores: solo alerta

Sirven para **enterarse** de que hay un evento. No se copia su texto ni sus imágenes. Se busca la fuente original (web del concello, cartel del organizador) o se pide al organizador que lo mande. El resumen siempre es propio.

### 5. Redes sociales: solo revisión manual

**Nada de extracción automática de Instagram ni de Facebook**: va contra sus condiciones. Si un cartel interesa, se pide al organizador que lo mande o se carga a mano (`npm run extraer`) con resumen propio y su permiso. Ver "Derechos sobre los carteles" en `docs/vision.md`.

## Cómo se revisan las fuentes manuales

`revision-manual` significa que la fuente no ofrece calendario ni feed que podamos importar. La revisión la hace la sesión de procesado de envíos (ver `docs/procesar-envios.md`):

1. `npm run revisar-fuentes` dice qué toca hoy.
2. La sesión abre cada página (respetando `robots.txt`), detecta los eventos nuevos y los añade como pendientes con `npm run anadir-pendiente`, con resumen propio, la URL de origen y `--canal manual`.
3. Marca la fuente como revisada: `npm run revisar-fuentes -- --marcar <id>`.

Para prensa y agregadores sirve igual, solo como alerta: se busca la fuente original o el cartel y no se copia ningún texto. Instagram y Facebook quedan fuera.

## Duplicados

El mismo evento suele llegar por varias vías: el cartel del organizador, la web del concello, Cultura de Galicia… Al llegar, cada evento se compara con los pendientes y los publicados (mismo día, mismo concello y título parecido; `src/lib/duplicados.ts`):

- **Casi idéntico** (parecido ≥ 85 %) y viene de un importador automático: no se crea otro.
- **Parecido** (≥ 50 %): se crea, pero marcado como **posible duplicado**. En `/admin` se ve con qué choca y se descarta o se publica.
- Lo que manda una persona (WhatsApp, formulario, email) nunca se descarta solo: puede traer mejor información o el cartel.

`npm run duplicados` repasa los pendientes que ya había y `-- --marcar` los marca.

## Qué no hacer

- No hacer scraping de Instagram, Facebook ni de webs cuyo `robots.txt` lo prohíba (p. ej. `turismo.gal/axenda-cultural/`).
- No copiar textos de prensa ni de agregadores. Tampoco descripciones largas de fuentes oficiales (resumen propio), salvo donde Juan lo decidió: la agenda de A Coruña, el Palacio de Congresos de Santiago y la Sala Capitol traen el texto completo de cada evento.
- No publicar nada importado sin revisar.
- No descargar más de una vez al día ni sin identificar el bot (`User-Agent: AltofalanteBot`).
- No quitar la atribución de los eventos que vienen de datos con licencia CC BY u ODC-BY.

## Cómo se usa

```bash
npm run revisar-fuentes                     # qué toca revisar hoy
npm run revisar-fuentes -- --marcar concello-nigran concello-baiona
npm run importar                            # ejecuta los importadores activos → pendientes
npm run importar -- cultura-gal             # solo uno
npm run extraer                             # carteles y PDF de data/entrada → pendientes
```

Cada evento guarda su origen en `fuente`:

- `canal`: `whatsapp`, `formulario`, `email`, `ics`, `programa-pdf`, `datos-abiertos` o `manual`.
- `id_fuente`: el id de `fuentes.json`.
- `url`: el enlace original.
- `uid`: el identificador en la fuente, para no importarlo dos veces.
- `atribucion`: el texto que exige la licencia.

La atribución se muestra en la ficha del evento.

### Añadir una fuente

Añade una entrada a `data/fuentes.json` con estos campos:

| Campo | Qué poner |
|---|---|
| `id` | identificador único |
| `nombre`, `tipo`, `concello`, `url` | quién es, qué tipo de fuente es, qué concello cubre y su página |
| `metodo` | `ics`, `api`, `pdf`, `revision-manual` o `envio-directo` |
| `frecuencia` | cada cuánto se revisa |
| `estado` | `verificada` o `sin verificar` |
| `activa` | si se importa |
| `licencia`, `atribucion` | si la licencia lo pide |

Si publica un calendario ICS, basta con `"importador": "ics"`, `url_datos` y `"activa": true`. `npm run validar` comprueba el fichero.

## Pontevedra (desde el 30/11/2026)

- **Concello de Pontevedra** (`concello-pontevedra` en `data/fuentes.json`): WordPress con RSS (`https://pontevedra.gal/feed/`). Los programas grandes (Nadal, Entroido, Peregrina) salen como noticias con PDF: revisión manual y `npm run extraer` con el PDF.
- **Visit Pontevedra** (`visit-pontevedra`): turismo del Concello. Sin verificar si tiene agenda exportable.
- Los lugares habituales de Pontevedra (Praza da Ferrería, Teatro Principal, Pazo da Cultura…) aún no están en la base de datos: se añaden en `/admin/lugares` a medida que salgan.

## Salas, teatros y agendas de la provincia (revisado el 7/12/2026)

Programaciones que se pueden leer nosotros mismos. Mar de Vigo, Cultura Pontevedra, IFEVI, la agenda de A Coruña, el Palacio de Congresos de Santiago y la Sala Capitol ya se importan solas (ver arriba); el resto, `revision-manual`:

| Fuente | Cómo se lee |
|---|---|
| **Auditorio Mar de Vigo** (`auditorio-mar-de-vigo`) | WordPress con Modern Events Calendar. Lista en `/wp-json/wp/v2/mec-events` (sin fechas); la fecha va en el JSON-LD `Event` de cada ficha y hay iCal por evento (`/?method=ical&id=<id>`). robots.txt lo permite todo. |
| **Cultura Pontevedra** (`cultura-pontevedra`: Teatro Principal, Pazo da Cultura y conciertos en bares como Nasantiña) | WordPress con EventON. Lista en `/wp-json/wp/v2/ajde_events`; fecha, hora y lugar dentro de la descripción («Data», «Hora inicio», «Nome do establecemento», «Enderezo»). El ICS por evento (`/export-events/<id>_0/?key=…`) trae el `DTSTART` de la publicación, no del evento: no fiarse. robots.txt solo prohíbe `/feed/`. |
| Tui, Ponteareas, Vilagarcía, Sanxenxo | Agenda del concello en HTML. Tui pide 10 s entre peticiones. |
| Teatro Ensalle | Calendario que se carga con JavaScript: mirarlo en el navegador. |

Sin programación legible: La Fábrica de Chocolate y Sala Rouge (solo redes), Teatro Afundación (403), Lalín y Redondela (comprobación anti-bots), Cangas (bloquea bots); las webs de Marín, Moaña, O Porriño y Cambados no resuelven con el dominio `.gal` (buscar el bueno). El listado de salas con contactos es privado (`privado/locales-provincia.csv`).

## Grandes recintos de Galicia (revisado el 9/12/2026)

Idea de Juan: los conciertos y espectáculos grandes visten mucho la agenda (se vio con el Auditorio Mar de Vigo), y la gente de la provincia también va a A Coruña o a Santiago para eso. Se buscaron los recintos grandes de toda Galicia y se miró si su programación se puede leer sola, por orden de lo que aportan.

| Prioridad | Fuente | Recintos | Cómo se lee | Notas |
|---|---|---|---|---|
| 1 | **Agenda cultural del Concello da Coruña** (`coruna.gal/cultura/gl/axenda/proximos-eventos`) | Coliseum, Teatro Colón, Teatro Rosalía de Castro, Palacio da Ópera (y bibliotecas, que no interesan) | El listado lleva schema.org en RDFa: `startDate`, hora («21.00 h»), recinto con latitud y longitud, precio e imagen de 1200 px. Se pide por rango de fechas (`DateRange_fechaIni`/`Fin`, `dd/mm/aaaa`) y se pagina con `argPag` (5 por página). | Del 10/12 al 31/3 dio 96 eventos, unos 30 en los cuatro recintos grandes (Bunbury, Cirque du Soleil, Sergio Dalma, La Cubana, The Book of Mormon, Carlos Núñez…). Trae avisos de «Cancelación» y «Aprazamento» como eventos (se descartan) y los partidos del Leyma. robots.txt lo permite. |
| 2 | **IFEVI** (Vigo, ya en la provincia) | Recinto ferial | WordPress con The Events Calendar: API `/wp-json/tribe/events/v1/events`, con fecha, recinto, precio e imagen. | Pocos eventos (ferias como Vigolandia), pero muy fácil. robots.txt prohíbe `?ical=`, no la API. El importador valdría para cualquier web con The Events Calendar. |
| 3 | **Sinfónica de Galicia** (`sinfonicadegalicia.com/concierto/<id>/…`) | Palacio da Ópera (A Coruña) | Unas 46 fichas de concierto en la portada; sin JSON-LD, habría que leer el HTML. | La agenda de A Coruña ya trae parte. |
| 4 | **Compostela Cultura** (`compostelacultura.gal`) | Auditorio de Galicia, Teatro Principal de Santiago, Real Filharmonía | Drupal con calendario por día y por género; sin datos estructurados. | robots.txt pide 10 s entre peticiones. |
| 5 | **Concello de Ourense** (`ourense.gal/gl/proximoseventos/`) | Auditorio Municipal, Teatro Principal | Fichas `/gl/evento/<slug>` en HTML. | Sin datos estructurados. |
| 6 | **Concello de Lugo** (`concellodelugo.gal/gl/axenda/portada-eventos?date=AAAA-MM`) | Auditorio Gustavo Freire | Drupal, vista por meses. | robots.txt pide 10 s. |

Otros recintos de Santiago que merece la pena vigilar, aunque no tengan fuente directa (revisado el 9/12/2026):

| Recinto | Qué tiene | Cómo vigilarlo |
|---|---|---|
| **Multiusos Fontes do Sar** | El gran recinto de Santiago: conciertos grandes (Fito, Camela, Rapants, Jaleo! el 10/4/2027) y el Obradoiro de baloncesto | Sin web con programación. Alerta con la agenda de Santiago Turismo y las ticketeras; o pedir que nos manden la programación. |
| **Palacio de Congresos de Galicia** (San Lázaro) | Musicales, monólogos y espectáculos de gira grandes | Se importa solo desde el 9/12/2026 (`palacio-santiago`, ver «Fuentes automatizables»). |
| **Monte do Gozo y Cidade da Cultura** (Gaiás) | Festivales al aire libre (O Son do Camiño) y conciertos puntuales | De temporada: mirarlos en primavera. La agenda de la Cidade da Cultura pide 10 s entre peticiones. |
| **Salón Teatro** (Centro Dramático Galego, Xunta) | Teatro | Programación en `centrodramatico.xunta.gal/gl/programacion`, en HTML sin datos estructurados: se podría leer. |
| **Sala Capitol** | Sala de conciertos de referencia, giras nacionales | Se importa sola desde el 9/12/2026 (`sala-capitol`, leyendo el HTML de la portada). robots.txt lo permite. |
| **Auditorio Abanca** (Afundación) | Conciertos y ciclos | Sin comprobar: la dirección probada no respondía. |

Para todos ellos, la **agenda de Santiago Turismo** (`santiagoturismo.com/axenda-cultural`) sirve de alerta con una revisión a mano semanal. Su RSS solo da lo de hoy y sin el recinto, así que no vale como fuente directa.

Descartadas:
- Turismo de Galicia: robots.txt prohíbe `/axenda-cultural/`.
- Palexco: prohíbe `/agenda/`.
- Santiago Turismo: el RSS solo da lo de hoy y sin recinto estructurado. Su robots.txt deja entrar a todos, pero cierra la puerta a los bots de IA.
- Cultura de Galicia (iCal que ya importamos): cubre toda Galicia pero trae poco, unos 114 eventos y casi ningún recinto grande.
- Multiusos Fontes do Sar y Coliseum: no tienen web propia con programación. El Coliseum sale en la agenda de A Coruña.
- Ticketeras y agregadores (Taquilla, Planomato, Songkick…): solo como alerta, como el resto de agregadores.
- **ataquilla.com** (revisado el 9/12/2026, a petición de Juan, en teatro, musicales, conciertos e infantil): las páginas de categoría (`entradas.ataquilla.com/es/ventaentradas/busqueda-categoria/<categoría>`) están detrás de un desafío de Cloudflare que pide JavaScript y no se puede leer de forma automática. Saltarlo sería esquivar su protección contra bots, así que no se hace. Además es una ticketera (agregador): como mucho, alerta mirándola a mano en el navegador. Mucho de lo suyo ya llega por la propia sala (Palacio y Capitol venden en ataquilla).
- Ferrol: no se encontró agenda legible.

**Hecho (9/12/2026):** A Coruña, IFEVI, el Palacio de Congresos de Santiago y la Sala Capitol se importan solos (ver «Fuentes automatizables»). Lo de A Coruña entra como «extra»:
- Solo de las fuentes con `"extra": true` y de sus `recintos`.
- Entra como pendiente: Juan decide qué se publica.
- En la web sale en la agenda general con su concello y al final de `/concellos`. Sus páginas van con `noindex` y no entra en el widget ni en el mediakit.

Pendiente de pensar: si los extras van mezclados en la agenda de cada día o en un bloque propio, del tipo «Grandes eventos en Galicia». Siguientes candidatas, por orden: Compostela Cultura (Auditorio de Galicia y Teatro Principal), Salón Teatro, Sinfónica de Galicia, Ourense y Lugo.
