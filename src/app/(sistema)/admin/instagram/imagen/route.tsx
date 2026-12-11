import { ImageResponse } from "next/og";
import { autorizado } from "@/lib/admin/sesion";
import { CATEGORIAS, nombreCategoria } from "@/lib/categorias";
import { todosLosEventos } from "@/lib/eventos";
import { capitalizar, fechaHoraGalicia, hora, primerInicio } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import {
  CUENTA_INSTAGRAM,
  MAX_PLANES,
  diaCorto,
  esHistoria,
  leerFiltro,
  leerRango,
  rangoPublicacion,
  tituloBase,
  TAMANO_HISTORIA,
  TAMANO_INSTAGRAM,
  textoRango,
  textosInstagram,
  TIPOS_PUBLICACION,
  zonaPublicacion,
  type Filtro,
  type TipoPublicacion,
} from "@/lib/instagram";
import { cartelParaCaja } from "@/lib/instagram-cartel";
import { C, Cartel, Lienzo, Logo, Ondas, Pegatina, SinCartel, TEMAS, Titulo } from "@/lib/instagram-diseno";
import { slugConcello } from "@/lib/slug";
import { FUENTES_OG } from "@/lib/og";
import { realce } from "@/lib/realce";
import { cierraEntre } from "@/lib/inscripcion";
import { SITIO } from "@/lib/sitio";
import type { Evento } from "@/lib/tipos";

// GET /admin/instagram/imagen?tipo=finde&lang=es&hoy=2026-12-03&slugs=a,b,c&filtro=ninos&i=0
// Una diapositiva del carrusel (1080×1350): i=0 portada, 1…n un plan cada una, n+1 cierre.
// Con tipo=hoy son historias (1080×1920): portada y un plan por historia, sin cierre (el enlace va en el sticker).
// Diseño como el carrusel de presentación: colores de la marca por turnos, pegatinas y carteles con marco (instagram-diseno.tsx).

const ultimoFinIso = (e: Evento) => {
  const s = e.sesiones[e.sesiones.length - 1];
  return (s?.fin ?? s?.inicio ?? "").slice(0, 10);
};
const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const DOMINIO = SITIO.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Colores de la portada según el tema: cada tema con su color, para distinguir las publicaciones en el perfil */
function temaPortada(filtro: Filtro) {
  if (filtro === "ninos") return { fondo: C.sol, tinta: C.tinta, resalte: [C.rojo, C.blanco] as const, ondas: C.rojo };
  if (filtro === "gratis") return { fondo: C.ceo, tinta: C.tinta, resalte: [C.rojo, C.blanco] as const, ondas: C.rojo };
  if (filtro === "navidad") return { fondo: C.tinta, tinta: C.blanco, resalte: [C.rojo, C.blanco] as const, ondas: C.sol };
  return { fondo: C.rojo, tinta: C.blanco, resalte: [C.sol, C.tinta] as const, ondas: C.blanco };
}

