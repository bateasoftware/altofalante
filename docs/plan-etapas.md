# Plan por etapas: de agenda local a unos euros al mes

**Meta:** 300 €/mes recurrentes como primer objetivo (etapa 3) y después 500 €/mes (etapa 4). Decidido el 7/12/2026.

Escrito el 7/12/2026, con las estadísticas del 25/11 al 7/12. Revisar cada mes con las cifras de `/admin/estadisticas`.

## Dónde estamos (semana limpia, 1–7 dic 2026)

- **Unas 45 visitas a fichas a la semana.** Casi todas llegan de fuera:

| Origen | Llegadas |
|---|---|
| Historias de Instagram | 28 |
| Facebook (fichas que otros compartieron) | 21 |
| Enlace de la bio | 9 |
| Correo a asociaciones | 9 |
| Buscadores | 6 |

- **Desde la agenda se abren pocas fichas:** el 1,4 % de las tarjetas vistas.
- **Los botones de la ficha casi no se usan:** cómo llegar, calendario, inscripción y compartir.
- **Del correo a asociaciones, ninguna respuesta todavía**, aunque hubo 9 visitas.
- **Lo que funciona:** las historias diarias y los organizadores que comparten su ficha (el torneo de tenis).

Lo que más limita no es la web, sino el tiempo de una persona y la cantidad de gente que la conoce. Vender cuesta lo mismo con 50 visitas que con 5.000, pero solo con 5.000 se puede cobrar. Por eso el orden es: **audiencia → algo que vender → cobrar → repetir**.

## Las cifras que hay que vigilar

| Cifra | Hoy | Para empezar a cobrar | Para que sea recurrente |
|---|---|---|---|
| Páginas vistas al mes (Estadísticas → «Qué se mira en la web») | se cuenta desde el 7/12 | 5.000 | 20.000 |
| Seguidores en Instagram | — | 1.000 | 3.000 |
| Eventos publicados por semana | ~40 | 80 (provincia) | 150 |
| Eventos que nos mandan (no recogidos a mano) | casi 0 | 10 por semana | 30 por semana |
| Organizadores que comparten su ficha | 1 | 10 | 40 |

## Etapa 1 (diciembre–enero): que la provincia sepa que existimos

**Objetivo: 5.000 páginas vistas al mes y 1.000 seguidores.**

1. **Zona: toda la provincia de Pontevedra.** Hecho el 7/12: los 61 concellos con su comarca. A partir de aquí entra lo que Cultura de Galicia publica de la provincia, y la web, el mapa y «Cerca de ti» la cubren entera. Falta que lleguen eventos de cada comarca:
   - O Morrazo, O Salnés y Caldas primero: mucha vida en verano y en Navidad, y están pegados a Vigo y Pontevedra.
   - Luego O Baixo Miño y O Condado; por último Deza, Tabeirós y A Paradanta.
   - Por cada comarca: localizar la agenda del concello y añadirla a `data/fuentes.json` como `revision-manual`. Si tiene iCal o RSS, se importa sola.
2. **Instagram a diario:** historias del día cada mañana y el carrusel «Plan de finde» los jueves. Es lo que trae gente.
3. **Organizadores que comparten:** al publicar su evento, mandarles el enlace de la ficha y la «📲 Imagen para historias». El caso del tenis demuestra que funciona.
4. **Salas y locales de música y espectáculos** (lista en `privado/locales-movimiento.csv`): un correo corto ofreciendo publicar gratis su programación, con enlace a `/organizadores?utm_source=email&utm_medium=outreach&utm_campaign=locales_2026-12`.
   - Son los primeros candidatos a pagar después, porque venden entradas.
   - Seguimiento a los diez días a quien no conteste, mejor por Instagram o por teléfono que por otro correo.
5. **Asociaciones:** las de prioridad alta que no contestaron, un segundo intento por WhatsApp o teléfono. Muchas no miran el correo.
6. **SEO:** dar de alta Search Console (ver `docs/pendientes-juan.md`). Las páginas «finde» y «con niños» de cada concello de la provincia ya existen en cuanto tengan eventos.

## Etapa 2 (febrero–marzo): primeros 100 €/mes

**Objetivo: los primeros clientes pagando, aunque sea poco.** Lo más fácil de vender es lo que ya está hecho:

