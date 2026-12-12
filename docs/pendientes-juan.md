# Lo que te toca a ti (Juan)

Todo el código está hecho. Lo que queda depende de ti: crear cuentas, poner claves y decidir. **No me pases claves por el chat.**

Última actualización (2026-12-07): plan por etapas en `docs/plan-etapas.md` (ingresos y provincia); SEO sigue siendo lo primero.

## 🔝 Lo primero: que Google conozca la web (SEO)

La web tiene menos de dos semanas y el dominio altofalante.es, una. Sin Search Console Google la descubre poco a poco y no sabemos qué ve. En producción no hay etiqueta de verificación (`GOOGLE_SITE_VERIFICATION` vacía), así que o no está dada de alta o se verificó por DNS.

- [ ] **Search Console** (pasos más abajo, «Dar de alta la web en Google Search Console»): verificar `https://altofalante.es`, enviar `sitemap.xml` y, en *Inspección de URLs*, pedir indexar la portada, `/concello/vigo`, `/concello/baiona`, `/concello/nigran`, `/concello/gondomar`, `/finde` y `/ninos`.
- [ ] **Perfil de Instagram y otras webs:** el enlace a altofalante.es en la bio y en cada publicación ayuda a que Google la encuentre y la asocie al nombre. Si alguna asociación o concello os enlaza desde su web (o pone el widget), mejor aún.
- [ ] **En unos días, busca `site:altofalante.es`** en Google: salen las páginas que ya tiene. El icono nuevo y el nombre «altofalante» encima del resultado tardan días o semanas en cambiar; se acelera pidiendo indexar la portada.
- **Ya hecho en el código:** la portada y las páginas de concello traen los eventos en el HTML (antes Google veía la agenda vacía), `favicon.ico` de 48 px e icono de 192 px (Google no usaba el de 256), datos `WebSite`/`Organization` con el nombre y el logo, sitemap con las dos lenguas.

- [ ] **Dos eventos mal ubicados (7/12/2026):** el Belén de Valga y «Os Bolechas» (Cerdedo-Cotobade) entraron de Cultura de Galicia como si fueran de la ciudad de Pontevedra. En `/admin/publicados`, ábrelos y cambia el concello a «Valga» y «Cerdedo-Cotobade» (ahora ya son de la zona: la provincia entera); pega las coordenadas del sitio si las tienes.

## Qué cuesta dinero y qué no

| Servicio | Para qué | Coste | Estado |
|---|---|---|---|
| **Turso** | Base de datos: pendientes, publicados y carteles | Gratis (plan gratuito, sin tarjeta) | ✅ Usar ahora |
| **Vercel** (plan Hobby) | Alojar la web | Gratis. Ojo: Hobby es para uso **no comercial**; cuando metas publicidad o destacados de pago habrá que pasar a Pro | ✅ Ya lo usas |
| **GitHub Actions** | Importar eventos cada mañana | Gratis | ✅ Usar ahora |
| **Gmail + Apps Script** | Recibir carteles por email | Gratis | Opcional |
| **Cloudflare Turnstile** | Antispam del formulario | Gratis | Solo si llega spam |
| **API de Claude** (`ANTHROPIC_API_KEY`) | Leer el cartel y rellenar los datos solo | **De pago por uso**: unos céntimos por cartel | ⏸ Aparcado |
| **WhatsApp Business** | Que te manden carteles a un número | **Número de teléfono** (una línea) + **avisos tras 24 h** (céntimos por mensaje). Recibir y contestar en 24 h es gratis | ⏸ Aparcado |
| **Vercel Blob** | Guardar carteles fuera de la base de datos | Ya no hace falta: los carteles van en Turso | ✖ No usar |
| **Supabase** | Alternativa a Turso | Gratis, pero no hace falta | ⏸ Más adelante, si quieres (hay migración preparada) |
| **Dominio propio** | `altofalante.es` (comprado en Hostinger) | Unos euros al año | 🔄 Comprado; falta que el DNS propague y verificar |

### Sin la API de Claude, ¿cómo entran los eventos?

**Todo sigue funcionando:** el formulario de `/enviar`, el email y las fuentes automáticas. La diferencia es quién rellena los datos:

