import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { autorizado } from "@/lib/admin/sesion";
import { cuentaApalpador, PARADAS, PROVINCIAS } from "@/lib/apalpador";
import { todosLosEventos } from "@/lib/eventos";
import { dia as diaDe, fechaHoraGalicia, ultimoFin } from "@/lib/fechas";
import { TAMANO_HISTORIA } from "@/lib/instagram";
import { FUENTES_OG } from "@/lib/og";

// GET /admin/instagram/apalpador?dia=2026-12-08: historia de Instagram (1080×1920, JPEG) de «Onde está o Apalpador?»
// para ese día: el mapa con la ruta de la noche del 24, la cuenta atrás (o «esta noite», o que ya pasó) y cuántos planes
// de Navidad hay en la web. En gallego, como la página. Arriba y abajo queda sitio para la barra y el sticker de enlace.
// Fredoka y Nunito estáticas (Satori no lee woff2 ni fuentes variables): copias de @fontsource en marca/fuentes.

const [FREDOKA, NUNITO, NUNITO_NEGRA] = await Promise.all(
  ["fredoka-700.woff", "nunito-600.woff", "nunito-800.woff"].map((f) => readFile(join(process.cwd(), "marca/fuentes", f))),
);
const FUENTES = [
  ...FUENTES_OG,
  { name: "Fredoka", data: FREDOKA, weight: 700 as const, style: "normal" as const },
  { name: "Nunito", data: NUNITO, weight: 600 as const, style: "normal" as const },
  { name: "Nunito", data: NUNITO_NEGRA, weight: 800 as const, style: "normal" as const },
];

const { width: ANCHO, height: ALTO } = TAMANO_HISTORIA;
const C = { fondo: "#0e2233", tinta: "#f3efe6", suave: "#b9c7d2", brasa: "#ffb26b", luz: "#ffe7a3" };
const NOMBRES: Record<string, string> = {
  sil: "Canón do Sil",
  ourense: "Ourense",
  cies: "Cíes",
  baiona: "Baiona",
  ponte: "Pontevedra",
  santiago: "Santiago",
  fisterra: "Fisterra",
  coruna: "A Coruña",
  catedrais: "As Catedrais",
  lugo: "Lugo",
};
/** Recorte del mapa (sistema 600×560 de PROVINCIAS) y su tamaño en la imagen */
const VISTA = { x: 40, y: 10, w: 520, h: 540 };
const MAPA = { ancho: 770, top: 735 };

/** Estrellas siempre en el mismo sitio, fuera de donde va el texto */
function estrellas() {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const libre = (x: number, y: number) => !((y > 200 && y < 720 && x < 960) || (y > 1500 && y < 1720) || (y > 1780 && y < 1860 && x > 300 && x < 780));
  return Array.from({ length: 170 }, () => [r() * ANCHO, r() * ALTO, 0.8 + r() * 2.4, 0.25 + r() * 0.55] as const).filter(([x, y]) => libre(x, y));
}

