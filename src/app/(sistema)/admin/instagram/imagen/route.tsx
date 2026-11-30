import { ImageResponse } from "next/og";
import sharp from "sharp";
import { autorizado } from "@/lib/admin/sesion";
import { CATEGORIAS, nombreCategoria } from "@/lib/categorias";
import { todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaHoraGalicia, hora, primerInicio } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { CUENTA_INSTAGRAM, MAX_PLANES, diaCorto, rangoPublicacion, TAMANO_INSTAGRAM, textoRango, textosInstagram, TIPOS_PUBLICACION, usarCartel, type TipoPublicacion } from "@/lib/instagram";
import { COLORES } from "@/lib/marca";
import { FUENTES_OG, Logotipo } from "@/lib/og";
import { realce } from "@/lib/realce";
import { cierraEntre } from "@/lib/inscripcion";
import { SITIO } from "@/lib/sitio";
import type { Evento } from "@/lib/tipos";

// GET /admin/instagram/imagen?tipo=finde&lang=es&hoy=2026-12-03&slugs=a,b,c&i=0
// Una diapositiva del carrusel (1080×1350): i=0 portada, 1…n un plan cada una, n+1 cierre.

const GRIS = "#5d5f66";
const ARENA = "#e9e3d6";

/** Tamaño de la caja del cartel en la diapositiva (1080 de ancho menos los márgenes) */
const CAJA = { ancho: 936, alto: 720 };

/**
 * El cartel listo para la caja, como data: URL en JPEG. El generador no lee WebP y no siempre puede pedir la imagen él
 * mismo, así que se descarga aquí y se monta con sharp:
 *  - si tiene casi la forma de la caja, la llena;
 *  - si no (capturas apaisadas de una web, carteles muy alargados), va entero y centrado sobre una versión ampliada y
 *    difuminada de sí mismo, en vez de quedar como una franja con huecos vacíos.
 * Si falla, null y va la ilustración.
 */
async function cartelDatos(e: Evento, base: string): Promise<string | null> {
  if (!usarCartel(e)) return null;
  try {
    const r = await fetch(new URL(e.cartel!, base), { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const original = await sharp(Buffer.from(await r.arrayBuffer())).rotate().toBuffer();
    const { width = 1, height = 1 } = await sharp(original).metadata();
    const proporcion = width / height / (CAJA.ancho / CAJA.alto);
    let imagen: Buffer;
    if (proporcion > 0.9 && proporcion < 1.12) {
      imagen = await sharp(original).resize(CAJA.ancho, CAJA.alto, { fit: "cover" }).jpeg({ quality: 85 }).toBuffer();
    } else {
      const fondo = await sharp(original).resize(CAJA.ancho, CAJA.alto, { fit: "cover" }).blur(30).modulate({ brightness: 0.8, saturation: 1.1 }).toBuffer();
      const margen = 28;
      const frente = await sharp(original)
        .resize(CAJA.ancho - margen * 2, CAJA.alto - margen * 2, { fit: "inside" })
        .toBuffer();
      imagen = await sharp(fondo).composite([{ input: frente, gravity: "center" }]).jpeg({ quality: 85 }).toBuffer();
    }
    return `data:image/jpeg;base64,${imagen.toString("base64")}`;
  } catch (err) {
    console.error(`[instagram] no se pudo usar el cartel de ${e.slug} (${e.cartel}):`, (err as Error).message);
    return null;
  }
}

function Pie({ n, total }: { n?: number; total?: number }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, fontWeight: 600, color: GRIS }}>
      <span>@{CUENTA_INSTAGRAM}</span>
      <span>{n && total ? `${n}/${total}` : SITIO.url.replace(/^https?:\/\//, "")}</span>
    </div>
  );
}

function Lienzo({ children, fondo = COLORES.crema }: { children: React.ReactNode; fondo?: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 72, background: fondo, color: COLORES.tinta, fontFamily: "Space Grotesk" }}>
      {children}
    </div>
  );
}

