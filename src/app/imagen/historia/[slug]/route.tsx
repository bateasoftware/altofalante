import { ImageResponse } from "next/og";
import { connection } from "next/server";
import sharp from "sharp";
import { CATEGORIAS, nombreCategoria } from "@/lib/categorias";
import { eventoPorSlug } from "@/lib/eventos";
import { capitalizar, dia, fechaLarga, hora, primerInicio, ultimoFin } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { TAMANO_HISTORIA, textoRango } from "@/lib/instagram";
import { COLORES } from "@/lib/marca";
import { FUENTES_OG, Logotipo } from "@/lib/og";
import { comoDatos, descargarCartel } from "@/lib/og-cartel";
import { SITIO } from "@/lib/sitio";

// GET /imagen/historia/<slug>?lang=gl: imagen vertical (1080×1920, JPEG) de un evento para compartir en una historia de
// Instagram desde la ficha («Imagen para historias»). El cartel grande sobre una versión difuminada de sí mismo y, abajo,
// un recuadro pequeño de altofalante con la fecha y el lugar. Sin cartel, el título sobre el color de su categoría.
// El enlace lo pone quien comparte (sticker de enlace): se deja sitio abajo y arriba para la interfaz de Instagram.

const { width: ANCHO, height: ALTO } = TAMANO_HISTORIA;
/** Caja del cartel: arriba queda la barra de Instagram y abajo el recuadro y el sitio del sticker */
const CAJA = { ancho: 960, alto: 1180 };
const GRIS = "#5d5f66";

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

function cuando(e: Parameters<typeof primerInicio>[0], lang: Idioma) {
  const inicio = primerInicio(e);
  const fin = ultimoFin(e);
  if (dia(fin) !== dia(inicio)) return capitalizar(textoRango(dia(inicio), dia(fin), lang));
  return `${capitalizar(fechaLarga(inicio, lang))}${hora(inicio) ? ` · ${hora(inicio)}` : ""}`;
}

export async function GET(req: Request, ctx: RouteContext<"/imagen/historia/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const e = await eventoPorSlug(slug);
  if (!e) return new Response("No encontrado", { status: 404 });
  const l = new URL(req.url).searchParams.get("lang") ?? "";
  const lang: Idioma = esIdioma(l) ? l : "es";

  const original = await descargarCartel(e, req.url);
  let fondo: string | null = null;
  let cartel: { src: string; ancho: number; alto: number } | null = null;
  if (original) {
    fondo = await comoDatos(sharp(original).resize(ANCHO, ALTO, { fit: "cover" }).blur(40).modulate({ brightness: 0.7, saturation: 1.1 }));
    const frente = await sharp(original).resize(CAJA.ancho, CAJA.alto, { fit: "inside" }).toBuffer({ resolveWithObject: true });
    cartel = { src: await comoDatos(sharp(frente.data)), ancho: frente.info.width, alto: frente.info.height };
  }
  const cat = e.categorias[0] ?? "cultura";
  const color = CATEGORIAS[cat]?.color ?? COLORES.tinta;
  const lugar = [e.lugares[0]?.nombre, e.concello].filter(Boolean).join(" · ");

  const png = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "170px 60px 250px", background: cartel ? COLORES.tinta : color, fontFamily: "Space Grotesk", position: "relative" }}>
        {fondo && (
          // eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image
          <img src={fondo} alt="" width={ANCHO} height={ALTO} style={{ position: "absolute", top: 0, left: 0, width: ANCHO, height: ALTO }} />
        )}
        <div style={{ display: "flex", width: "100%", justifyContent: "center" }}>
          {cartel ? (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image
            <img src={cartel.src} alt="" width={cartel.ancho} height={cartel.alto} style={{ width: cartel.ancho, height: cartel.alto, borderRadius: 28, boxShadow: "0 20px 60px rgba(0,0,0,0.45)" }} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 36, color: "#fff", width: "100%" }}>
              <svg width={150} height={150} viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeWidth="14" />
                <circle cx="50" cy="50" r="17" fill="#fff" />
              </svg>
              <span style={{ fontSize: 44, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", opacity: 0.85 }}>{nombreCategoria(cat, lang)}</span>
              <span style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.03em" }}>{recortar(tituloEn(e, lang), 90)}</span>
            </div>
          )}
        </div>
        {/* El recuadro de altofalante */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", marginTop: 40, padding: "28px 36px", borderRadius: 28, background: COLORES.crema, color: COLORES.tinta }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <Logotipo tamano={52} />
            <span style={{ fontSize: 28, fontWeight: 600, color: GRIS }}>{SITIO.url.replace(/^https?:\/\//, "")}</span>
          </div>
          <span style={{ fontSize: 36, fontWeight: 700, color: COLORES.rojo, marginTop: 8 }}>{recortar(cuando(e, lang), 46)}</span>
          {lugar && <span style={{ fontSize: 32, fontWeight: 600, color: GRIS }}>{recortar(lugar, 52)}</span>}
        </div>
      </div>
    ),
    { ...TAMANO_HISTORIA, fonts: FUENTES_OG },
  );
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 88 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": `inline; filename="altofalante-${slug}.jpg"`,
      // La fecha no cambia de un momento a otro: una hora en el navegador y un día en la CDN
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
