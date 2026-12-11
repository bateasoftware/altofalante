// Vídeos verticales animados (1080×1920) para TikTok, Reels de Instagram y Shorts de YouTube.
// Se pintan en un <canvas> del navegador y se graban con MediaRecorder (en el panel, Video.tsx): sin servidor ni ffmpeg.
// Aquí, lo que no depende del navegador: el guion (escenas y tiempos) y el dibujo de cada fotograma en un contexto 2D.
// Estilo de la marca: colores planos, pegatinas inclinadas, carteles con marco y las ondas de la «o» que fala.

export const ANCHO_VIDEO = 1080;
export const ALTO_VIDEO = 1920;
export const FPS_VIDEO = 30;
/** Más planes hacen un vídeo largo: en TikTok y Reels funcionan mejor de 15 a 30 segundos */
export const MAX_PLANES_VIDEO = 8;

const C = { rojo: "#e2452b", tinta: "#16181d", crema: "#f4f1ea", blanco: "#ffffff", sol: "#ffc93c", ceo: "#bfe0f2", gris: "#5d5f66" };
/** Colores de cada escena de plan, por turnos (como el carrusel) */
const TEMAS = [
  { fondo: C.crema, tinta: C.tinta, acento: C.rojo, acentoTinta: C.blanco },
  { fondo: C.sol, tinta: C.tinta, acento: C.rojo, acentoTinta: C.blanco },
  { fondo: C.tinta, tinta: C.blanco, acento: C.sol, acentoTinta: C.tinta },
  { fondo: C.ceo, tinta: C.tinta, acento: C.rojo, acentoTinta: C.blanco },
  { fondo: C.rojo, tinta: C.blanco, acento: C.sol, acentoTinta: C.tinta },
];

export type PlanVideo = {
  titulo: string;
  /** «Venres 12 · 21:00» */
  cuando: string;
  lugar: string;
  concello: string;
  /** Dirección del cartel en nuestra web (/admin/instagram/cartel?slug=…) o null */
  cartel: string | null;
  /** Color de la categoría, para cuando no hay cartel */
  color: string;
  /** Texto de la categoría, para cuando no hay cartel */
  categoria: string;
  /** «promocionado» (publicidad: siempre se marca) o la etiqueta del destacado */
  marca?: string;
};

export type GuionVideo = {
  modo: "planes" | "uno" | "marca";
  /** `cuantos`: «6 plans» */
  portada: { titulo: string; resaltado?: string; zona: string; fechas: string; cuantos: string; fondo: "rojo" | "sol" | "ceo" | "tinta" };
  planes: PlanVideo[];
  /** «Non o perdas» (modo uno) */
  titular: string;
  cierre: { antes: string; web: string; lema: string; cuenta: string; guarda: string };
};

type Escena = { tipo: "portada" | "plan" | "cierre" | "marca"; inicio: number; dur: number; i: number };

/** Duración de cada escena en segundos */
export const DURACION = { portada: 2.6, plan: 2.5, uno: 5.5, cierre: 3, marca: 4 };
/** Lo que tarda la transición (círculo que se abre desde el centro, como la «o») */
const TRANSICION = 0.45;

/** Las escenas del vídeo, una tras otra */
export function escenas(g: GuionVideo): Escena[] {
  const lista: Omit<Escena, "inicio">[] =
    g.modo === "marca"
      ? [{ tipo: "marca", dur: DURACION.marca, i: 0 }]
      : g.modo === "uno"
        ? [
            { tipo: "plan", dur: DURACION.uno, i: 0 },
            { tipo: "cierre", dur: DURACION.cierre, i: 0 },
          ]
        : [
            { tipo: "portada", dur: DURACION.portada, i: 0 },
            ...g.planes.slice(0, MAX_PLANES_VIDEO).map((_, i) => ({ tipo: "plan" as const, dur: DURACION.plan, i })),
            { tipo: "cierre", dur: DURACION.cierre, i: 0 },
          ];
  let t = 0;
  return lista.map((e) => {
    const x = { ...e, inicio: t };
    t += e.dur;
    return x;
  });
}

export const duracionTotal = (g: GuionVideo) => escenas(g).reduce((n, e) => n + e.dur, 0);