const ultimoFinIso = (e: Evento) => { const s = e.sesiones[e.sesiones.length - 1]; return (s?.fin ?? s?.inicio ?? "").slice(0, 10); };

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const q = new URL(req.url).searchParams;
  const tipo = (TIPOS_PUBLICACION as string[]).includes(q.get("tipo") ?? "") ? (q.get("tipo") as TipoPublicacion) : "finde";
  const lang: Idioma = esIdioma(q.get("lang") ?? "") ? (q.get("lang") as Idioma) : "es";
  const hoy = /^\d{4}-\d{2}-\d{2}$/.test(q.get("hoy") ?? "") ? q.get("hoy")! : fechaHoraGalicia().slice(0, 10);
  const slugs = (q.get("slugs") ?? "").split(",").filter(Boolean).slice(0, MAX_PLANES);
  const i = Math.max(0, Number(q.get("i")) || 0);
  const todos = await todosLosEventos();
  const planes = slugs.map((s) => todos.find((e) => e.slug === s)).filter((e): e is Evento => !!e);
  const total = planes.length + 2;
  const t = textosInstagram(lang);
  const [desde, hasta] = rangoPublicacion(tipo, hoy);
  const opciones = { ...TAMANO_INSTAGRAM, fonts: FUENTES_OG, headers: { "Cache-Control": "private, no-store" } };

  // Portada
  if (i === 0)
    return new ImageResponse(
      (
        <Lienzo>
          <Logotipo tamano={96} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", marginBottom: "auto", gap: 18 }}>
            <div style={{ fontSize: 132, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.03em" }}>{t.titulo[tipo]}</div>
            <div style={{ fontSize: 60, fontWeight: 600, color: GRIS }}>{t.zona}</div>
            <div style={{ display: "flex", marginTop: 30 }}>
              <span style={{ background: COLORES.rojo, color: "#fff", fontSize: 50, fontWeight: 700, padding: "14px 30px", borderRadius: 999 }}>
                {textoRango(desde, hasta, lang)}
              </span>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40, fontWeight: 700, marginBottom: 24 }}>
            <span>{t.planes(planes.length)}</span>
            <span style={{ color: COLORES.rojo }}>{t.desliza}</span>
          </div>
          <Pie />
        </Lienzo>
      ),
      opciones,
    );

  // Cierre
  const e = planes[i - 1];
  if (!e)
    return new ImageResponse(
      (
        <Lienzo fondo={COLORES.tinta}>
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", marginBottom: "auto", gap: 28, color: "#fff" }}>
            <div style={{ fontSize: 64, fontWeight: 600, color: "#c9cbd1" }}>{t.cierre}</div>
            <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>{SITIO.url.replace(/^https?:\/\//, "")}</div>
            <div style={{ fontSize: 44, fontWeight: 600, color: "#c9cbd1", lineHeight: 1.25 }}>{t.cierre2}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, fontWeight: 600, color: "#c9cbd1" }}>
            <span>@{CUENTA_INSTAGRAM}</span>
            <span style={{ color: COLORES.rojo }}>{SITIO.eslogan}</span>
          </div>
        </Lienzo>
      ),
      opciones,
    );

  // Un plan
  const cartel = await cartelDatos(e, req.url);
  const cat = e.categorias[0] ?? "cultura";
  const color = CATEGORIAS[cat]?.color ?? COLORES.tinta;
  const r = realce(e, hoy);
  const inicio = primerInicio(e);
  const dia = inicio.slice(0, 10) >= desde ? inicio.slice(0, 10) : desde < hoy ? hoy : desde;
  const cuando = `${capitalizar(diaCorto(dia, lang))}${hora(inicio) && dia === inicio.slice(0, 10) ? ` · ${hora(inicio)}` : ""}`;
  const lugar = [e.lugares[0]?.nombre, e.concello].filter(Boolean).join(" · ");
  // Si entra porque acaba la inscripción, eso es lo primero que hay que ver
  const cierre = tipo === "inscripciones" ? (e.inscripcion?.hasta ?? null) : cierraEntre(e, hoy, desde, hasta);
  const cuandoVer = cierre ? `${t.inscripcion(diaCorto(cierre, lang))}` : cuando;
  const fechasEvento = cierre ? capitalizar(textoRango(inicio.slice(0, 10), ultimoFinIso(e), lang)) : null;
  return new ImageResponse(
    (
      <Lienzo>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 40, fontWeight: 700, color: COLORES.rojo, textTransform: "uppercase", letterSpacing: "0.02em" }}>{cuandoVer}</span>
          {r && (
            <span
              style={{
                fontSize: 24,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                padding: "8px 18px",
                borderRadius: 999,
                ...(r === "promocionado" ? { border: `2px solid ${GRIS}`, color: GRIS } : { background: COLORES.rojo, color: "#fff" }),
              }}
            >
              {r === "promocionado" ? t.promocionado : e.destacado_etiqueta?.trim() || "Destacado"}
            </span>
          )}
        </div>
        <div
          style={{ display: "flex", width: CAJA.ancho, height: CAJA.alto, flexShrink: 0, marginTop: 32, marginBottom: 32, borderRadius: 32, overflow: "hidden", background: cartel ? ARENA : color, alignItems: "center", justifyContent: "center" }}
        >
          {cartel ? (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image
            <img src={cartel} alt="" width={CAJA.ancho} height={CAJA.alto} style={{ width: CAJA.ancho, height: CAJA.alto }} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, color: "#fff" }}>
              <svg width={180} height={180} viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeWidth="14" />
                <circle cx="50" cy="50" r="17" fill="#fff" />
              </svg>
              <span style={{ fontSize: 56, fontWeight: 700 }}>{nombreCategoria(cat, lang)}</span>
            </div>
          )}
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em" }}>{recortar(tituloEn(e, lang), 80)}</div>
        <div style={{ fontSize: 36, fontWeight: 600, color: GRIS, marginTop: 16, marginBottom: 28 }}>
          {recortar(fechasEvento ? `${fechasEvento} · ${lugar}` : lugar, 70)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <Pie n={i + 1} total={total} />
        </div>
      </Lienzo>
    ),
    opciones,
  );
}