- **Carteles sueltos (formulario, email):** llegan al panel `/admin` como **"✍️ Por completar"**, con el cartel y lo que escribió quien lo mandó. Rellenas título, fecha, lugar y categorías mirando el cartel. Son 1 o 2 minutos por cartel.
- **Muchos carteles o un programa en PDF:** déjalos en `data/entrada/` y **pídeme a mí** (Claude Code) "extrae los carteles de data/entrada". Lo hago con tu suscripción, sin la API. Después ejecutas `npm run subir-pendientes` y los revisas en `/admin`.
- **Fuentes automáticas** (Cultura de Galicia y agenda de Vigo): no usan IA, así que siguen igual. Solo el boletín del SERGAS (un PDF) necesita la IA; sin ella, lo extraigo yo cuando me lo pidas.

## Cómo se usa el panel `/admin`

- **En el móvil (iPhone):** entra en `https://altofalante.es/admin` desde Safari, inicia sesión y usa *Compartir → Añadir a pantalla de inicio*. Se instala como una app aparte, **«altofalante admin»**, que abre directamente el panel. En la web normal también hay un enlace «Administración» al final de la página.
  - La app instalada en iOS **no comparte la sesión con Safari**: la primera vez tienes que escribir la contraseña dentro de ella. Dura 30 días.
  - Si tenías añadida antes la web a la pantalla de inicio, bórrala y añade el panel de nuevo.

- **Pendientes** (lo que llega): abre uno, rellena y pulsa **Publicar**. Sin hora, sin coordenadas: solo lo que sepas.
  - **Cuándo:** elige el día. La hora es opcional. Si dura varios días, pon el último en «Hasta el día» y deja las horas vacías. «+ Añadir otro día u horario» para más sesiones.
  - **Dónde:** escribe el nombre del sitio. Si es un **lugar habitual** (aparece en la lista al escribir), sus coordenadas y dirección se ponen solas. Si no, pega las coordenadas de Google Maps tal cual (clic derecho sobre el sitio en Google Maps → se copian, p. ej. `42.1115, -8.7608`) o déjalas vacías (centro del concello, aproximado). Marca **«Guardar como lugar habitual»** y la próxima vez ya estará. Hay un enlace «Buscar en Google Maps» con el nombre del sitio. Si el nombre se parece a un lugar habitual («Auditorio de Nigrán», «Cines da Ramalosa»…), aparece «¿Es uno de estos lugares habituales?»: tócalo y se pone ese lugar.
  - **Duración** (en «Inscripción, extras y más»): las exposiciones y muestras que duran una semana o más ya no se repiten en la agenda: salen el día que abren («Inaugura»), en su última semana («Últimos días») y, mientras tanto, en el bloque plegable «En curso» y en `/exposiciones`. Es automático; si alguno lo clasifica mal, cámbialo ahí a «Larga» o «Normal».
  - **Lugares** (botón arriba, `/admin/lugares`): mapa con todos los lugares habituales (azul exacto, naranja aproximado). Clic en uno para editarlo, clic en el mapa para colocarlo o crear uno nuevo ahí. Al guardar un lugar, **todos los eventos que lo usan** (publicados y pendientes, del mismo concello y con ese nombre) se actualizan con sus coordenadas y dirección: así revisas las coordenadas de todos desde aquí. Borrar un lugar no toca los eventos. En «Salen en eventos y aún no son habituales», si una variante se parece a un lugar habitual verás «¿Es el mismo que…? Unificar»: pasa todos sus eventos (publicados y pendientes) al lugar habitual.
  - **Sin cartel:** los eventos sin imagen muestran una ilustración genérica de su categoría (Navidad tiene preferencia). Es solo presentación: no se guarda nada y desaparece sola cuando subes un cartel.
  - **Cartel:** si no tiene, «Añadir un cartel» sube una imagen (se reduce sola). Si ya tiene, «Cambiar el cartel».
  - **Filtrar por emisor:** debajo del título hay un botón por cada origen (`vigo-agenda-cultural`, `cultura-gal`, WhatsApp, formulario…) con su número de pendientes, y filtros para «Posibles duplicados» y «Por completar».
  - **Publicar por lotes:** con los mismos marcados, «Publicar (N)» los publica de una vez, tal como están. Se dejan en pendientes (y te dice por qué) los que tienen **posible duplicado**, **errores** para publicar (fecha, lugar, categorías…) o un **email de aviso** (esos se publican desde su ficha, para enviarle el mensaje). Los que llegaron por WhatsApp se avisan solos.
  - **Descartar por lotes:** cada pendiente tiene una casilla. Marca los que quieras, o pulsa «Seleccionar los N» para marcar todos los de la vista filtrada, y «Descartar». Lo descartado no vuelve a entrar al importar.
  - **Revisar uno a uno (cola):** el botón «Revisar uno a uno» abre el primero. En el ordenador o la tablet (pantalla ancha) verás **la cola de pendientes a la izquierda, el formulario en el centro y el cartel fijo a la derecha**, para compararlo mientras rellenas. **Publicar y siguiente** (o **Guardar y siguiente**) pasa solo al siguiente sin volver a la lista; si el filtro de emisor está puesto, se respeta. Atajos: **Ctrl/⌘ + Intro** publica, **Ctrl/⌘ + S** guarda, **Alt + ↑/↓** cambia de pendiente. Si al publicar hay que avisar a mano por WhatsApp o hay advertencias, se muestra antes la pantalla de resultado. Al descartar también se pasa al siguiente.
  - **Publicar los de confianza (opcional):** apagado por defecto. Si algún día quieres, se activa por emisor en `data/reglas.json` (ver `docs/reglas-confianza.md`): aparece un botón que publica de golpe los que vienen de emisores con historial limpio. Nunca publica solo.
