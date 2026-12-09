# altofalante: visión, objetivos y decisiones

## Qué es

Una agenda de eventos locales de Galicia que nace de los carteles que la gente ya comparte por WhatsApp y redes sociales: cuentacuentos, encendidos de Navidad, partidos solidarios, mercadillos, cine municipal… Hoy esa información está dispersa y se pierde. altofalante (antes «Axenda») la centraliza, la estructura con IA y la presenta ordenada **por fecha, por ubicación (mapa) y por tipo**.

Visión a largo plazo: convertirse en **el sitio de referencia de lo que pasa en cada comarca de Galicia** y, más adelante, en un medio local que publique noticias y comunicados que no llegan a los medios tradicionales.

## Para quién

- **Público:** familias y vecinos que buscan "qué hacer este finde" y turistas o visitantes de la zona. Es un uso sobre todo móvil: tiene que ir rápido y poder instalarse (PWA).
- **Organizadores:** concellos, asociaciones, ANPAs, clubes, comercios y hostelería. Quieren difusión y hoy solo tienen grupos de WhatsApp y redes.

## Objetivos por fases

1. **Fase 1: agenda de la provincia de Pontevedra.** Nació en Val Miñor, Vigo y Pontevedra (Baiona, Nigrán, Gondomar, Vigo y, desde el 30/11/2026, Pontevedra); desde el 7/12/2026 la zona son los 61 concellos de la provincia, agrupados por comarcas. Decisión: la mayoría de eventos ya eran de Vigo y Pontevedra, y con la provincia entera llegamos a mucha más gente y a más organizadores (ver `docs/plan-etapas.md`).
   - Ser la agenda más completa de la comarca antes de expandirse. Una comarca completa vale más que media Galicia a medias.
   - Entrada de eventos: carteles → extracción con IA → revisión humana rápida → publicación.
   - Crecimiento por SEO: páginas por evento y por concello, datos `schema.org/Event` para aparecer en el buscador de eventos de Google, y contenido en castellano y gallego.
2. **Fase 2: automatizar la entrada y crecer.**
   - Número de WhatsApp Business (Cloud API) al que los organizadores reenvían el cartel, más un formulario web.
   - Panel de revisión (aprobar, editar o descartar) y migración a Supabase (`supabase/esquema.sql`).
   - Newsletter semanal "Plan de finde".
   - Llenar la provincia comarca a comarca (O Morrazo, O Salnés, O Baixo Miño, O Condado, Caldas, O Deza…): la zona ya la cubre entera, falta que lleguen sus eventos.
3. **Fase 3: medio local.**
   - Sección de noticias y comunicados enviados por la gente, claramente etiquetados como contenido aportado y con verificación editorial.

## Monetización (a medio plazo)

Sin vender activamente. Todo en autoservicio:
- Publicidad (display) cuando haya tráfico.
- **Destacados de pago:** el organizador paga unos euros con Stripe para salir arriba o en la newsletter.
- Patrocinio local de la newsletter o de la página de un concello.
- **Widget insertable** "Agenda de la zona" para webs de hoteles, campings, casas rurales y concellos (pequeña cuota mensual, y además da enlaces).
- Afiliación: venta de entradas y alojamiento cerca de eventos grandes.

## Principios de producto

- **Móvil primero y rápido:** páginas estáticas y coste de infraestructura cercano a cero (Vercel y Supabase en plan gratuito al principio).
- **La IA prepara y una persona decide:** nada se publica sin revisión. Los campos deducidos van en `inferido` y la seguridad de la extracción en `confianza`.
- **Mantenimiento mínimo:** el tiempo disponible es limitado (proyecto paralelo). Hay que priorizar lo que automatiza o lo que trae tráfico.
- **Local de verdad:** la tabla de parroquias y lugares (`data/lugares.json`) es un activo; cuanto más completa, mejor mapa y mejor SEO.
- **Bilingüe:** la interfaz en castellano, respetando el gallego de los carteles (`titulo_gl`). Más adelante, páginas en gallego para SEO.

## Decisiones tomadas