| Producto | Para quién | Precio orientativo | Qué hay hecho |
|---|---|---|---|
| **Evento promocionado** (sale arriba en su día, tarjeta grande, en las historias) | Salas, bares con música, comercios, academias | 9–15 € el evento o 25 € la semana | Todo: `promocionado_desde/hasta`, etiqueta legal, métricas aparte |
| **Informe completo** para el organizador (visitas, de dónde llegan, CSV) | Concellos, salas, festivales | 5–10 €/mes o incluido en el promocionado | Informe y CSV hechos; falta cobrarlo |
| **Patrocinio del «Plan de finde»** de Instagram (una marca por semana) | Comercio local, hostelería | 20–40 € la semana | Falta una casilla para el patrocinador en `/admin/instagram` |

Para cobrar sin programar nada todavía:

- **Enlaces de pago de Stripe** (Payment Links), uno por producto. Se cobra y luego se marca a mano el promocionado en el panel.
- **Vercel Pro** (unos 20 $/mes) en cuanto se cobre algo: el plan gratuito no permite uso comercial. Es el primer gasto, y el primer objetivo es cubrirlo.
- **Papeles:** aviso legal con titular, condiciones de los promocionados y facturas. Consultarlo con una gestoría (alta en Hacienda; el régimen de autónomos depende de la cantidad). Es decisión tuya y está en `docs/pendientes-juan.md`.
- **Página `/anunciate`:** ya existe con cifras reales. Ponerle los precios y el botón de pago.

Primeros clientes que tantear: las salas que contesten al correo de la etapa 1 y los comercios que ya publican (Súper Giraldez, Parque Comercial Nasas, Hotel Entre Robles).

## Etapa 3 (abril–junio): 300 €/mes recurrentes

**Objetivo: ingresos que se repiten solos cada mes.**

1. **Widget de pago** para hoteles, campings y casas rurales: la agenda de su zona en su web, unos 5–10 €/mes. El widget ya existe; falta el cobro mensual (Stripe Billing) y una página de alta.
2. **Concellos:** un acuerdo de difusión con un concello pequeño (widget en su web, informe mensual, sus eventos siempre destacados), por 50–150 €/mes. Un contrato menor no necesita concurso. Empezar por uno que ya mande eventos.
3. **Newsletter «Plan de finde»** (ya estaba en la visión), con un patrocinador por envío.
4. **Promocionado en autoservicio:** el organizador elige el evento y los días, paga y se activa solo. Programarlo solo cuando haya al menos cinco clientes al mes pagando a mano.

## Etapa 4 (verano 2027): temporada alta y 500 €/mes

Fiestas, festivales y turistas: el mejor momento para vender promocionados y patrocinios.

- Prepararlo en mayo: páginas «Festas de [mes] en [concello]», campaña a festivales y comisiones de fiestas, y precios de temporada.
- Objetivo: 500 €/mes. Por ejemplo, 10 eventos promocionados al mes (unos 150 €), 2 concellos (unos 200 €), 10 widgets (unos 80 €) y patrocinio de la newsletter o de Instagram (unos 100 €).
- Con unas 20.000 páginas vistas al mes, publicidad display discreta, sin cookies de rastreo, en los huecos de autopromoción que ya existen (`Autopromo`).

## Qué no hacer (de momento)

- No vender a puerta fría a quien no nos conoce: primero publicar gratis y enseñar cifras.
- No automatizar el cobro antes de tener clientes que paguen a mano.
- No meter Google Analytics ni cookies de publicidad: la web no tiene banner de cookies y es un punto a favor.
- No abrir otra provincia hasta que la de Pontevedra tenga eventos en todas las comarcas.

## Revisión mensual (15 minutos)

1. En `/admin/estadisticas` (30 días): páginas vistas, de dónde llegan, secciones y qué se usa.
2. Comparar con la tabla de cifras de arriba y decidir si se pasa de etapa.
3. Apuntar aquí debajo lo aprendido y la cifra de ingresos del mes.

| Mes | Páginas vistas | Seguidores IG | Eventos/semana | Ingresos | Notas |
|---|---|---|---|---|---|
| dic 2026 | | | ~40 | 0 € | Provincia entera, medición por secciones, campaña a locales |