- **Publicados** (botón arriba, `/admin/publicados`): todos los eventos que se ven en la web, próximos y pasados. Entra en uno para **editarlo** (título, fechas, lugar, cartel…) o **retirarlo** de la web.
  - La dirección de la página (`/evento/…`) no cambia al editar.
  - Los 5 eventos iniciales viven en el repositorio (`data/eventos`). Salen marcados "Repositorio": al guardar cambios pasan a la base de datos y se editan desde ahí; al retirarlos se ocultan. No hay que tocar nada en GitHub.
  - Retirar no borra: queda guardado como descartado.

## Fuentes de «revisión manual» y la sesión de procesado

Las fuentes de `revision-manual` de `data/fuentes.json` (webs de concellos, bibliotecas, turismo…) **no se importan solas**: no tienen calendario ni feed. `npm run revisar-fuentes` solo te recuerda cuáles toca mirar.

Para no tener que entrar tú en cada web, hay una **sesión aparte** que lo hace por ti (sin la API de pago):

- **Qué haces tú:** abres la sesión «Procesar envíos de WhatsApp y enlaces» y le pasas lo que te llega:
  - fotos de WhatsApp, con o sin texto;
  - PDF de programas;
  - enlaces a eventos;
  - o le dices «revisa las fuentes de hoy».
- **Qué hace ella:** lee cada cosa, extrae los eventos, los deja como **pendientes** y te resume qué ha dejado y qué dudas hay. Tú los revisas y publicas en `/admin`.
- **Límites:** solo lee webs que dejan leerse (respeta `robots.txt`). **Nada de Instagram ni Facebook**: si el cartel está ahí, pásale la imagen o el texto. Nunca publica ella.
- **Cómo funciona por dentro:** `npm run anadir-pendiente` y la guía `docs/procesar-envios.md`.

## Cambio de nombre a altofalante: lo que te toca

La web ya se llama altofalante (logotipo, colores, iconos, textos). Lo que depende de tus cuentas:

- [ ] **Dominio `altofalante.es`** (comprado en Hostinger). Hecho: añadido en Vercel (*Settings → Domains*, con `www` redirigiendo) y `NEXT_PUBLIC_SITE_URL=https://altofalante.es`. Falta: que los registros DNS de Hostinger (A `@` → `76.76.21.21`, CNAME `www` → `cname.vercel-dns.com`, o los que indique Vercel) propaguen y Vercel diga «Valid Configuration». Después: actualizar el webhook de WhatsApp (`https://altofalante.es/api/whatsapp`), la URL de `/api/entrada` en Apps Script y reinstalar la app «altofalante admin» desde `https://altofalante.es/admin`.
- [x] **Vercel:** el proyecto ya se llama `altofalante` (altofalante.vercel.app; la web va en altofalante.es).
- [x] **GitHub:** el repositorio ya se llama `bateasoftware/altofalante` (30/11/2026). GitHub redirige el nombre antiguo y Vercel sigue conectado. Si en Vercel tienes la variable `GITHUB_REPO`, cámbiala a `bateasoftware/altofalante`.
- [ ] **Gallego y páginas nuevas (revisar):** la web ya está en gallego bajo `/gl` y hay páginas «este fin de semana» y «con niños» por concello. Las traducciones las he hecho yo: conviene que alguien que escriba gallego a diario las lea (`src/lib/i18n/textos.ts`, bloque `gl`) y me diga qué cambiar. En Search Console, vuelve a enviar `sitemap.xml` (ahora lleva las dos versiones con hreflang) y pide indexar `/finde` y `/ninos`.
- [ ] **Instagram (@hola.altofalante):** cada jueves por la tarde, entra en `/admin/instagram` (botón «📸 Instagram» del panel), revisa los planes (quita los que no quieras), pulsa «Compartir (móvil)» o «Descargar» y pega el texto, que ya queda copiado. El lunes puedes hacer lo mismo con «Próximos 7 días». Pon `altofalante.es/?de=ig-bio` como enlace de la bio (la marca sirve para contar en Estadísticas cuánta gente llega desde ahí). Semana tipo (todo se prepara la víspera y se programa; para programar hace falta cuenta profesional y las historias se programan en Meta Business Suite), temas e historias con enlace: en `/admin/manual#instagram`. Para publicar sin pasar por el móvil (nivel 2, con la API de Meta) haría falta pasar la cuenta a profesional y crear una app en Meta for Developers: pídemelo cuando quieras.
- [ ] **Seguridad (revisión del 30/11/2026):**
  - `ADMIN_CLAVE` larga: al menos 16 caracteres, mejor una frase de 4–5 palabras. Es la única llave del panel y la sesión dura 30 días. Si alguna vez sospechas que alguien la tiene, cámbiala en Vercel y redespliega: se cierran todas las sesiones. Tras 5 contraseñas mal desde el mismo sitio, el panel no deja entrar durante 15 minutos (también a ti).
  - Pon `INFORMES_SECRETO` en Vercel (si no, los enlaces de informes dependen de `ADMIN_CLAVE`).
  - Activa Turnstile en `/enviar` (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`, gratis en Cloudflare) antes de que llegue spam.
  - Opcional: en Vercel, *Firewall*, una regla de límite de peticiones para `/admin/entrar` y `/api/`.
- [ ] **Search Console:** con el dominio nuevo, añade la propiedad nueva y envía el sitemap. Si cambias de dirección, usa *Cambio de dirección* en la propiedad antigua.
- [ ] **Email y redes:** si creas `hola@altofalante.gal` o cuentas en redes, pásamelo y lo pongo en `NEXT_PUBLIC_EMAIL_ENVIO` y en el guion de contacto.
- [ ] **Lema:** «Que se saiba.» está puesto como propuesta (pie de página e imagen para compartir), en `src/lib/sitio.ts`. El botón de la cabecera sigue siendo «+ Enviar evento» (la interfaz va en castellano); si prefieres «Corre a voz», dímelo.
- **No cambia:** la base de datos de Turso se sigue llamando `axenda` (no hace falta tocarla) y la app instalada en el móvil se actualiza sola con el icono nuevo (en iOS, a veces hay que borrarla y añadirla de nuevo para ver el icono nuevo).

## Ahora (todo gratis), en este orden

### 1. Crear la base de datos en Turso

Tienes la herramienta de Turso instalada en el Mac y con sesión iniciada (cuenta `bateasoftware`, donde ya está `radar-gasolineras`). Hay dos opciones:

- **A. La creo yo.** Dime "crea la base de Turso" y ejecuto estos comandos por ti, enseñándote lo que hago. Al final te digo dónde quedan los valores; no hace falta que me los pases.
- **B. La creas tú**, en la Terminal, dentro de la carpeta del proyecto:

```bash
turso db create axenda
```

```bash
turso db show axenda --url
```

```bash
turso db tokens create axenda
```

El primer comando crea una base **nueva** solo para el proyecto, sin tocar la de `radar-gasolineras`. El segundo te da la **URL** (empieza por `libsql://`) y el tercero un **token** (una cadena larga). Guarda los dos en tu gestor de contraseñas.

No hay que crear tablas ni configurar nada más en Turso: la web las crea sola la primera vez.

### 2. Poner las claves (dónde va cada cosa)

Las "claves" son valores que la web lee al arrancar (variables de entorno). Van en **dos sitios**:

**a) En Vercel (para la web publicada).** Vercel → proyecto `altofalante` → *Settings* → *Environment Variables*. Añade una a una, marcando *Production*:

| Nombre | Valor |
|---|---|
| `TURSO_DATABASE_URL` | la URL del paso 1 (`libsql://…`) |
| `TURSO_AUTH_TOKEN` | el token del paso 1 |
| `ADMIN_CLAVE` | una contraseña que **inventas tú** para entrar en `/admin` (mínimo 8 caracteres; mejor una frase larga) |

Después: *Deployments* → en el último, menú ⋯ → *Redeploy*. Sin esto no se aplican.

**b) En tu Mac (para probar en local y para los comandos `npm run …`).** Crea un archivo llamado `.env.local` en la carpeta del proyecto con estas tres líneas:

```
TURSO_DATABASE_URL=libsql://…
TURSO_AUTH_TOKEN=…
ADMIN_CLAVE=…
```

Ese archivo no se sube nunca a GitHub (está en `.gitignore`). Si eliges la opción A del paso 1, te lo creo yo.

**No pongas `ANTHROPIC_API_KEY`:** es la clave de la API de Claude, que se paga por uso. Mientras no esté, todo funciona en modo "por completar".

### 3. Activar la importación diaria (GitHub)

Cada mañana trae solos los eventos de Cultura de Galicia y de la agenda de Vigo a tu panel.

1. Ve a https://github.com/bateasoftware/altofalante → *Settings* → *Secrets and variables* → *Actions*.
2. En *Secrets* → *New repository secret*, crea `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` con los mismos valores.
3. En la pestaña *Variables* → *New repository variable*: nombre `IMPORTAR_ACTIVO`, valor `true`.
4. Para probarla ya: *Actions* → *Importar eventos* → *Run workflow*.

### 4. Probar que todo va

1. Entra en `https://altofalante.es/enviar` y manda un cartel de prueba con el formulario.
2. Entra en `https://altofalante.es/admin` con tu `ADMIN_CLAVE`. Debe aparecer como "✍️ Por completar".
3. Rellénalo y pulsa *Publicar* (o *Descartar* si era de prueba).
4. **Devuélveme:** "probado", o lo que haya fallado. Si falla, mira *Vercel → Logs*.

## Cuando puedas (gratis, pero lleva tu tiempo)

- [ ] **Revisar las fuentes "sin verificar".** Ejecuta `npm run revisar-fuentes -- --todas` para verlas.
  - **Cuáles:** Cines da Ramallosa, Biblioteca de Baiona, Mancomunidade de Val Miñor (su web daba error), Turismo Rías Baixas, redes y prensa.
  - **Qué hacer:** corrige la URL en `data/fuentes.json` y pon `"estado": "verificada"`, o pásame la URL buena.