- Eventos comerciales (promociones de tiendas o bares): **sí se publican, pero etiquetados** (`comercial: true`). Son los futuros clientes de destacados.
- Solo se publican **carteles**, nunca fotos de personas, y menos de menores.
- Los datos de contacto que vengan en el cartel (inscripciones) se muestran en la ficha.
- Año ausente en el cartel: se deduce de la fecha de recepción del mensaje (nombre del archivo de WhatsApp).
- Eventos recurrentes ("XVI edición", "un año más") se marcan con `recurrente` para tener la página del año siguiente posicionada antes.
- **Galicia: activos en Pontevedra, reactivos en el resto** (decisión de Juan, 9/12/2026). altofalante se presenta para toda Galicia, pero el trabajo no se reparte igual:
  - **Provincia de Pontevedra (la zona):** la llenamos nosotros, con importadores, fuentes y revisión diaria. Aquí se promete «todos os plans».
  - **Resto de Galicia:** los grandes eventos que importamos (A Coruña de momento; luego Santiago, Ourense, Lugo) y **todo lo que nos envíen sus organizadores**, revisado como cualquier envío. Siguen siendo «extras» en la web (sin indexar sus páginas de concello, fuera del widget y del mediakit).
  - **Mensaje:** prometer solo lo que se cumple, y abrir la puerta al resto. Nada de «a axenda de toda Galicia» a secas: «Todos os plans da provincia de Pontevedra e os grandes de Galicia», con una llamada a enviar eventos desde cualquier concello («Queres plans do teu concello? Mándanos os eventos») y a preguntar de dónde los quiere la gente («De que concello queres plans?»). Así tener eventos de fuera es coherente: son lo grande y lo que nos mandan.
  - **Cuándo una zona pasa a activa:** cuando de una ciudad o comarca lleguen envíos y visitas con regularidad (cifra por decidir al ver las estadísticas). Entonces se le buscan fuentes e importadores y deja de ser «extra».
- Competencia: análisis de Radar Cultural (agregador automático de toda España) en `docs/competencia.md`. Nos diferencian la provincia entera, los carteles que nos mandan y la revisión humana.

## Aspectos legales que hay que tener presentes

- RGPD y LSSI: aviso legal, política de privacidad y banner de cookies **antes** de meter publicidad o analítica con cookies.
- Grandes recintos de fuera de la provincia (9/12/2026; ver «Galicia: activos en Pontevedra, reactivos en el resto»): los conciertos y espectáculos grandes de A Coruña (y luego Santiago, Ourense, Lugo) se importan como «extra», solo de los recintos marcados en cada fuente, porque visten la agenda y la gente de la provincia también va. Entran como pendientes y Juan decide. Ver «Grandes recintos de Galicia» en `docs/fuentes.md`.
- Derechos sobre los carteles: si lo envía el organizador hay consentimiento. De las programaciones oficiales que importamos (auditorios, concellos, datos abiertos) se baja siempre el cartel que publican (decisión de Juan, 9/12/2026). Del resto (prensa, agregadores, redes): pedir permiso o publicar solo los datos con un resumen propio.
- Descripciones: el resumen es siempre propio. De la agenda de A Coruña se trae además la descripción completa de la ficha oficial, en el campo `descripcion` (decisión de Juan, 9/12/2026).
- Noticias (fase 3): responsabilidad editorial sobre lo publicado; verificar antes de publicar.

## Cómo medir el éxito

- Eventos publicados por semana y porcentaje que llegan por envío directo (no recogidos a mano).
- Visitas orgánicas mensuales, sobre todo a páginas de concello y "este finde".
- Suscriptores de la newsletter.
- Primeros ingresos por destacados o patrocinio.

## Próximos pasos técnicos (por prioridad)

1. Corregir las coordenadas de `data/lugares.json` y ampliar con los lugares habituales de la comarca.
2. Dominio propio, `NEXT_PUBLIC_SITE_URL` y alta en Google Search Console.
3. Webhook de WhatsApp Business → extracción → `data/pendientes/` (o Supabase).
4. Panel de revisión protegido.
5. Newsletter semanal generada a partir de los eventos del finde. Incluir una línea «Siguen abiertas» con las exposiciones largas en curso (`repartirLargas` en `src/lib/larga-duracion.ts`).
6. Páginas SEO adicionales: "este fin de semana en X", "planes con niños en X", "fiestas de [mes] en X".