export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const q = new URL(req.url).searchParams;
  const tipo = (TIPOS_PUBLICACION as string[]).includes(q.get("tipo") ?? "") ? (q.get("tipo") as TipoPublicacion) : "finde";
  const lang: Idioma = esIdioma(q.get("lang") ?? "") ? (q.get("lang") as Idioma) : "es";
  const hoy = /^\d{4}-\d{2}-\d{2}$/.test(q.get("hoy") ?? "") ? q.get("hoy")! : fechaHoraGalicia().slice(0, 10);
  const slugs = (q.get("slugs") ?? "").split(",").filter(Boolean).slice(0, MAX_PLANES);
  const filtro = leerFiltro(q.get("filtro") ?? "");
  const historia = esHistoria(tipo);
  const i = Math.max(0, Number(q.get("i")) || 0);
  const todos = await todosLosEventos();
  const planes = slugs.map((s) => todos.find((e) => e.slug === s)).filter((e): e is Evento => !!e);
  const total = planes.length + (historia ? 1 : 2);
  const t = textosInstagram(lang);
  const rango = leerRango(q.get("desde"), q.get("hasta"), hoy);
  const [desde, hasta] = rangoPublicacion(tipo, hoy, rango);
  const { width: W, height: H } = historia ? TAMANO_HISTORIA : TAMANO_INSTAGRAM;
  const opciones = { width: W, height: H, fonts: FUENTES_OG, headers: { "Cache-Control": "private, no-store" } };
  const nombreConcello = filtro.startsWith("c:") ? todos.find((e) => slugConcello(e.concello) === filtro.slice(2))?.concello : undefined;
  const zona = zonaPublicacion(lang, filtro, planes.map((e) => ({ e })));
  // Historias: arriba y abajo Instagram pone su barra y la respuesta; se deja margen
  const padding = historia ? "190px 72px 250px" : "56px 72px";
  const ancho = W - 144;

  const Cabecera = ({ n, color, punto }: { n?: number; color: string; punto: string }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
      <Logo tam={42} color={color} punto={punto} />
      <span style={{ fontSize: 26, fontWeight: 700, color, opacity: 0.75 }}>{n ? `${n}/${total}` : `@${CUENTA_INSTAGRAM}`}</span>
    </div>
  );

  // ── Portada: color del tema, título enorme con la palabra clave resaltada y abanico de carteles ──
  if (i === 0) {
    const tp = temaPortada(filtro);
    const base = tituloBase(tipo, lang, rango);
    const trozos: (string | [string, string?, string?])[] = !filtro
      ? [base]
      : filtro.startsWith("c:")
        ? [`${base} en`, [nombreConcello ?? filtro.slice(2), tp.resalte[0], tp.resalte[1]]]
        : [base, [t.tema[filtro as keyof typeof t.tema], tp.resalte[0], tp.resalte[1]]];
    // Abanico: hasta 4 planes, primero los que tienen cartel
    const cw = historia ? 370 : 320;
    const ch = Math.round(cw * 1.25);
    const elegidos = [...planes].sort((a, b) => Number(!a.cartel) - Number(!b.cartel)).slice(0, 4);
    const carteles = await Promise.all(elegidos.map((e) => cartelParaCaja(e, req.url, { ancho: cw, alto: ch, recortar: true })));
    const arriba = historia ? 920 : 720;
    const posiciones = [
      [-13, -30, 70],
      [-4, 210, 15],
      [5, 450, 40],
      [13, 690, 100],
    ].slice(0, elegidos.length);
    // Centrar el abanico si hay menos de 4
    const desplazar = ((4 - elegidos.length) * 240) / 2;
    const largo = trozos.flat().join(" ").length;
    return new ImageResponse(
      (
        <Lienzo fondo={tp.fondo} ancho={W} alto={H} padding={padding}>
          <Ondas x={W - 80} y={historia ? 260 : 120} r={270} color={tp.ondas} op={0.15} />
          <Cabecera color={tp.tinta} punto={tp.fondo === C.rojo ? C.tinta : C.rojo} />
          <Titulo trozos={trozos} tam={largo > 26 ? 96 : largo < 10 ? 170 : 124} color={tp.tinta} ancho={ancho} mt={historia ? 90 : 60} />
          {zona && <div style={{ display: "flex", marginTop: 22, fontSize: 44, fontWeight: 600, color: tp.tinta, opacity: 0.85 }}>{zona}</div>}
          {elegidos.map((e, k) => {
            const [giro, x, y] = posiciones[k];
            const c = carteles[k];
            const estilo = { position: "absolute" as const, left: x + desplazar + (historia ? 0 : 0), top: arriba + y };
            return c ? (
              <Cartel key={e.slug} src={c.src} ancho={cw} alto={ch} giro={giro} style={estilo} />
            ) : (
              <SinCartel key={e.slug} ancho={cw} alto={ch} giro={giro} color={CATEGORIAS[e.categorias[0] ?? "cultura"]?.color ?? C.tinta} nombre={nombreCategoria(e.categorias[0] ?? "cultura", lang)} style={estilo} />
            );
          })}
          <Pegatina fondo={tp.fondo === C.tinta ? C.sol : C.tinta} color={tp.fondo === C.tinta ? C.tinta : C.blanco} giro={-4} tam={44} style={{ left: 72, top: arriba - 120 }}>
            {historia ? capitalizar(diaCorto(hoy, lang)) : textoRango(desde, hasta, lang)}
          </Pegatina>
          <div style={{ display: "flex", position: "absolute", right: 72, top: arriba - 100, fontSize: 34, fontWeight: 700, color: tp.tinta, gap: 14 }}>
            <span>{t.planes(planes.length)}</span>
            <span>→</span>
          </div>
        </Lienzo>
      ),
      opciones,
    );
  }

  // ── Cierre: oscuro, la web en grande y dos pegatinas (guardar y mandar planes) ──
  const e = planes[i - 1];
  if (!e)
    return new ImageResponse(
      (
        <Lienzo fondo={C.tinta} ancho={W} alto={H} padding={padding}>
          <Ondas x={980} y={H - 200} r={320} color={C.rojo} op={0.22} />
          <Cabecera n={total} color={C.blanco} punto={C.rojo} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", marginBottom: "auto" }}>
            <div style={{ display: "flex", fontSize: 52, fontWeight: 600, color: "rgba(255,255,255,0.75)" }}>{t.cierre}</div>
            <Titulo trozos={[[DOMINIO, C.rojo, C.blanco]]} tam={104} color={C.blanco} ancho={ancho} mt={16} />
            <div style={{ display: "flex", marginTop: 34, fontSize: 40, fontWeight: 600, lineHeight: 1.3, color: "rgba(255,255,255,0.8)" }}>{t.cierre2}</div>
          </div>
          <Pegatina giro={-5} tam={40} style={{ left: 72, bottom: historia ? 420 : 210 }}>
            {t.guarda}
          </Pegatina>
          <Pegatina fondo={C.ceo} giro={4} tam={36} style={{ right: 72, bottom: historia ? 300 : 90 }}>
            {t.manda}
          </Pegatina>
        </Lienzo>
      ),
      opciones,
    );

  // ── Un plan por diapositiva: el cartel grande con marco, la fecha como pegatina y el sitio con el concello ──
  const tema = TEMAS[(i - 1) % TEMAS.length];
  const caja = historia ? { ancho: 900, alto: 960, anchoMin: 640 } : { ancho: 900, alto: 720, anchoMin: 520 };
  const cartel = await cartelParaCaja(e, req.url, caja);
  const cat = e.categorias[0] ?? "cultura";
  const r = realce(e, hoy);
  const inicio = primerInicio(e);
  const dia = inicio.slice(0, 10) >= desde ? inicio.slice(0, 10) : desde < hoy ? hoy : desde;
  const cuando = `${capitalizar(diaCorto(dia, lang))}${hora(inicio) && dia === inicio.slice(0, 10) ? ` · ${hora(inicio)}` : ""}`;
  // Si entra porque acaba la inscripción, eso es lo primero que hay que ver
  const cierre = tipo === "inscripciones" ? (e.inscripcion?.hasta ?? null) : cierraEntre(e, hoy, desde, hasta);
  const cuandoVer = cierre ? capitalizar(t.inscripcion(diaCorto(cierre, lang))) : cuando;
  const fechasEvento = cierre ? capitalizar(textoRango(inicio.slice(0, 10), ultimoFinIso(e), lang)) : null;
  const sitio = [fechasEvento, e.lugares[0]?.nombre].filter(Boolean).join(" · ");
  const giro = i % 2 ? -2 : 2;
  const titulo = recortar(tituloEn(e, lang), 70);
  const topCartel = historia ? 320 : 170;
  return new ImageResponse(
    (
      <Lienzo fondo={tema.fondo} ancho={W} alto={H} padding={padding}>
        <Ondas x={i % 2 ? 60 : W - 60} y={H - (historia ? 420 : 200)} r={260} color={tema.acento} op={0.14} />
        <Cabecera n={i + 1} color={tema.tinta} punto={tema.fondo === C.rojo ? C.tinta : C.rojo} />
        {cartel ? (
          <Cartel src={cartel.src} ancho={cartel.ancho} alto={caja.alto} giro={giro} style={{ position: "absolute", left: (W - cartel.ancho - 20) / 2, top: topCartel }} />
        ) : (
          <SinCartel
            ancho={860}
            alto={caja.alto}
            giro={giro}
            color={CATEGORIAS[cat]?.color ?? C.tinta}
            nombre={nombreCategoria(cat, lang)}
            style={{ position: "absolute", left: (W - 880) / 2, top: topCartel }}
          />
        )}
        <Pegatina fondo={tema.acento} color={tema.acento === C.sol ? C.tinta : C.blanco} giro={-5} tam={40} style={{ left: 50, top: topCartel - 40 }}>
          {cuandoVer}
        </Pegatina>
        {r && (
          <Pegatina
            fondo={r === "promocionado" ? C.blanco : C.tinta}
            color={r === "promocionado" ? C.gris : C.sol}
            giro={5}
            tam={26}
            style={{ right: 50, top: topCartel - 30 }}
          >
            {r === "promocionado" ? t.promocionado : `★ ${e.destacado_etiqueta?.trim() || "Destacado"}`}
          </Pegatina>
        )}
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, right: 72, top: topCartel + caja.alto + 70 }}>
          <Titulo trozos={[titulo]} tam={titulo.length > 42 ? 52 : 64} color={tema.tinta} ancho={ancho} />
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 18, fontSize: 32, fontWeight: 600, color: tema.suave }}>
            <span
              style={{
                display: "flex",
                background: tema.tinta,
                color: tema.fondo,
                padding: "6px 18px",
                borderRadius: 999,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {e.concello}
            </span>
            <span style={{ display: "flex" }}>{recortar(sitio, historia ? 44 : 46)}</span>
          </div>
          {historia && <div style={{ display: "flex", marginTop: 40, fontSize: 34, fontWeight: 700, color: tema.acento === C.sol && tema.fondo !== C.tinta ? tema.tinta : tema.acento }}>{t.enlace} ↓</div>}
        </div>
      </Lienzo>
    ),
    opciones,
  );
}