- [ ] **Completar los lugares** en `/admin/lugares` (botón «Lugares» del panel). Arriba a la derecha salen los sitios que aparecen en eventos y aún no son habituales: «Situar», clic en el mapa donde está (o pega las coordenadas de Google Maps) y «Guardar». Los naranjas del mapa son aproximados: ábrelos y afínalos igual. La primera vez se cargan solos los de `data/lugares.json`.
- [ ] **Publicación automática en redes (12/12/2026).** Todo gratis; se gestiona en `/admin/redes` y lo explica el manual (`/admin/manual#redes`). Pasos:
  1. Instagram en cuenta profesional (Empresa) y una página de Facebook «altofalante» vinculada a Instagram.
  2. App en developers.facebook.com (tipo Empresa, productos «Instagram» con inicio de sesión de Facebook e «Inicio de sesión con Facebook para empresas»), en modo desarrollo. En Vercel: `META_APP_ID` y `META_APP_SECRET`.
  3. Google Cloud: proyecto con YouTube Data API v3, pantalla de consentimiento externa **publicada** («En producción»; en «Prueba» la conexión caduca a los 7 días) con el permiso `youtube.upload`, e ID de cliente OAuth «Aplicación web» con redirección `https://altofalante.es/admin/redes/youtube`. En Vercel y en los secretos de GitHub: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Si los Shorts quedan privados, pide la auditoría de la API (formulario «YouTube API Services Audit»).
  4. TikTok for Developers: app con Login Kit y Content Posting API (sin Direct Post), scope `video.upload`, redirect `https://altofalante.es/admin/redes/tiktok`, privacidad y condiciones `https://altofalante.es/privacidad`; envíala a revisión y, mientras, añade tu cuenta en Sandbox. En Vercel y GitHub: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`.
  5. Una clave aleatoria (`openssl rand -hex 32`) como `REDES_FIRMA` en Vercel y en GitHub.
  6. Redesplegar en Vercel, conectar las tres cuentas en `/admin/redes`, encender «Publicar automáticamente» y crear en GitHub la variable `REDES_ACTIVO=true`. Para probar: Actions → «Publicar en redes» → «Run workflow».
- [ ] **TikTok (11/12/2026).** Pon `altofalante.es/?de=tt-bio` como enlace del perfil (Estadísticas lo separa como «TikTok · enlace del perfil»; hace falta la cuenta en modo empresa o 1.000 seguidores para poder poner enlace: mientras, en el texto). Los vídeos salen de `/admin/instagram` («🎬 Vídeo para TikTok, Reels y Shorts» y la cortinilla): grábalos, súbelos con un sonido de moda y reutilízalos como Reels. **YouTube:** solo si te animas a subir los mismos vídeos como Shorts (cero trabajo extra); un canal de vídeos largos no compensa ahora.
- [ ] **Fichas de organizadores (opcional).** En `data/organizadores.json` puedes poner, por organizador, su web, su Instagram, su Facebook y su logo: salen en su página pública y se cuenta quién pincha. Si das de alta una asociación ahí, su página existe aunque aún no tenga eventos. Ejemplo: `"concello-de-gondomar": { "web": "https://…", "instagram": "…" }`.
- [ ] **Salas y locales de música y espectáculos (7/12/2026).** Tres borradores en Gmail sin enviar (Teatro Ensalle, La Fábrica de Chocolate y Auditorio Mar de Vigo): revísalos y envíalos. Los demás locales no publican email: el mensaje para Instagram está en `privado/locales-mensaje-instagram.md`, y la lista está en el panel, en 🤝 Contactos (etiqueta `locales-2026-12`): apunta ahí con «Anotar» a quién escribes y quién contesta. Campaña `locales_2026-12`: sale en Estadísticas → Campañas. Plan completo en `docs/plan-etapas.md` (etapa 1).
- [ ] **Asociaciones que no contestaron:** a los diez días (desde el 14/12), segundo intento por WhatsApp o teléfono a las de prioridad alta. Muchas no miran el correo. En 🤝 Contactos, filtro «Sin respuesta hace 10 días o más»: son las 30 a las que se escribió el 4/12.
- [ ] **Escribir a concellos, asociaciones, ANPAs y clubes.** Enlaces del correo (en gallego, con la marca de la campaña para medirla): `https://altofalante.es/gl/organizadores?utm_source=email&utm_medium=outreach&utm_campaign=asociacions_2026-12` y de ejemplo `https://altofalante.es/gl/organizador/concello-de-gondomar?utm_source=email&utm_medium=outreach&utm_campaign=asociacions_2026-12`. Nunca pongas el enlace de un informe. El listado está en el panel, en 🤝 Contactos (etiqueta `asociaciones-2026-12`; el CSV original sigue en `privado/contactos-difusion.csv`, solo en tu ordenador): 307 contactos, 236 con email. Apunta ahí con «Anotar» a quién escribes y quién contesta. El guion y de dónde sale cada lista, en `docs/fuentes.md`. Empieza por los de prioridad alta: concellos y federaciones (pueden reenviarlo a todas sus asociaciones) y los organizadores que ya salen en altofalante.
  - **Ojo:** manda los correos de uno en uno o en copia oculta (CCO), nunca con todas las direcciones a la vista.
  - **Por qué:** que te manden ellos los carteles es lo que más eventos trae.
  - **Devuélveme:** si alguno tiene un calendario de Google o un ICS: lo añado como fuente automática.
- [ ] **Revisar las fuentes manuales cuando toque.** `npm run revisar-fuentes` te dice cuáles tocan hoy. Al terminar, márcalas con `npm run revisar-fuentes -- --marcar id1 id2`.
- [ ] **(Opcional) Carteles por email.** Sigue `docs/entrada-automatica.md`. Es gratis y necesita las variables `ENTRADA_SECRETO` en Vercel, un filtro de Gmail y un script de Apps Script.
- [ ] **Difundir el widget** (`/widget`) entre hoteles, campings, casas rurales y concellos.
- [ ] **Mirar `/admin/cobertura`** cada semana o cada dos, para ver qué canal funciona.

## Decisiones pendientes