// --- Curvas de animación ---
const limitar = (x: number) => Math.max(0, Math.min(1, x));
/** Progreso de 0 a 1 entre `desde` y `desde + dur` */
const prog = (t: number, desde: number, dur: number) => limitar((t - desde) / dur);
const salida = (x: number) => 1 - (1 - x) ** 3;
/** Con un pequeño rebote al final, para que las pegatinas «caigan» */
const rebote = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return x <= 0 ? 0 : x >= 1 ? 1 : 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};
const suave = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

// --- Dibujo ---
type Ctx = CanvasRenderingContext2D;
export type Imagenes = Map<string, HTMLImageElement | ImageBitmap>;

const fuente = (familia: string, tam: number, peso = 700) => `${peso} ${tam}px "${familia}", system-ui, sans-serif`;

/** Líneas de un texto que caben en `ancho` (como mucho `max`, la última con «…») */
export function partir(medir: (t: string) => number, texto: string, ancho: number, max = 3): string[] {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const lineas: string[] = [];
  let actual = "";
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (medir(prueba) <= ancho || !actual) actual = prueba;
    else {
      lineas.push(actual);
      actual = p;
    }
  }
  if (actual) lineas.push(actual);
  if (lineas.length <= max) return lineas;
  const corte = lineas.slice(0, max);
  let ultima = corte[max - 1];
  while (ultima.length > 1 && medir(`${ultima}…`) > ancho) ultima = ultima.slice(0, -1);
  corte[max - 1] = `${ultima.trimEnd()}…`;
  return corte;
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Ondas de la «o» que fala: tres anillos que salen del centro y se desvanecen */
function ondas(ctx: Ctx, x: number, y: number, t: number, color: string, alfa = 0.25, maximo = 620) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  for (let k = 0; k < 3; k++) {
    const fase = (t * 0.55 + k / 3) % 1;
    ctx.globalAlpha = alfa * (1 - fase);
    ctx.beginPath();
    ctx.arc(x, y, 50 + fase * maximo, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** El logotipo: «alt» + la «o» que fala + «falante». `x` es el borde izquierdo y `y` la línea base */
function logo(ctx: Ctx, familia: string, x: number, y: number, tam: number, color: string, punto: string, alinear: "izquierda" | "centro" = "izquierda") {
  ctx.save();
  ctx.font = fuente(familia, tam, 600);
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  const o = tam * 0.54;
  const a = ctx.measureText("alt").width;
  const b = ctx.measureText("falante").width;
  const hueco = tam * 0.04;
  const total = a + hueco + o + hueco + b;
  const x0 = alinear === "centro" ? x - total / 2 : x;
  ctx.fillText("alt", x0, y);
  const cx = x0 + a + hueco + o / 2;
  const cy = y - o / 2 + tam * 0.01;
  ctx.lineWidth = o * 0.18;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, o * 0.41, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = punto;
  ctx.beginPath();
  ctx.arc(cx, cy, o * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText("falante", cx + o / 2 + hueco, y);
  ctx.restore();
}

/** Pegatina: texto en una píldora de color, girada y escalada desde su centro */
function pegatina(ctx: Ctx, familia: string, texto: string, cx: number, cy: number, tam: number, fondo: string, color: string, giro: number, escala: number) {
  if (escala <= 0.01) return;
  ctx.save();
  ctx.font = fuente(familia, tam);
  const w = ctx.measureText(texto).width + tam * 1.5;
  const h = tam * 1.9;
  ctx.translate(cx, cy);
  ctx.rotate((giro * Math.PI) / 180);
  ctx.scale(escala, escala);
  ctx.shadowColor = "rgba(22,24,29,0.3)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = fondo;
  rect(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, 0, 2);
  ctx.restore();
}

/** Cartel (o el color de su categoría) con marco blanco, centrado en (cx, cy), cabiendo en `maxW`×`maxH` */
function cartel(ctx: Ctx, familia: string, img: HTMLImageElement | ImageBitmap | undefined, p: PlanVideo, cx: number, cy: number, maxW: number, maxH: number, giro: number, escala: number, zoom = 1) {
  const ar = img ? img.width / img.height : 0.72;
  let w = Math.min(maxW, maxH * ar);
  let h = w / ar;
  if (h > maxH) {
    h = maxH;
    w = h * ar;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((giro * Math.PI) / 180);
  ctx.scale(escala, escala);
  ctx.shadowColor = "rgba(22,24,29,0.4)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 30;
  ctx.fillStyle = C.blanco;
  rect(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 34);
  ctx.fill();
  ctx.shadowColor = "transparent";
  rect(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.clip();
  if (img) {
    // Un zoom lento dentro del marco (efecto Ken Burns)
    const zw = w * zoom;
    const zh = h * zoom;
    ctx.drawImage(img, -zw / 2, -zh / 2, zw, zh);
  } else {
    ctx.fillStyle = p.color;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = C.blanco;
    ctx.fillStyle = C.blanco;
    ctx.lineWidth = w * 0.035;
    ctx.beginPath();
    ctx.arc(0, -h * 0.06, w * 0.11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -h * 0.06, w * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = fuente(familia, Math.round(w * 0.08));
    ctx.textAlign = "center";
    ctx.fillText(p.categoria, 0, h * 0.16);
  }
  ctx.restore();
}

/** Texto en líneas, entrando desde abajo con `p` (0–1). Devuelve dónde acaba */
function textoEntrando(ctx: Ctx, familia: string, lineas: string[], x: number, y: number, tam: number, alto: number, color: string, p: number, peso = 700): number {
  ctx.save();
  ctx.font = fuente(familia, tam, peso);
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  lineas.forEach((l, k) => {
    const pk = salida(limitar(p * 1.4 - k * 0.2));
    ctx.globalAlpha = pk;
    ctx.fillText(l, x, y + k * alto + (1 - pk) * 50);
  });
  ctx.restore();
  return y + (lineas.length - 1) * alto;
}

function fondo(ctx: Ctx, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ANCHO_VIDEO, ALTO_VIDEO);
}

const COLOR_PORTADA = { rojo: [C.rojo, C.blanco, C.sol, C.tinta], sol: [C.sol, C.tinta, C.rojo, C.blanco], ceo: [C.ceo, C.tinta, C.rojo, C.blanco], tinta: [C.tinta, C.blanco, C.rojo, C.blanco] } as const;

function dibujarEscena(ctx: Ctx, familia: string, g: GuionVideo, e: Escena, t: number, imagenes: Imagenes, total: number) {
  const W = ANCHO_VIDEO;
  const M = 80; // margen
  if (e.tipo === "portada") {
    const [bg, tinta, resalte, resalteTinta] = COLOR_PORTADA[g.portada.fondo];
    fondo(ctx, bg);
    ondas(ctx, W - 120, 420, t, tinta, 0.22);
    logo(ctx, familia, M, 300, 64, tinta, bg === C.rojo ? C.tinta : C.rojo);
    // Título palabra a palabra, cada una cae con un pequeño rebote
    ctx.font = fuente(familia, 150);
    const palabras = [...g.portada.titulo.split(" ").map((p) => ({ p, r: false })), ...(g.portada.resaltado ? g.portada.resaltado.split(" ").map((p) => ({ p, r: true })) : [])];
    let x = M;
    let y = 620;
    const alto = 170;
    palabras.forEach(({ p, r }, k) => {
      const w = ctx.measureText(p).width;
      if (x + w > W - M && x > M) {
        x = M;
        y += alto;
      }
      const pk = rebote(prog(t, 0.15 + k * 0.12, 0.5));
      ctx.save();
      ctx.globalAlpha = limitar(pk * 2);
      ctx.translate(x, y + (1 - pk) * 80);
      if (r) {
        ctx.fillStyle = resalte;
        rect(ctx, -18, -128, w + 36, 160, 26);
        ctx.fill();
        ctx.fillStyle = resalteTinta;
      } else ctx.fillStyle = tinta;
      ctx.fillText(p, 0, 0);
      ctx.restore();
      x += w + 40;
    });
    y = textoEntrando(ctx, familia, partir((s) => (ctx.font = fuente(familia, 52, 600), ctx.measureText(s).width), g.portada.zona, W - 2 * M, 2), M, y + 110, 52, 64, tinta, prog(t, 0.7, 0.6), 600);
    ctx.font = fuente(familia, 60);
    const anchoFechas = ctx.measureText(g.portada.fechas).width + 90;
    pegatina(ctx, familia, g.portada.fechas, M - 10 + anchoFechas / 2, y + 170, 60, bg === C.tinta ? C.sol : C.tinta, bg === C.tinta ? C.tinta : C.blanco, -5, rebote(prog(t, 1.0, 0.5)));
    // Abanico con los primeros carteles, que suben uno tras otro
    const fan = g.planes.slice(0, 3);
    const base = Math.max(y + 530, 1180);
    fan.forEach((p, k) => {
      const pk = rebote(prog(t, 1.1 + k * 0.15, 0.55));
      const x0 = W / 2 + (k - (fan.length - 1) / 2) * 290;
      cartel(ctx, familia, p.cartel ? imagenes.get(p.cartel) : undefined, p, x0, base + (k === 1 ? -30 : 20) + (1 - pk) * 900, 330, 430, (k - 1) * 9, 1);
    });
    if (g.portada.cuantos) pegatina(ctx, familia, g.portada.cuantos, W - 220, y + 170, 48, resalte, resalteTinta, 6, rebote(prog(t, 1.3, 0.5)));
    return;
  }
  if (e.tipo === "plan") {
    const p = g.planes[e.i];
    const tema = g.modo === "uno" ? { fondo: C.tinta, tinta: C.blanco, acento: C.sol, acentoTinta: C.tinta } : TEMAS[e.i % TEMAS.length];
    fondo(ctx, tema.fondo);
    ondas(ctx, e.i % 2 ? 120 : W - 120, 1500, t, tema.acento, 0.2);
    logo(ctx, familia, M, 190, 46, tema.tinta, tema.fondo === C.rojo ? C.tinta : C.rojo);
    if (g.modo === "planes") {
      ctx.save();
      ctx.font = fuente(familia, 34);
      ctx.fillStyle = tema.tinta;
      ctx.globalAlpha = 0.7;
      ctx.textAlign = "right";
      ctx.fillText(`${e.i + 1}/${Math.min(g.planes.length, MAX_PLANES_VIDEO)}`, W - M, 190);
      ctx.restore();
    }
    const img = p.cartel ? imagenes.get(p.cartel) : undefined;
    const entra = rebote(prog(t, 0.05, 0.6));
    const giro = (e.i % 2 ? 3 : -3) * (1 - entra * 0.4);
    const zoom = 1 + 0.06 * prog(t, 0, e.dur);
    const grande = g.modo === "uno";
    cartel(ctx, familia, img, p, W / 2, (grande ? 820 : 760) + (1 - entra) * 900, 860, grande ? 1080 : 900, giro, 1, zoom);
    ctx.font = fuente(familia, 50);
    const anchoCuando = ctx.measureText(p.cuando).width + 75;
    pegatina(ctx, familia, p.cuando, M - 20 + anchoCuando / 2, grande ? 330 : 300, 50, tema.acento, tema.acentoTinta, -5, rebote(prog(t, 0.45, 0.45)));
    if (g.modo === "uno") pegatina(ctx, familia, g.titular, W - 230, 240, 40, C.rojo, C.blanco, 5, rebote(prog(t, 0.7, 0.45)));
    if (p.marca) pegatina(ctx, familia, p.marca, W - 230, grande ? 1300 : 1210, 30, C.blanco, C.gris, 4, rebote(prog(t, 0.8, 0.4)));
    ctx.font = fuente(familia, 72);
    const lineas = partir((s) => ctx.measureText(s).width, p.titulo, W - 2 * M, 2);
    const yTitulo = grande ? 1470 : 1330;
    const fin = textoEntrando(ctx, familia, lineas, M, yTitulo, 72, 84, tema.tinta, prog(t, 0.6, 0.6));
    // El concello en una píldora y el sitio al lado
    const pc = salida(prog(t, 0.9, 0.4));
    ctx.save();
    ctx.globalAlpha = pc;
    ctx.font = fuente(familia, 40);
    const wc = ctx.measureText(p.concello).width + 44;
    ctx.fillStyle = tema.tinta;
    rect(ctx, M, fin + 40, wc, 62, 31);
    ctx.fill();
    ctx.fillStyle = tema.fondo;
    ctx.textBaseline = "middle";
    ctx.fillText(p.concello, M + 22, fin + 73);
    ctx.font = fuente(familia, 36, 600);
    ctx.fillStyle = tema.tinta;
    ctx.globalAlpha = pc * 0.8;
    const sitio = partir((s) => ctx.measureText(s).width, p.lugar, W - 2 * M - wc - 24, 1)[0] ?? "";
    ctx.fillText(sitio, M + wc + 24, fin + 73);
    ctx.restore();
    return;
  }
  if (e.tipo === "cierre") {
    fondo(ctx, C.tinta);
    ondas(ctx, W / 2, 760, t, C.rojo, 0.35, 700);
    logo(ctx, familia, W / 2, 800, 130, C.blanco, C.rojo, "centro");
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = fuente(familia, 52, 600);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.globalAlpha = salida(prog(t, 0.3, 0.5));
    ctx.fillText(g.cierre.antes, W / 2, 1060);
    ctx.font = fuente(familia, 96);
    const w = ctx.measureText(g.cierre.web).width;
    const pw = rebote(prog(t, 0.5, 0.5));
    ctx.translate(W / 2, 1180);
    ctx.scale(pw, pw);
    ctx.fillStyle = C.rojo;
    rect(ctx, -w / 2 - 28, -92, w + 56, 124, 26);
    ctx.fill();
    ctx.fillStyle = C.blanco;
    ctx.fillText(g.cierre.web, 0, 0);
    ctx.restore();
    pegatina(ctx, familia, g.cierre.guarda, W / 2 - 60, 1390, 44, C.sol, C.tinta, -4, rebote(prog(t, 1.0, 0.45)));
    pegatina(ctx, familia, g.cierre.cuenta, W / 2 + 80, 1530, 40, C.ceo, C.tinta, 4, rebote(prog(t, 1.3, 0.45)));
    return;
  }
  // Cortinilla de marca: la «o» crece, suenan las ondas, aparece el nombre y el lema
  fondo(ctx, C.rojo);
  const crece = rebote(prog(t, 0.1, 0.7));
  ondas(ctx, W / 2, 860, t, C.blanco, 0.35 * prog(t, 0.5, 0.5), 760);
  ctx.save();
  ctx.translate(W / 2, 860);
  ctx.scale(crece, crece);
  ctx.strokeStyle = C.blanco;
  ctx.lineWidth = 62;
  ctx.beginPath();
  ctx.arc(0, 0, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.tinta;
  ctx.beginPath();
  ctx.arc(0, 0, 70 * (1 + 0.12 * Math.sin(t * 12) * prog(t, 0.6, 0.3)), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = salida(prog(t, 1.1, 0.5));
  logo(ctx, familia, W / 2, 1260 + (1 - salida(prog(t, 1.1, 0.5))) * 40, 120, C.blanco, C.tinta, "centro");
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = salida(prog(t, 1.6, 0.5));
  ctx.textAlign = "center";
  ctx.font = fuente(familia, 50, 600);
  ctx.fillStyle = C.blanco;
  partir((s) => ctx.measureText(s).width, g.cierre.lema, W - 200, 2).forEach((l, k) => ctx.fillText(l, W / 2, 1400 + k * 64));
  ctx.restore();
  pegatina(ctx, familia, g.cierre.web, W / 2, 1600, 48, C.tinta, C.blanco, -3, rebote(prog(t, 2.2, 0.5)));
  void total;
}

/** Pinta el fotograma del segundo `t` del vídeo */
export function dibujarFotograma(ctx: Ctx, familia: string, g: GuionVideo, t: number, imagenes: Imagenes) {
  const lista = escenas(g);
  const total = lista.reduce((n, e) => n + e.dur, 0);
  const k = Math.max(0, lista.findIndex((e) => t < e.inicio + e.dur) === -1 ? lista.length - 1 : lista.findIndex((e) => t < e.inicio + e.dur));
  const e = lista[k];
  const local = t - e.inicio;
  if (k > 0 && local < TRANSICION) {
    // Transición: la escena anterior, y encima la nueva dentro de un círculo que se abre desde el centro
    const ant = lista[k - 1];
    dibujarEscena(ctx, familia, g, ant, ant.dur, imagenes, total);
    ctx.save();
    ctx.beginPath();
    ctx.arc(ANCHO_VIDEO / 2, ALTO_VIDEO / 2, suave(local / TRANSICION) * 1150, 0, Math.PI * 2);
    ctx.clip();
    dibujarEscena(ctx, familia, g, e, local, imagenes, total);
    ctx.restore();
  } else dibujarEscena(ctx, familia, g, e, local, imagenes, total);
}