export async function GET(req: Request) {
  if (!(await autorizado())) return new Response("No autorizado", { status: 401 });
  const p = new URL(req.url).searchParams.get("dia") ?? "";
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(p) ? p : fechaHoraGalicia().slice(0, 10);
  const cuenta = cuentaApalpador(dia) ?? { tipo: "faltan" as const, noites: 0, ano: Number(dia.slice(0, 4)) };

  // Planes de Navidad que aún no han terminado ese día
  const planes = (await todosLosEventos()).filter((e) => e.categorias.includes("navidad") && diaDe(ultimoFin(e)) >= dia).length;
  const enWeb = planes > 0 ? `e ${planes} ${planes === 1 ? "plan" : "plans"} de Nadal na web` : "e os plans de Nadal de cada parada";

  const [grande, linea, sub] =
    cuenta.tipo === "hoxe"
      ? ["Hoxe", "á medianoite sae do Courel!", "Segue a viaxe en directo"]
      : cuenta.tipo === "pasou"
        ? ["Xa", "repartiu as castañas", planes > 0 ? `e quedan ${planes} ${planes === 1 ? "plan" : "plans"} de Nadal na web` : "Mira por onde pasou na web"]
        : [String(cuenta.noites), cuenta.noites === 1 ? "noite para que saia" : "noites para que saia", enWeb];

  const escala = MAPA.ancho / VISTA.w;
  const PTS = [...PARADAS, PARADAS[0]];
  const [cx, cy] = [PARADAS[0].x, PARADAS[0].y];
  const prov = PROVINCIAS.map((d, i) => <path key={i} d={d} />);

  const png = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          color: C.tinta,
          fontFamily: "Nunito",
          backgroundImage: `radial-gradient(circle at 50% 0%, #1d4466 0%, ${C.fondo} 62%)`,
          backgroundColor: C.fondo,
        }}
      >
        <svg width={ANCHO} height={ALTO} viewBox={`0 0 ${ANCHO} ${ALTO}`} style={{ position: "absolute", top: 0, left: 0 }}>
          <defs>
            <linearGradient id="fugaz" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
          </defs>
          {estrellas().map(([x, y, r, o], i) => (
            <circle key={i} cx={x.toFixed(0)} cy={y.toFixed(0)} r={r.toFixed(1)} fill="#fff" opacity={o.toFixed(2)} />
          ))}
          <path d="M750 270 L1010 150" stroke="url(#fugaz)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="1010" cy="150" r="4" fill="#fff" />
        </svg>

        {/* Cabecera */}
        <div style={{ position: "absolute", top: 220, left: 70, right: 70, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>
            <span style={{ fontWeight: 800, fontSize: 30, letterSpacing: "0.08em", color: C.brasa, border: "2px solid rgba(255,178,107,0.4)", borderRadius: 99, padding: "8px 22px" }}>
              {`NADAL ${cuenta.ano} · NOITE DO 24`}
            </span>
          </div>
          <span style={{ fontFamily: "Fredoka", fontWeight: 700, fontSize: 124, lineHeight: 0.98, marginTop: 26, width: 760 }}>Onde está o Apalpador?</span>
          <span style={{ fontWeight: 600, fontSize: 40, lineHeight: 1.35, color: "#d5dee6", marginTop: 24, width: 900 }}>
            A noite do 24 baixa do Courel coa bolsa de castañas e percorre Galicia mentres todos dormen.
          </span>
        </div>

        {/* Mapa con la ruta */}
        <svg
          width={MAPA.ancho}
          height={Math.round(VISTA.h * escala)}
          viewBox={`${VISTA.x} ${VISTA.y} ${VISTA.w} ${VISTA.h}`}
          style={{ position: "absolute", top: MAPA.top, left: (ANCHO - MAPA.ancho) / 2 + 15 }}
        >
          <defs>
            <linearGradient id="terra" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#55876a" />
              <stop offset="1" stopColor="#3a6249" />
            </linearGradient>
            <radialGradient id="brillo">
              <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
            </radialGradient>
            <filter id="borroso">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          <g fill="none" stroke="#9cc7a3" strokeOpacity="0.35" strokeWidth="6" filter="url(#borroso)">
            {prov}
          </g>
          <g fill="url(#terra)" stroke="#2b4f3b" strokeWidth="1.2" strokeLinejoin="round">
            {prov}
          </g>
          <path d={"M" + PTS.map((q) => `${q.x} ${q.y}`).join("L")} fill="none" stroke={C.luz} strokeOpacity="0.7" strokeWidth="2.4" strokeDasharray="3 7" strokeLinecap="round" />
          {PARADAS.map((q) => (
            <g key={q.id} transform={`translate(${q.x} ${q.y})`}>
              <circle r="9" fill="url(#brillo)" />
              <circle r="3.2" fill="#fff" />
            </g>
          ))}
          <g transform={`translate(${cx + 8} ${cy - 22}) scale(1.7)`}>
            <circle r="34" fill="url(#brillo)" />
            <ellipse cx="0" cy="22" rx="16" ry="4" fill="#000" opacity="0.3" />
            <path d="M9 2c10-2 16 4 15 12-1 6-7 8-13 7z" fill="#8a6a46" stroke="#5a4127" strokeWidth="1.5" />
            <circle cx="16" cy="6" r="4" fill={C.luz} />
            <circle cx="16" cy="6" r="7" fill="url(#brillo)" />
            <path d="M-11 20 -9 0Q0-5 9 0L11 20Z" fill="#4a5a6a" />
            <path d="M-9 0Q0-5 9 0L8 6Q0 3-8 6Z" fill="#3a4856" />
            <circle cx="0" cy="-8" r="8" fill="#f1c9a5" />
            <path d="M-8-6Q-9 6 0 8 9 6 8-6Q4 0 0-1-4 0-8-6Z" fill="#e9e4dc" />
            <circle cx="-3" cy="-9" r="1.2" fill="#2a2a2a" />
            <circle cx="3" cy="-9" r="1.2" fill="#2a2a2a" />
            <ellipse cx="0" cy="-15" rx="10" ry="4" fill="#232b33" />
            <circle cx="0" cy="-19" r="1.6" fill="#232b33" />
            <circle cx="0" cy="-5" r="1.6" fill="#d98b6a" />
          </g>
        </svg>
        {/* Nombres de las paradas, como texto encima (en el SVG Satori no pinta <text>) */}
        {PARADAS.filter((q) => q.id !== "courel").map((q) => {
          const x = (ANCHO - MAPA.ancho) / 2 + 15 + (q.x - VISTA.x) * escala;
          const y = MAPA.top + (q.y - VISTA.y) * escala;
          const dereita = q.x > 440;
          const abaixo = q.id === "ourense" || q.id === "baiona" || q.id === "sil";
          return (
            <span
              key={q.id}
              style={{
                position: "absolute",
                top: abaixo ? y + 8 : y - 44,
                ...(dereita ? { right: ANCHO - x + 14 } : { left: x + 14 }),
                fontWeight: 800,
                fontSize: 24,
                color: C.tinta,
                textShadow: `0 0 6px ${C.fondo}, 0 0 3px ${C.fondo}`,
              }}
            >
              {NOMBRES[q.id]}
            </span>
          );
        })}

        {/* Cuenta atrás */}
        <div style={{ position: "absolute", top: 1525, left: 70, right: 70, display: "flex", alignItems: "center", gap: 34 }}>
          <span style={{ fontFamily: "Fredoka", fontWeight: 700, fontSize: cuenta.tipo === "faltan" ? 190 : 150, lineHeight: 0.9, color: C.brasa, textShadow: "0 0 50px rgba(232,103,60,0.55)" }}>
            {grande}
          </span>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontFamily: "Fredoka", fontWeight: 700, fontSize: 54, lineHeight: 1.1 }}>{linea}</span>
            <span style={{ fontWeight: 600, fontSize: 34, lineHeight: 1.3, color: C.suave, marginTop: 10 }}>{sub}</span>
          </div>
        </div>

        <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, display: "flex", justifyContent: "center", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 32 }}>
          altofalante.es/apalpador
        </div>
      </div>
    ),
    { ...TAMANO_HISTORIA, fonts: FUENTES },
  );
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 90 }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": `inline; filename="altofalante-apalpador-${dia}.jpg"`,
      "Cache-Control": "private, no-store",
    },
  });
}