- [ ] **Política de privacidad y aviso legal.** Hacen falta por el RGPD: guardamos el email de quien manda un evento, solo para avisarle, y se borra al publicar. También los pide Meta si algún día activas WhatsApp.
  - **Devuélveme:** quién es el responsable (nombre o razón social, NIF y email de contacto). Con eso redacto `/privacidad` y `/aviso-legal`.
- [ ] **¿Importamos las exposiciones y programas largos de Vigo?** Su agenda abierta solo da lo de hoy y sin hora. **Devuélveme:** "sí" o "no". Si es no, los filtro.
- [ ] **Umbral de duplicados.** Ahora: 85 % para no crear otro y 50 % para marcarlo. Avísame si ves falsos positivos.

## Estadísticas y publicidad

Todo sin cookies ni datos personales: **no hace falta banner de consentimiento**.

**Qué hay:**
- **Métricas propias por evento** (lo que se vende):
  - visitas a la ficha;
  - apariciones en la agenda;
  - clics desde la agenda;
  - «cómo llegar», «añadir al calendario», «inscripción» y «compartir».
  Se guardan por día en Turso, ya activas. No cuentan los bots ni tus visitas mientras tienes la sesión del panel abierta.
- **`/admin/estadisticas`:**
  - totales del periodo (7, 30, 90 días o un año);
  - eventos más vistos;
  - desglose por concello y por categoría;
  - visitas por semana;
  - destacados frente a normales;
  - el enlace del informe de cada organizador.
- **Informe de organizador:** página con enlace secreto (sin contraseña, fuera de buscadores) con las cifras de sus eventos y una frase lista para enviar («Tu evento tuvo X visitas…»). Se guarda en PDF, se comparte o se descarga en CSV.
- **Destacados:** en la ficha de un evento (panel) rellena «Destacado hasta». Sale marcado como «Destacado» y sus apariciones y clics se miden aparte.
- **`/anunciate`:** media kit público con cifras reales de los últimos 30 días.
  - Mientras haya menos de 100 visitas a fichas, enseña «Estamos empezando» en lugar de cifras pequeñas.
  - Enlazado en el pie de la web.

**Lo que te toca:**

- [ ] **Activar Vercel Web Analytics y Speed Insights** (gratis en el plan Hobby, con un límite mensual de eventos):
  - **Dónde:** Vercel → proyecto → pestaña *Analytics* → *Enable*, y pestaña *Speed Insights* → *Enable*.
  - **Por qué:** son las visitas a toda la web (portada, concellos…), no solo a las fichas. El código ya está puesto; sin activarlas no recogen nada.
  - **Devuélveme:** nada.
- [ ] **Dar de alta la web en Google Search Console** (gratis):
  1. Entra en https://search.google.com/search-console → *Añadir propiedad* → **Prefijo de la URL** → `https://altofalante.es` (solo cuando el dominio ya cargue; si no, la verificación falla).
  2. Método de verificación **Etiqueta HTML**. Copia solo el valor de `content="…"` (una cadena larga).
  3. Ponlo en Vercel como variable `GOOGLE_SITE_VERIFICATION` (Production) y vuelve a desplegar.
  4. Vuelve a Search Console y pulsa *Verificar*.
  5. En *Sitemaps*, añade `sitemap.xml` y envía.
  - **Por qué:** para ver con qué búsquedas llegan y que Google indexe las fichas (y las muestre en su buscador de eventos).
  - **Devuélveme:** «verificado». Si cambias de dominio, hay que dar de alta el nuevo.
- [ ] **(Opcional) Poner `INFORMES_SECRETO` en Vercel**, una clave larga (`openssl rand -hex 32`).
  - Firma los enlaces de los informes de organizadores. Sin ella se usa `ADMIN_CLAVE`, así que **si cambias la contraseña del panel, los enlaces ya enviados dejan de funcionar**. Con `INFORMES_SECRETO` son independientes.
- [ ] **(Opcional) Plausible o Umami**, si algún día quieres otra analítica en lugar de la de Vercel (o además):
  - **Plausible:** `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` = tu dominio (de pago; o `NEXT_PUBLIC_PLAUSIBLE_SRC` si lo alojas tú).
  - **Umami:** `NEXT_PUBLIC_UMAMI_WEBSITE_ID` (Umami Cloud tiene plan gratuito; o `NEXT_PUBLIC_UMAMI_SRC` si lo alojas tú).
