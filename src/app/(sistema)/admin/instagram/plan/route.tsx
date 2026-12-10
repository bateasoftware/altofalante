import { ImageResponse } from "next/og";
import { autorizado } from "@/lib/admin/sesion";
import { CATEGORIAS, nombreCategoria } from "@/lib/categorias";
import { todosLosEventos } from "@/lib/eventos";
import { fechaHoraGalicia } from "@/lib/fechas";
import { tituloEn } from "@/lib/i18n/contenido";
import { esIdioma, type Idioma } from "@/lib/i18n/idiomas";
import { CUENTA_INSTAGRAM, cuandoUnPlan, TAMANO_HISTORIA, TAMANO_INSTAGRAM, textosInstagram, titularUnPlan } from "@/lib/instagram";
import { cartelParaCaja, fondoOscuro } from "@/lib/instagram-cartel";
import { C, Cartel, Lienzo, Logo, Ondas, Pegatina, SinCartel, Titulo } from "@/lib/instagram-diseno";
import { FUENTES_OG } from "@/lib/og";
import { realce } from "@/lib/realce";

// GET /admin/instagram/plan?slug=…&dia=2026-12-12&lang=gl&formato=post|historia&hoy=…
// «Un plan»: un solo evento, para publicarlo etiquetando a quien lo organiza o actúa (1080×1350 o historia 1080×1920).
// El fondo sale del color dominante del cartel, oscurecido para que el texto blanco se lea.

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const q = new URL(req.url).searchParams;
  const lang: Idioma = esIdioma(q.get("lang") ?? "") ? (q.get("lang") as Idioma) : "es";
  const historia = q.get("formato") === "historia";
  const hoy = /^\d{4}-\d{2}-\d{2}$/.test(q.get("hoy") ?? "") ? q.get("hoy")! : fechaHoraGalicia().slice(0, 10);
  const e = (await todosLosEventos()).find((x) => x.slug === q.get("slug"));
  if (!e) return new Response("No existe ese evento", { status: 404 });
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(q.get("dia") ?? "") ? q.get("dia")! : (e.sesiones.find((s) => s.inicio.slice(0, 10) >= hoy)?.inicio ?? e.sesiones[0].inicio).slice(0, 10);
  const { width: W, height: H } = historia ? TAMANO_HISTORIA : TAMANO_INSTAGRAM;
  const caja = historia ? { ancho: 920, alto: 1040, anchoMin: 680 } : { ancho: 920, alto: 760, anchoMin: 540 };
  const cartel = await cartelParaCaja(e, req.url, caja);
  const cat = e.categorias[0] ?? "cultura";
  const fondo = cartel ? fondoOscuro(cartel.dominante) : C.tinta;
  const ancho = cartel?.ancho ?? 860;
  const r = realce(e, hoy);
  const t = textosInstagram(lang);
  const titulo = recortar(tituloEn(e, lang), 64);
  const nombreLugar = e.lugares[0]?.nombre && e.lugares[0].nombre !== e.concello ? recortar(e.lugares[0].nombre, Math.max(16, 50 - e.concello.length)) : "";
  const lugar = [nombreLugar, e.concello].filter(Boolean).join(" · ");
  const arriba = historia ? 290 : 150;
  const debajo = arriba + caja.alto + 20;

  return new ImageResponse(
    (
      <Lienzo fondo={fondo} ancho={W} alto={H} padding={historia ? "190px 72px 250px" : "56px 72px"}>
        <Ondas x={W - 60} y={historia ? 300 : 120} r={300} color={C.sol} op={0.16} />
        <Ondas x={40} y={H - (historia ? 400 : 150)} r={240} color={C.blanco} op={0.1} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
          <Logo tam={42} color={C.blanco} punto={C.rojo} />
          <span style={{ fontSize: 26, fontWeight: 700, color: C.blanco, opacity: 0.75 }}>@{CUENTA_INSTAGRAM}</span>
        </div>
        {cartel ? (
          <Cartel src={cartel.src} ancho={ancho} alto={caja.alto} giro={-2} style={{ position: "absolute", left: (W - ancho - 20) / 2, top: arriba }} />
        ) : (
          <SinCartel
            ancho={ancho}
            alto={caja.alto}
            giro={-2}
            color={CATEGORIAS[cat]?.color ?? C.rojo}
            nombre={nombreCategoria(cat, lang)}
            style={{ position: "absolute", left: (W - ancho - 20) / 2, top: arriba }}
          />
        )}
        <Pegatina fondo={C.rojo} color={C.blanco} giro={-6} tam={38} style={{ left: 46, top: arriba - 34 }}>
          {titularUnPlan(lang)}
        </Pegatina>
        {r === "promocionado" && (
          <Pegatina fondo={C.blanco} color={C.gris} giro={5} tam={26} style={{ right: 46, top: arriba - 20 }}>
            {t.promocionado}
          </Pegatina>
        )}
        <Pegatina giro={3} tam={42} style={{ right: 60, top: debajo - 60 }}>
          {cuandoUnPlan(e, dia, lang)}
        </Pegatina>
        <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, right: 72, top: debajo + 50 }}>
          <Titulo trozos={[titulo]} tam={titulo.length > 36 ? 52 : 64} color={C.blanco} ancho={W - 144} />
          <div style={{ display: "flex", marginTop: 14, fontSize: 32, fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>{lugar}</div>
        </div>
      </Lienzo>
    ),
    { width: W, height: H, fonts: FUENTES_OG, headers: { "Cache-Control": "private, no-store" } },
  );
}
