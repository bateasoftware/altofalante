// Piezas de diseño de las imágenes de Instagram (carrusel de planes, historias y «Un plan»), con el mismo estilo que el
// carrusel de presentación: colores planos de la marca, pegatinas inclinadas, títulos con palabras resaltadas y carteles
// con borde blanco y sombra. Todo para ImageResponse (Satori): cada div con varios hijos lleva display flex.
import type { ReactNode } from "react";
import { COLORES } from "./marca";

export const C = { ...COLORES, sol: "#ffc93c", ceo: "#bfe0f2", gris: "#5d5f66", arena: "#ebe5d9" } as const;
const FUENTE = "Space Grotesk";

/** Fondo y color de letra de cada diapositiva de plan, por turnos, para que el carrusel tenga ritmo */
export const TEMAS = [
  { fondo: C.crema, tinta: C.tinta, acento: C.rojo, suave: C.gris },
  { fondo: C.sol, tinta: C.tinta, acento: C.rojo, suave: "#4a3d14" },
  { fondo: C.tinta, tinta: C.blanco, acento: C.sol, suave: "rgba(255,255,255,0.72)" },
  { fondo: C.ceo, tinta: C.tinta, acento: C.rojo, suave: "#2c4a5c" },
  { fondo: C.rojo, tinta: C.blanco, acento: C.sol, suave: "rgba(255,255,255,0.82)" },
] as const;
export type Tema = (typeof TEMAS)[number];

/** El logotipo con colores a elegir (sobre fondo oscuro o rojo va en blanco) */
export function Logo({ tam, color = C.tinta, punto = C.rojo }: { tam: number; color?: string; punto?: string }) {
  const o = tam * 0.54;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", fontFamily: FUENTE, fontWeight: 600, fontSize: tam, letterSpacing: "-0.03em", lineHeight: 1, color }}>
      <span>alt</span>
      <svg width={o} height={o} viewBox="0 0 100 100" style={{ margin: `0 ${tam * 0.02}px ${tam * 0.2}px` }}>
        <circle cx="50" cy="50" r="41" fill="none" stroke={color} strokeWidth="18" />
        <circle cx="50" cy="50" r="17" fill={punto} />
      </svg>
      <span>falante</span>
    </div>
  );
}

/** Título que envuelve bien: cada palabra es un bloque; los trozos `[texto, fondo, color]` van resaltados */
export function Titulo({ trozos, tam, color, ancho, mt = 0 }: { trozos: (string | [string, string?, string?])[]; tam: number; color: string; ancho: number; mt?: number }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: ancho, marginTop: mt, fontFamily: FUENTE, fontWeight: 700, fontSize: tam, lineHeight: 1.1, letterSpacing: "-0.035em", color }}>
      {trozos.flatMap((t, k) =>
        typeof t === "string"
          ? t
              .split(" ")
              .filter(Boolean)
              .map((p, j) => (
                <div key={`${k}-${j}`} style={{ display: "flex", marginRight: tam * 0.24 }}>
                  {p}
                </div>
              ))
          : [
              <div key={k} style={{ display: "flex", background: t[1] ?? C.sol, color: t[2] ?? C.tinta, padding: `0 ${tam * 0.14}px`, borderRadius: tam * 0.16, marginRight: tam * 0.24 }}>
                {t[0]}
              </div>,
            ],
      )}
    </div>
  );
}

/** Pegatina inclinada (posición absoluta) */
export function Pegatina({ children, fondo = C.sol, color = C.tinta, giro = -6, tam = 34, style = {} }: { children: ReactNode; fondo?: string; color?: string; giro?: number; tam?: number; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        background: fondo,
        color,
        fontFamily: FUENTE,
        fontWeight: 700,
        fontSize: tam,
        lineHeight: 1.1,
        padding: `${Math.round(tam * 0.42)}px ${Math.round(tam * 0.75)}px`,
        borderRadius: 999,
        transform: `rotate(${giro}deg)`,
        boxShadow: "0 12px 30px rgba(22,24,29,0.28)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Círculos de la marca, grandes y cortados por el borde, de fondo */
export function Ondas({ x, y, r, color, op = 0.12 }: { x: number; y: number; r: number; color: string; op?: number }) {
  return (
    <svg width={r * 2} height={r * 2} viewBox="0 0 100 100" style={{ position: "absolute", left: x - r, top: y - r, opacity: op }}>
      <circle cx="50" cy="50" r="46" fill="none" stroke={color} strokeWidth="4" />
      <circle cx="50" cy="50" r="34" fill="none" stroke={color} strokeWidth="4" />
      <circle cx="50" cy="50" r="22" fill="none" stroke={color} strokeWidth="4" />
      <circle cx="50" cy="50" r="10" fill={color} />
    </svg>
  );
}

/** Lienzo con posición relativa para colocar pegatinas y carteles encima */
export function Lienzo({ fondo, ancho, alto, padding, children }: { fondo: string; ancho: number; alto: number; padding: string | number; children: ReactNode }) {
  return (
    <div style={{ display: "flex", position: "relative", flexDirection: "column", width: ancho, height: alto, background: fondo, padding, overflow: "hidden", fontFamily: FUENTE }}>
      {children}
    </div>
  );
}

/** Marco blanco con sombra, un poco girado, para un cartel o su sustituto. `ancho`×`alto` es lo de dentro */
function Marco({ ancho, alto, giro, style, children }: { ancho: number; alto: number; giro: number; style: React.CSSProperties; children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        width: ancho + 20,
        height: alto + 20,
        padding: 10,
        background: C.blanco,
        borderRadius: 30,
        transform: `rotate(${giro}deg)`,
        boxShadow: "0 30px 70px rgba(22,24,29,0.38)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Cartel (data: URL) en su marco */
export function Cartel({ src, ancho, alto, giro = 0, style = {} }: { src: string; ancho: number; alto: number; giro?: number; style?: React.CSSProperties }) {
  return (
    <Marco ancho={ancho} alto={alto} giro={giro} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image */}
      <img src={src} alt="" width={ancho} height={alto} style={{ width: ancho, height: alto, borderRadius: 20 }} />
    </Marco>
  );
}

/** Sin cartel: el color de la categoría con el símbolo y su nombre, del mismo tamaño que un cartel */
export function SinCartel({ ancho, alto, color, nombre, giro = 0, style = {} }: { ancho: number; alto: number; color: string; nombre: string; giro?: number; style?: React.CSSProperties }) {
  return (
    <Marco ancho={ancho} alto={alto} giro={giro} style={style}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, width: ancho, height: alto, background: color, color: C.blanco, borderRadius: 20 }}>
        <svg width={Math.round(ancho * 0.22)} height={Math.round(ancho * 0.22)} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="41" fill="none" stroke="#fff" strokeWidth="14" />
          <circle cx="50" cy="50" r="17" fill="#fff" />
        </svg>
        <span style={{ fontSize: Math.round(ancho * 0.08), fontWeight: 700 }}>{nombre}</span>
      </div>
    </Marco>
  );
}
