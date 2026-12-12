import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { exigirAdmin } from "@/lib/admin/sesion";

export const metadata: Metadata = { title: "Manual del panel" };

// Manual del panel: qué es cada sección, cada filtro, cada marca y cada cifra.
// Si cambias el panel, actualiza esto (AGENTS.md lo recuerda).

export default function Manual() {
  return (
    <Suspense fallback={null}>
      <Contenido />
    </Suspense>
  );
}

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-24">
      <h2 className="font-display text-2xl">{titulo}</h2>
      <div className="mt-2 space-y-2 text-[15px] leading-relaxed">{children}</div>
    </section>
  );
}

function Lista({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-[var(--linea)] rounded-2xl border border-[var(--linea)] bg-white">
      {items.map(([t, d]) => (
        <div key={t} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4">
          <dt className="font-medium">{t}</dt>
          <dd className="text-[var(--gris)]">{d}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Contenido() {
  await exigirAdmin();
  return (
    <>
      <h1 className="font-display text-3xl">Manual del panel</h1>
      <p className="mt-1 text-sm text-[var(--gris)]">Qué es cada cosa. Nada se publica solo: todo entra como pendiente y lo publicas tú.</p>
      <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {[
          ["secciones", "Secciones"],
          ["pendientes", "Pendientes"],
          ["ficha", "Revisar un evento"],
          ["realce", "Destacar y promocionar"],
          ["estadisticas", "Estadísticas"],
          ["instagram", "Instagram"],
          ["redes", "Redes automáticas"],
          ["contactos", "Contactos"],
          ["web", "La web"],
        ].map(([id, t]) => (
          <a key={id} href={`#${id}`} className="text-[var(--mar)] underline">
            {t}
          </a>
        ))}
      </nav>

      <Seccion id="secciones" titulo="Secciones del panel">
        <Lista
          items={[
            ["📥 Pendientes", "Lo que ha llegado y espera revisión: WhatsApp, formulario, correo, fuentes automáticas y lo que procesa Claude."],
            ["✅ Publicados", "Lo que se ve ahora en la web. Entra en uno para corregirlo, destacarlo, promocionarlo o retirarlo. Atajo: en la ficha de cualquier evento de la web, en el navegador donde abres el panel, sale «✏️ Editar» abajo a la derecha y te lleva a su editor (si la sesión caducó, primero a entrar). Al salir del panel deja de salir."],
            ["📊 Estadísticas", "Cuánto se ve y se usa cada evento, concello y categoría. Sin cookies ni datos personales."],
            ["📸 Instagram", "El carrusel y el texto del «Plan de finde» o de la semana, listos para subir a @hola.altofalante."],
            ["🤖 Redes", "La publicación automática en Instagram, Facebook, YouTube y TikTok: cuentas conectadas, qué se publica cada día, pausa y lo ya publicado. Ver «Redes automáticas» más abajo."],
            ["📍 Lugares", "Los sitios habituales con su mapa, agrupados por concello. Busca por nombre, concello o parroquia; filtra por concello (con cuántos tiene cada uno), «Aproximados» (los que hay que situar mejor) o «Sin eventos publicados» (candidatos a borrar o unificar). Si corriges uno, se corrige en todos los eventos que lo usan, también los que lo traen sin el nombre del concello («Coliseum» para «Coliseum A Coruña»). También avisa de nombres repetidos. Lo que llega de los importadores toma solo el lugar habitual que le corresponde: mismo nombre, mismo nombre sin el del concello («Coliseum» = «Coliseum A Coruña») o nombre parecido a menos de 150 m. Por eso conviene dar de alta los recintos de las fuentes importadas."],
            ["🤝 Contactos", "Salas, teatros, concellos, asociaciones y comercios: cómo contactarles, si su programación se puede leer, qué hablamos con cada uno y en qué punto está el negocio. Ver «Contactos» más abajo."],
            ["🗂️ Cobertura", "Qué canal funciona: cuántos eventos llegan por canal, fuente, concello y semana (también los descartados)."],
          ]}
        />
      </Seccion>

      <Seccion id="pendientes" titulo="Pendientes">
        <p>Cada tarjeta es un evento por revisar. Púlsala para abrirlo; marca varias con la casilla para publicarlas o descartarlas de una vez.</p>
        <Lista
          items={[
            ["Revisar uno a uno", "Abre el primero y pasa al siguiente al publicar o descartar. En el ordenador la lista ya sale al lado."],
            ["Publicar y siguiente", "Publica y abre el siguiente pendiente del mismo filtro (emisor, «sin imagen», «sin hora»…). Solo se para en el mensaje si hay que avisar a mano a quien lo envió por email (o falló el WhatsApp): su contacto se borra al publicar y es la última vez que se ve."],
            ["Publicar y ver mensaje", "Publica y enseña el mensaje para el organizador (enlace y texto para copiar). Desde ahí, «Siguiente pendiente →» sigue con el mismo filtro."],
            ["Todos / Manual / WhatsApp…", "Filtra por canal o por quién lo envió."],
            ["⚠ Posibles duplicados", "Mismo día, concello y título parecido que otro pendiente o publicado. Míralos antes de publicar."],
            [
              "extra",
              "Evento de un concello fuera de la zona (la zona son los concellos de data/lugares.json). Se publica si lo decides tú: de Navidad para el Apalpador o algo relevante que nos mandan. Sale en la agenda general con su concello a la vista y cuenta en la parada del Apalpador más cercana; su página de concello no va a Google ni al widget. Pon sus coordenadas: no tenemos el centro de ese concello. Los importadores solo traen extras de las fuentes marcadas así (la agenda de A Coruña: Coliseum, Colón, Rosalía y Ópera).",
            ],
            ["✍️ Por completar", "Llegó sin datos (sin la IA): hay que rellenarlo a partir del cartel."],
            ["⌛ Ya pasaron", "Su fecha ya pasó. Puedes descartarlos todos con un botón; además se descartan solos cada día."],
            ["🔗 Sin enlace de origen", "No sabemos de qué página sale. Usa 🔍 para buscarlo."],
            ["🖼 Sin imagen", "Saldrá con la ilustración de su categoría. Puedes pegar o subir el cartel en la ficha."],
            ["🕒 Sin hora", "Solo tiene día. Si la hora existe, búscala y ponla."],
            ["Confianza baja (60 %)", "La IA o el importador no están seguros de algo. Revísalo con calma."],
            ["Deducido: …", "Datos que no venían en el cartel y se han supuesto (el año, el concello por el escudo…). Compruébalos."],
            ["🔍 y 🔗", "🔍 busca el evento en Google (título, fecha y lugar). 🔗 abre la página original de la fuente."],
            ["Publicar fiables", "Publica de una vez los de emisores con historial limpio (reglas de confianza). Nunca toca duplicados ni errores."],
          ]}
        />
      </Seccion>

      <Seccion id="ficha" titulo="Revisar un evento">
        <Lista
          items={[
            ["Atajos", "Ctrl/⌘ + Intro publica, Ctrl/⌘ + S guarda, Alt + ↑/↓ cambia de pendiente."],
            ["Comprobar", "Enlaces a la página original, a Google y a la web del concello, para confirmar fecha, hora y lugar."],
            ["Sesiones", "Cada día u hora del evento. Sin hora = todo el día. Varias sesiones si se repite."],
            ["Lugares", "Escribe parte del nombre (y, si quieres, del concello: «audi nigr») y elige en la lista: cada lugar sale con su concello y parroquia, primero los del concello del evento (↑/↓ e Intro también valen). Las coordenadas aceptan lo que copias de Google Maps: «42.11, -8.76» o el plus code, completo («8CJH466Q+JM») o corto con el sitio detrás («8HQR+F4 A Coruña»). Si el corto no lleva sitio, se completa con el concello del evento."],
            ["Cartel", "Elige un archivo, pégalo (Ctrl/⌘+V, o el botón «Pegar imagen» en el móvil) o arrástralo."],
            ["Duración", "Automática, o fíjala como larga (exposición, feria): las largas salen solo el día que abren y en su última semana, y en «Exposiciones»."],
            ["Se repite cada año", "Para tener posicionada la página antes de la próxima edición."],
            ["Promoción de un negocio", "Evento comercial (tiendas, bares): se publica con la etiqueta de comercio."],
          ]}
        />
      </Seccion>

      <Seccion id="realce" titulo="Destacar y promocionar">
        <Lista
          items={[
            ["★ Destacado", "Recomendación vuestra, gratis. Sale con «★ Destacado» en rojo y el primero de su día. En la ficha, un texto (el de por defecto o el que escribas). Úsalo con mesura."],
            ["Promocionado", "Publicidad pagada. Tarjeta el doble de grande (cartel y descripción), la primera de su día y con la etiqueta «Promocionado». En la ficha se dice quién lo paga."],
            ["Desde / Hasta", "La campaña, con los dos días incluidos. Sin «Desde» empieza ya; sin «Hasta» no hay realce."],
            ["Orden", "Nunca cambia el orden por fechas: solo suben al principio de su propio día."],
            ["Etiqueta en la tarjeta", "Opcional, hasta 30 letras, en lugar de «★ Destacado»: «Acaba la inscripción», «Últimas plazas»…"],
            [
              "Inscripción que acaba antes",
              "Si el evento tiene «Inscripción hasta» y es antes de que empiece (un campamento en Navidad que se apunta en noviembre), sale solo también ese día en la agenda, el calendario y las páginas de fin de semana y con niños, con «Último día para inscribirse». En sus fechas lleva «Inscripción hasta el …» mientras no pase. Basta con rellenar ese campo; si además quieres que salga primero y con otra etiqueta, destácalo hasta ese día.",
            ],
          ]}
        />
      </Seccion>

      <Seccion id="estadisticas" titulo="Estadísticas">
        <p>
          Se cuentan en la propia web, sin cookies ni datos personales. No cuentan los robots, los buscadores ni tus visitas con el panel abierto. Desde el 7/12/2026 se cuentan
          también las páginas vistas de cada sección (portada, concellos, finde…); Vercel Analytics sigue aparte. Hasta el 1/12/2026 se contaban tus propias
          visitas: lo anterior a esa fecha sale inflado (sobre todo los clics).
        </p>
        <Lista
          items={[
            ["Visitas a la ficha", "Veces que alguien abrió la página de un evento. Es la cifra principal: gente interesada en un plan concreto."],
            ["Apariciones en listados", "Veces que la tarjeta de un evento se vio en pantalla (al menos la mitad, durante un segundo) en la agenda, el calendario o las páginas de concello."],
            ["Clics desde listados", "Veces que pulsaron una tarjeta. El porcentaje (clics ÷ apariciones) dice lo atractiva que resulta; sale a partir de 50 apariciones."],
            ["Acciones", "La suma de «cómo llegar», «calendario», «inscripción», «compartir» y «guardar»: lo que hace alguien que piensa ir."],
            ["Pidieron cómo llegar", "Abrieron la ruta en Google Maps desde la ficha."],
            ["Añadieron al calendario", "Descargaron el evento para su calendario."],
            ["Fueron a inscribirse", "Pulsaron el enlace de inscripción."],
            ["Compartieron", "Usaron el botón Compartir de la ficha (WhatsApp, copiar enlace…)."],
            ["Lo guardaron", "Tocaron el ♡ de la tarjeta o «Guardar» en la ficha. Lo guardado se queda solo en ese navegador («Mis planes», /guardados), sin cuentas: aquí solo se cuenta cuántas veces."],
            ["Imagen para historias", "Bajaron o compartieron la imagen vertical de la ficha («📲 Imagen para historias») para subirla a sus historias de Instagram."],
            ["Qué se mira en la web", "Páginas vistas por sección (portada, «evento» para todas las fichas, «concello/vigo», «finde», «apalpador»…; nunca la dirección exacta), por idioma (castellano o gallego) y qué se usa: los filtros de la agenda con el valor elegido (concello, categoría, fechas, vista de mapa o calendario) y los botones del Apalpador (estrellas, viaje en 1 minuto, historia, ir a los planes de un concello o a enviar uno)."],
            ["Tus propias visitas", "Al abrir el panel, ese dispositivo deja de contar (en Vercel Analytics y en las cifras propias). En Estadísticas, «Tus propias visitas» lo muestra y lo cambia. En otros dispositivos, abre una vez altofalante.es/?no-contar=1 (con =0 vuelve a contar). Solo vale hacia delante: lo ya contado en Vercel no se puede quitar. Las visitas con el panel abierto ya no se contaban."],
            ["Evolución", "Gráfica interactiva: elige la cifra (páginas vistas, visitas a fichas, apariciones, clics, acciones o llegadas desde fuera), por días o por semanas. Al pasar el ratón o tocar una barra sale su valor y el del periodo anterior (la raya oscura de cada barra). Arriba, el total del periodo con la subida o bajada frente al periodo anterior del mismo largo. La última barra, más clara, es hoy o esta semana, aún sin terminar."],
            ["Informe semanal", "«📅 Informe semanal» (/admin/estadisticas/semana): la última semana entera, de lunes a domingo (con ← y → cambias de semana). KPIs con la subida o bajada frente a la semana anterior y una minigráfica de las últimas 8: eventos en la agenda, páginas vistas, visitas a fichas, apariciones, acciones, llegadas desde fuera, % de clics y acciones por cada 100 visitas. Debajo, la tabla de las 8 semanas, lo más visto, de dónde llegan, «Lo más destacado» (frases automáticas con lo que más cambió) y «Para enseñar»: un resumen solo con cifras que se pueden compartir, para copiar o imprimir como PDF (sin la barra del panel). El «CSV semana a semana» da una fila por semana de los últimos 6 meses, para Excel, Sheets o Claude."],
            ["Promocionados y destacados", "Las mismas cifras separadas: para enseñar a un anunciante cuánto más se ve lo promocionado."],
            ["Informes para organizadores", "Un enlace privado por organizador (sin contraseña, pero no se puede adivinar). De momento el organizador solo ve el total de visitas del mes a sus eventos y «Informe completo próximamente»: el resto será de pago. Tú, con la sesión del panel abierta, ves debajo el informe completo y puedes descargar el CSV. No lo pongas en correos de captación ni lo uses de ejemplo público."],
            ["De dónde llegan", "Cuántas personas entraron desde fuera: Instagram (historias, enlace de la bio u otros enlaces), Facebook, buscadores, correos de campaña (utm_source=email) u otras webs. Y a qué fichas llegaron directamente. En el informe completo de cada organizador sale como «Llegaron desde Instagram o Facebook»."],
            ["Campañas, mapa y calendario, páginas de organizador", "Tres listas pequeñas: llegadas por campaña (enlaces con utm_source, utm_medium y utm_campaign, por página de llegada), desde dónde abre la gente las fichas (lista, mapa, calendario o «Cerca de ti») y visitas a cada página de organizador con los clics a su web o redes. Todo queda guardado día a día (CSV «Todo, día a día»)."],
            ["Descargar los datos", "Dos CSV del periodo elegido, más el semanal del informe semanal (se abren con Excel o Google Sheets): «Por evento», una fila por evento con todas sus cifras, y «Todo, día a día», cada contador de cada día (en la columna «Qué», las llegadas desde fuera salen como «Llegadas desde fuera», no como visitas a la ficha). Puedes pasárselos a Claude para que los analice."],
          ]}
        />
      </Seccion>

      <Seccion id="instagram" titulo="Instagram">
        <p>
          Semana tipo. Publicación = carrusel en el perfil (varias imágenes, se queda para siempre). Historia = una imagen que dura 24 horas; se pueden subir
          varias seguidas. Todo se prepara la víspera con «Para el: Mañana» y se deja programado (ver «Programar»).
        </p>
        <Lista
          items={[
            ["Domingo por la tarde", "Programa la publicación del lunes («Próximos 7 días», para el lunes, a las 9:00) y las historias del lunes."],
            ["Lunes", "Programa las historias del martes."],
            [
              "Martes",
              "Programa la publicación del miércoles (a las 13:00) con un tema, alternando cada semana: «Con niños», «Gratis», «Navidad» (en diciembre) o un concello. Menciona (@) a ese concello o a los organizadores. Y las historias del miércoles.",
            ],
            ["Miércoles", "Programa la publicación del jueves (a las 19:00): «Plan de finde», la que más se comparte. Y las historias del jueves."],
            ["Jueves, viernes y sábado", "Programa las historias del día siguiente. Las de sábado y domingo son las que más se ven."],
            ["Una vez al mes", "Una historia pidiendo eventos: «¿Organizas algo? Mándanos el cartel por WhatsApp»."],
          ]}
        />
        <Lista
          items={[
            ["Para el día", "«Hoy», «Mañana» o uno de los próximos días: todo (planes, imágenes y texto) se calcula como si fuera ese día."],
            ["Días", "En «Plan de finde» y «Próximos 7 días» puedes elegir qué días entran: «Sábado y domingo» (sin el viernes), «Viernes a lunes», «Sábado a lunes» o «Jueves a domingo» para los puentes, o cualquier desde–hasta de hasta 7 días. Si el finde toca un lunes o un jueves, el título pasa a «Plan de puente» («Plan de ponte»); en la semana, a «Estos días». Imágenes, texto y vídeo salen con esos días. «Los de siempre» vuelve al finde de viernes a domingo o a los 7 días."],
            ["Inscripciones que cierran", "Las que acaban en los 7 días siguientes. Úsala el lunes en vez de «Próximos 7 días» si hay varias: muy útil para familias."],
            ["Temas", "«Con niños», «Gratis» (solo si el precio lo dice), «Navidad» o un concello (con el número de planes de cada uno). Cambian el título de la portada, el texto y las etiquetas."],
            ["Diseño", "Como el carrusel de presentación: la portada con el color de su tema (rojo; amarillo con niños; azul gratis; oscuro en Navidad), el título enorme y un abanico con cuatro carteles; cada plan con un color distinto por turnos, el cartel grande con marco, la fecha como pegatina y el concello destacado. Si entran planes de fuera de la provincia, la portada dice «en Pontevedra y los grandes de Galicia» (si todo es de la provincia, «en la provincia de Pontevedra»)."],
            ["🎬 Vídeos (TikTok, Reels, Shorts)", "Debajo de cada publicación (y en «Un plan») sale el vídeo vertical animado con esos planes: portada con el título y un abanico de carteles, un plan por escena (el cartel entra con un rebote, la fecha como pegatina, el título y el concello) y el cierre con altofalante.es; como mucho 8 planes, para que no pase de medio minuto. «Grabar vídeo» lo prepara en unos segundos (fotograma a fotograma, en MP4) y luego «Descargar» o, en el móvil, «Guardar o compartir». En un navegador antiguo que no sepa hacerlo así, se graba en tiempo real: entonces deja la pestaña delante hasta que acabe. No lleva música: ponle un sonido de los que están de moda al subirlo (TikTok e Instagram lo premian). El mismo vídeo vale para TikTok, Reels y Shorts de YouTube. Al final de la página, la «Cortinilla de altofalante» (4 s) para empezar o acabar cualquier vídeo."],
            ["Enlaces de los perfiles", "Instagram: altofalante.es/?de=ig-bio. TikTok: altofalante.es/?de=tt-bio. Así Estadísticas separa de dónde llega cada visita; además cuenta solas las que vienen de tiktok.com y youtube.com."],
            ["⭐ Un plan", "Post (4:5) e historia de un solo evento, para etiquetar a la sala, el grupo o el concello: en las publicaciones con muchos planes nadie acepta la colaboración, porque no quieren planes de otros en su perfil. Eliges el plan (próximos 30 días), escribes sus cuentas de Instagram (o vienen de la ficha del organizador) y salen en el texto («Con @…»). El fondo toma el color del cartel. Lo que mejor funciona: la historia con el sticker «Mención» (les llega el aviso y la comparten con un toque); en el post, invítales como colaboradores 2–4 días antes y etiquétales también en la imagen. Lo promocionado lleva su etiqueta."],
            [
              "Historias del día",
              "Portada y una historia por plan (hasta 8). Cada historia es una imagen: súbelas todas a la vez (Instagram las pone seguidas). En cada una, sticker «Enlace»: la lista de abajo va numerada como las historias y cada fila tiene «Copiar enlace» (la dirección de su ficha) y «Copiar texto» (el título corto, para «Personalizar texto del sticker»); se quedan marcados con ✓ para saber por cuál vas. La portada lleva a la web con el texto «Todos los planes». Colócalo en el hueco bajo «Toca el enlace».",
            ],
            [
              "Historia del Apalpador",
              "Solo en Navidad (del 1 de diciembre al 6 de enero), arriba en Instagram: una historia suelta de «Onde está o Apalpador?» para el día elegido en «Para el», con el mapa de la ruta, las noches que faltan para el 24 (el 24, «Hoxe»; después, que ya repartió las castañas) y cuántos planes de Navidad hay en la web. En gallego, como la página. «Descargar» y, para el sticker, «Copiar texto» y «Copiar enlace» (a /apalpador con la marca de las historias).",
            ],
            [
              "Programar",
              "Hace falta cuenta profesional (Creador o Empresa, gratis, en Configuración → Tipo de cuenta). Publicaciones: en la app, al final de la pantalla de publicar, «Programar» (o desde Meta Business Suite). Historias: la app no deja programarlas; se hace en Meta Business Suite (app o business.facebook.com) → Crear historia → Programar. Una historia programada a las 0:00 dura hasta las 23:59. Si al programar no aparece el sticker de enlace, súbelas esa mañana desde la app.",
            ],
            ["Enlace de la bio", "Siempre el mismo: altofalante.es/?de=ig-bio (la portada; la marca solo sirve para contar las visitas que llegan desde ahí)."],
            ["Medir", "Los enlaces llevan una marca (?de=ig-historia, ?de=ig-bio) y Estadísticas cuenta las llegadas desde Instagram. Mira cada semana qué tipo trae más visitas y haz más de ese."],
            ["Qué entra", "Hasta 18 planes (Instagram admite 20 imágenes: portada, planes y cierre). Si hay más, primero los promocionados y los destacados. Mucha gente no pasa de las primeras diapositivas: si sale muy largo, quita los menos interesantes. «Quitar» saca uno y entra el siguiente."],
            ["Cartel o ilustración", "Sale el mismo cartel que en la web (los importadores nunca traen imágenes: si hay cartel, lo mandó el organizador o lo pusiste tú). Sin cartel, la ilustración de su categoría."],
            ["Publicar", "En el iPhone, «Guardar en Fotos o compartir» copia el texto y abre el menú: elige «Guardar N imágenes» (van a Fotos, en orden) o Instagram directamente. En el ordenador, «Descargar». Al cambiar a gallego cambian las imágenes y el texto."],
          ]}
        />
      </Seccion>

      <Seccion id="redes" titulo="Redes automáticas">
        <p>
          Cada día a las 10:00 (11:00 en verano) un proceso de GitHub publica solo lo que toca, con las mismas imágenes, textos y vídeos que prepara «📸 Instagram». Se
          enciende, se pausa y se elige qué y dónde en «🤖 Redes». Todo con las herramientas oficiales y gratuitas de cada red.
        </p>
        <Lista
          items={[
            ["Qué sale cada día", "Todos los días, las historias del día en Instagram. Lunes: carrusel «Próximos 7 días» (Instagram y Facebook) y su vídeo. Jueves: carrusel «Plan de finde». Viernes: vídeo del finde. Los vídeos van como Reel a Instagram, vídeo a Facebook, Short a YouTube y borrador a TikTok. Si no hay planes, no se publica."],
            ["TikTok", "El vídeo llega a tus borradores de la app (te sale una notificación): ponle un sonido de los que están de moda, el texto y publícalo. TikTok no deja publicar directamente sin pasar su auditoría, y con sonido funciona mucho mejor."],
            ["Historias", "Salen sin el sticker de enlace: la API de Instagram no deja ponerlo. Si quieres enlace en alguna, súbela tú desde «📸 Instagram» (Historias del día) y apaga «Historias del día» en «🤖 Redes»."],
            ["Pausa", "«Pausa hasta el» para vacaciones o si vas a publicar tú a mano esos días. El interruptor general lo apaga todo."],
            ["Publicar ya", "En GitHub: Actions → «Publicar en redes» → «Run workflow» y elige la tarea (se publica aunque no sea su día). Lo que ya salió bien hoy no se repite."],
            ["Si algo falla", "Sale con ✗ en «Lo publicado» con el motivo y GitHub te manda un correo. Lo que falló se reintenta en la siguiente pasada del día si la lanzas a mano. Si caduca una conexión, vuelve a conectarla en «🤖 Redes»."],
            ["Conectar cuentas", "Instagram y Facebook: con un token del Explorador de la Graph API (los pasos están en la propia página). YouTube y TikTok: botón «Conectar» y aceptar. Las claves de las apps van en Vercel y en GitHub, nunca en el repositorio."],
          ]}
        />
      </Seccion>

      <Seccion id="contactos" titulo="Contactos">
        <Lista
          items={[
            ["Para qué", "Es la libreta de relaciones: a quién escribimos, quién contestó, quién manda eventos y quién podría pagar (promocionado, widget, informe). Privado: solo se ve con sesión, se guarda en la base de datos y nunca va a la web ni a GitHub."],
            ["Lista", "Arriba, el embudo: cuántos hay sin contactar, con correo preparado, contactados, que respondieron, que colaboran y descartados (clic en uno para filtrar). Debajo, avisos: «próximo paso para hoy o atrasado» y «sin respuesta hace 10 días o más» (toca insistir por otro canal: Instagram o teléfono). Filtros por tipo, concello, negocio, prioridad, etiqueta y seguimiento («Programación importable»: los que tienen API o calendario). Los filtros se recuerdan al volver de una ficha. Los iconos abren correo, teléfono, Instagram, web y programación."],
            ["Ficha", "Datos de contacto, su programación («¿Podemos leerla?» y la fuente de data/fuentes.json si ya se importa), su lugar habitual y su página de organizador (con enlace a su informe de visitas), estado, prioridad, negocio (posible cliente, propuesta hecha, cliente, no interesa), importe al mes, qué les ofrecemos, próximo paso con fecha, etiquetas de campaña y notas. Instagram admite el usuario o el enlace."],
            ["Historial", "«Anotar» guarda qué pasó (fecha, canal y texto) y puede cambiar el estado y el próximo paso. La primera nota pasa a «Contactado» a quien estaba sin contactar o con el correo preparado. Las notas se quitan con ✕."],
            ["CSV", "«⬇️ CSV» descarga todos los contactos para Excel o Sheets, con el historial en una columna."],
            ["Cargar listados", "Los listados de trabajo en CSV (los de privado/) se cargan con npm run importar-contactos -- fichero.csv --etiqueta campaña. Si el contacto ya existe (mismo nombre y concello) solo se rellena lo que falta y el estado nunca retrocede, así que se puede repetir sin miedo. Con --enviados correos.txt se apunta el envío a esos correos."],
          ]}
        />
      </Seccion>

      <Seccion id="web" titulo="La web">
        <Lista
          items={[
            ["Idiomas", "Castellano en las direcciones de siempre y gallego en /gl. Los textos de cada evento van como en el cartel; si hay título en gallego, se usa en /gl."],
            ["Descripción completa", "Campo opcional del editor, bajo el resumen: el texto de la ficha oficial tal cual, un párrafo por línea. En la ficha sale bajo «Sobre el evento», después de los botones. Lo trae la agenda de A Coruña; vacío, no sale nada."],
            [
              "Inscripciones",
              "Con «Inscripción: desde / hasta» en la ficha, el evento sale en /inscripciones (abiertas ahora, la que cierra antes primero; las que abren pronto; y las que piden apuntarse sin fecha de cierre) y en el bloque plegable «Inscripciones abiertas» de la agenda. La extracción de carteles rellena el plazo si viene.",
            ],
            [
              "Cerca de ti",
              "/cerca (y /gl/cerca): quien entra pulsa «Usar mi ubicación» o elige un concello (cualquiera de los 61 de la provincia), y la distancia (2, 5, 10 o 25 km) y cuándo (hoy, hoy y mañana o 7 días). Salen los planes que aún no han terminado, por hora; lo que ya está pasando, primero y con «Ahora». Una sesión sin hora de fin se da por acabada a las 2 horas. Las exposiciones abiertas van al final. La ubicación no sale del navegador. Si el navegador la niega, la página explica dónde activarla según el móvil (en el iPhone, Chrome necesita además el permiso de Ajustes › Chrome › Localización). En Estadísticas, los clics desde aquí salen como «Cerca de ti».",
            ],
            ["Huecos de publicidad", "En la agenda, entre días, uno cada 6 tarjetas (como mucho 3), y otro en la ficha de cada evento. De momento anuncian altofalante (enviar cartel, widget, anúnciate, Instagram) para ver cómo quedaría la publicidad real. Se quitan poniendo NEXT_PUBLIC_AUTOPROMO=0 en Vercel y volviendo a desplegar."],
            ["Modo oscuro", "Sigue al del móvil o el ordenador. Se puede fijar en Claro u Oscuro: en el móvil, dentro del menú ☰ («Apariencia»); en pantallas anchas, con el botón de la luna o el sol de la cabecera. Se recuerda en ese navegador."],
            ["Menú en el móvil", "En el móvil, Cerca de ti, Exposiciones, Concellos e Inscripciones van en el botón ☰ de la cabecera; «+ Enviar» está siempre a la vista."],
            ["Categorías apagadas", "En la agenda, una categoría sale apagada si no hay eventos suyos con los filtros elegidos (fechas y concello)."],
            ["Actualizar", "En el móvil y en la app instalada, desliza hacia abajo desde arriba del todo. En el ordenador, recarga la página."],
            [
              "Páginas para buscadores",
              <>
                «Este fin de semana» y «Planes con niños», de toda la zona y de cada concello (por ejemplo <Link href="/finde" className="underline">/finde</Link>).
              </>,
            ],
          ]}
        />
      </Seccion>
    </>
  );
}