- [ ] **Decidir precios y condiciones** de promocionados y patrocinios.
  - `/anunciate` no pone precios: invita a escribir a `hola.altofalante@gmail.com`.
  - **Devuélveme:** tarifas y duraciones, y las pongo. El pago con Stripe en autoservicio sería otro paso, y tiene comisiones.
- [ ] **Aviso legal de la publicidad:** lo pagado sale como «Promocionado» (tarjeta ampliada y aviso en la ficha con quién lo paga); los «★ Destacados» los elegís vosotros y no se venden. Si vendes publicidad, conviene que el aviso legal explique esa diferencia. Va con la decisión de privacidad de más abajo.

## Aparcado (tiene coste): cuando quieras activarlo

### API de Claude (extracción automática)

- **Qué hace:** lee el cartel o el PDF y rellena los datos solo. Tú solo revisas y publicas.
- **Coste:** pago por uso, unos céntimos por cartel. Se puede poner un límite de gasto mensual en la consola.
- **Cómo activarlo:**
  - Crea la clave en https://console.anthropic.com/settings/keys y ponla como `ANTHROPIC_API_KEY` en Vercel y en `.env.local`.
  - Si quieres que también funcione la importación diaria del boletín del SERGAS, añádela además como secreto en GitHub.
  - No hay que tocar nada más: el código lo detecta.

### WhatsApp Business (Cloud API)

- **Qué hace:** los organizadores reenvían el cartel a un número de altofalante. Les contesta "¡Recibido!" y les avisa al publicar.
- **Coste:**
  - una línea de teléfono que **no** tenga WhatsApp instalado;
  - recibir mensajes y contestar en menos de 24 h: gratis;
  - avisar pasadas 24 h: necesita una plantilla, que cuesta céntimos por mensaje. Sin plantilla, el panel te da el número y el texto para avisar tú a mano, gratis.
- **Pasos** (unas 2 horas, la mayoría esperando verificaciones):
  1. Comprar la línea (prepago o eSIM).
  2. Crear el portfolio de empresa en https://business.facebook.com.
  3. Crear una app en https://developers.facebook.com/apps (caso de uso: *Conectar con clientes a través de WhatsApp*) y registrar el número en *WhatsApp → Configuración de la API*. Apunta el **Phone number ID**.
  4. Crear un usuario del sistema con un token permanente con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`. Apunta la **clave secreta de la app**.
  5. Poner en Vercel `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (inventada) y `NEXT_PUBLIC_WHATSAPP_NUMERO`.
  6. Configurar el webhook `https://altofalante.es/api/whatsapp` con ese token de verificación y suscribirse a **messages**.
  7. Pasar la app a modo *Live*: pide la política de privacidad.
- **Devuélveme:** cuando quieras activarlo, te acompaño paso a paso.

### Pasar de Turso a Supabase (gratis, pero no hace falta)

Está preparado para que sea un trámite de unos 20 minutos, sin tocar código:

1. Crea el proyecto en Supabase y ejecuta `supabase/esquema.sql` en su *SQL Editor*.
2. Pon `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en `.env.local`, **junto a** las de Turso.
3. Ejecuta `npm run migrar-a-supabase`. Copia todo, carteles incluidos.
4. Pon las variables de Supabase en Vercel y quita las de Turso.

## Referencia: todas las variables

| Variable | Para qué | ¿Hace falta ahora? |
|---|---|---|
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Base de datos | **Sí** |
| `ADMIN_CLAVE` | Contraseña del panel `/admin` | **Sí** |
| `NEXT_PUBLIC_SITE_URL` | Dirección de la web (cuando tengas dominio) | No |
| `GOOGLE_SITE_VERIFICATION` | Verificación de Google Search Console | Cuando des de alta la web |
| `INFORMES_SECRETO` | Firma de los enlaces de informes de organizadores | Recomendable |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` / `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Analítica alternativa | No |
| `ANTHROPIC_API_KEY` | Extracción automática con IA (de pago) | No (aparcado) |
| `ENTRADA_SECRETO` | Carteles por email (Apps Script) | Opcional |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Antispam del formulario | Solo si hay spam |
| `WHATSAPP_*`, `NEXT_PUBLIC_WHATSAPP_NUMERO` | WhatsApp Business | No (aparcado) |
| `BLOB_READ_WRITE_TOKEN` | Carteles en Vercel Blob | No (van en Turso) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Si algún día pasas a Supabase | No |
| `GITHUB_TOKEN`, `GITHUB_REPO` | Recibir por email sin base de datos (abre PRs; necesita la IA) | No |
