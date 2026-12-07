"use client";

import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useIdioma } from "@/components/Idioma";
import { ENFERMIDADES, NOMES_NENOS, PARADAS, PROVINCIAS } from "@/lib/apalpador";
import { fechaHoraGalicia, haTerminado, hoyGalicia } from "@/lib/fechas";
import { medirUso } from "@/lib/metricas/cliente";
import "./apalpador.css";

/** Planes de Navidad de cada parada: fin del evento (para quitar los pasados en el navegador) y slug del concello */
export type PlanesParadas = Record<string, { fin: string; slug: string }[]>;

const NS = "http://www.w3.org/2000/svg";
// La vuelta al Courel es la última parada
const PTS = [...PARADAS, { ...PARADAS[0], id: "home" as const, concellos: PARADAS[0].concellos }];
const SEG = PTS.length - 1;
const TRAV = 0.55; // parte de cada tramo que pasa volando (el resto, en la parada)
// Reparte mientras los niños duermen: sale a medianoche y vuelve a las 7:00 del 25 (hora de Galicia; en diciembre, UTC+1).
// Desde las 20:00 del 24 se le ve preparándose en el Courel.
const preparacion = (ano: number) => Date.UTC(ano, 11, 24, 19, 0);
const salida = (ano: number) => Date.UTC(ano, 11, 24, 23, 0);
const volta = (ano: number) => Date.UTC(ano, 11, 25, 6, 0);
const hhmm = (ms: number) =>
  new Date(ms).toLocaleTimeString("gl-ES", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Madrid" });
const chegada = (i: number, ano: number) => {
  const S = salida(ano);
  return S + (i === 0 ? 0 : ((i - 1 + TRAV) / SEG) * (volta(ano) - S));
};

type Fase = "before" | "fly" | "at" | "after";
type Estado = { phase: Fase; i: number; x: number; y: number; prog: number };

function estadoEn(t: number, ano: number): Estado {
  const S = salida(ano);
  const E = volta(ano);
  const p0 = PTS[0];
  if (t < S) return { phase: "before", i: 0, x: p0.x, y: p0.y, prog: 0 };
  if (t >= E) return { phase: "after", i: SEG, x: p0.x, y: p0.y, prog: SEG };
  const f = ((t - S) / (E - S)) * SEG;
  const k = Math.floor(f);
  const r = f - k;
  const a = PTS[k];
  const b = PTS[k + 1];
  if (r < TRAV) {
    const e = r / TRAV;
    const s = e * e * (3 - 2 * e);
    return { phase: "fly", i: k + 1, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s - Math.sin(Math.PI * s) * 18, prog: k + s };
  }
  return { phase: "at", i: k + 1, x: b.x, y: b.y, prog: k + 1 };
}

type Cuenta = { tipo: "antes"; d: number; h: number; m: number } | { tipo: "durante"; hora: string; demo: boolean } | { tipo: "despois" };

type Ceo = { stars: { x: number; y: number; r: number }[]; order: number[]; nm: number[]; kids: string[] };

/** El cielo de las enfermedades raras: estrellas en el mar (fuera de tierra), siempre en el mismo sitio (semilla fija) */
function crearCeo(): Ceo {
  let seed = 24122026;
  const rng = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const N = ENFERMIDADES.length;
  const lc = document.createElement("canvas").getContext("2d");
  const lp = PROVINCIAS.map((d) => new Path2D(d));
  const enTerra = (x: number, y: number) => {
    if (!lc) return false;
    if (lp.some((q) => lc.isPointInPath(q, x, y))) return true;
    lc.lineWidth = 10;
    return lp.some((q) => lc.isPointInStroke(q, x, y));
  };
  const stars: Ceo["stars"] = [];
  let guard = 0;
  while (stars.length < N && guard++ < 40000) {
    const x = 6 + rng() * 588;
    const y = 6 + rng() * 548;
    if (enTerra(x, y)) continue;
    if (stars.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < 64)) continue;
    stars.push({ x, y, r: 0.5 + rng() * 0.9 });
  }
  const barallar = (n: number) => {
    const a = [...Array(n).keys()];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const order = barallar(stars.length);
  const nm = barallar(N);
  const kids = [...Array(N)].map(() => NOMES_NENOS[Math.floor(rng() * NOMES_NENOS.length)]);
  return { stars, order, nm, kids };
}

const CLAVE_ESTRELAS = "apal-eerr";

export default function MapaApalpador({ planes }: { planes: PlanesParadas }) {
  const { t: tx, ruta } = useIdioma();
  const t = tx.apalpador;

  const [ano, setAno] = useState<number | null>(null);
  const [agora, setAgora] = useState("");
  const [esNoiteBoa, setEsNoiteBoa] = useState(false);
  const [estado, setEstado] = useState<{ phase: Fase; i: number; prep: boolean }>({ phase: "before", i: 0, prep: false });
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [demo, setDemo] = useState<number | null>(null);
  const [ceo, setCeo] = useState<Ceo | null>(null);
  const [lit, setLit] = useState(0);
  const [visibles, setVisibles] = useState<Set<number>>(new Set());

  const figRef = useRef<HTMLDivElement>(null);
  const apalRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const snowRef = useRef<SVGGElement>(null);
  const shootRef = useRef<SVGGElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const demoRef = useRef<number | null>(null);
  const litRef = useRef(0);
  const busyRef = useRef(0);
  const ceoRef = useRef<Ceo | null>(null);
  const fixoRef = useRef(false); // globo abierto con un toque: no se cierra al salir el puntero
  const [filtro, setFiltro] = useState("");

  // Lo que depende de la hora y del navegador: año, cielo y estrellas encendidas en este dispositivo
  useEffect(() => {
    const hoy = hoyGalicia();
    const c = crearCeo();
    ceoRef.current = c;
    let n = 0;
    try {
      n = Math.min(c.stars.length, Number(localStorage.getItem(CLAVE_ESTRELAS)) || 0);
    } catch {}
    litRef.current = n;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- valores que solo existen en el navegador
    setAno(Number(hoy.slice(0, 4)));
    setAgora(fechaHoraGalicia());
    setEsNoiteBoa(hoy.slice(5) === "12-24" || (hoy.slice(5) === "12-25" && fechaHoraGalicia().slice(11) < "07:00"));
    setCeo(c);
    setLit(n);
    setVisibles(new Set(Array.from({ length: n }, (_, k) => k)));
  }, []);

  // Bucle de animación: el Apalpador, su estela y la nieve se mueven sin pasar por React
  useEffect(() => {
    if (ano === null) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const snow = snowRef.current!;
    const flakes = [...Array(45)].map(() => ({ x: rnd(0, 600), y: rnd(0, 560), r: rnd(0.8, 2.2), v: rnd(0.2, 0.6) }));
    snow.replaceChildren(
      ...flakes.map((f) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", f.r.toFixed(1));
        c.setAttribute("opacity", ".7");
        c.setAttribute("fill", "#fff");
        c.setAttribute("cx", f.x.toFixed(1));
        c.setAttribute("cy", f.y.toFixed(1));
        return c;
      }),
    );
    const fl = [...snow.children];
    const S = salida(ano);
    const E = volta(ano);
    let ultimaFase = "";
    let ultimaCuenta = "";
    let raf = 0;
    const frame = () => {
      const d = demoRef.current;
      const tm = d !== null ? S + Math.min(1, (performance.now() - d) / 60000) * (E - S) : Date.now();
      const st = estadoEn(tm, ano);
      apalRef.current?.setAttribute("transform", `translate(${st.x.toFixed(1)} ${st.y.toFixed(1)})`);
      const k = Math.floor(st.prog);
      const r = st.prog - k;
      const tr = PTS.slice(0, k + 1).map((p) => `${p.x} ${p.y}`);
      if (r > 0 && k < SEG) tr.push(`${st.x.toFixed(1)} ${st.y.toFixed(1)}`);
      trailRef.current?.setAttribute("d", tr.length > 1 ? "M" + tr.join("L") : "");
      const prep = st.phase === "before" && d === null && tm >= preparacion(ano);
      const fase = st.phase + st.i + prep;
      if (fase !== ultimaFase) {
        ultimaFase = fase;
        setEstado({ phase: st.phase, i: st.i, prep });
      }
      let c: Cuenta;
      if (tm < S && d === null) {
        const dd = S - tm;
        c = { tipo: "antes", d: Math.floor(dd / 864e5), h: Math.floor(dd / 36e5) % 24, m: Math.floor(dd / 6e4) % 60 };
      } else if (tm < E) c = { tipo: "durante", hora: hhmm(tm), demo: d !== null };
      else c = { tipo: "despois" };
      const cc = JSON.stringify(c);
      if (cc !== ultimaCuenta) {
        ultimaCuenta = cc;
        setCuenta(c);
      }
      if (!reduce)
        flakes.forEach((f, j) => {
          f.y += f.v;
          f.x += Math.sin((f.y + j) / 30) * 0.2;
          if (f.y > 565) {
            f.y = -5;
            f.x = rnd(0, 600);
          }
          fl[j].setAttribute("cx", f.x.toFixed(1));
          fl[j].setAttribute("cy", f.y.toFixed(1));
        });
      if (d !== null && performance.now() - d > 61000) {
        demoRef.current = null;
        setDemo(null);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ano]);

  const S = salida(ano ?? 2026);
  const E = volta(ano ?? 2026);
  const feita = (i: number) => estado.phase === "after" || i < estado.i || (i === estado.i && estado.phase === "at");

  // Tarjeta de la parada: la elegida o donde está ahora
  const ci = sel ?? (estado.phase === "before" ? 0 : estado.i);
  const parada = PTS[ci];
  const [nome, dato, zona] = t.info[parada.id];
  let status = "";
  if (ano !== null) {
    if (estado.phase === "before") status = ci === 0 ? (estado.prep ? t.estado.preparando : t.estado.aqui) : t.estado.prevista;
    else if (estado.phase === "after") status = ci === SEG || ci === 0 ? t.estado.rematou : t.estado.pasou;
    else if (sel === null) status = estado.phase === "fly" ? t.estado.voando : t.estado.agora;
    else status = ci < estado.i || (ci === estado.i && estado.phase === "at") ? t.estado.pasou : t.estado.aindaNon;
  }
  const proximos = (planes[parada.id === "home" ? "courel" : parada.id] ?? []).filter((p) => !haTerminado(p.fin, agora));
  const n = proximos.length;

  const pick = (i: number) => setSel(i);

  // Globo con el nombre (ficticio) y la enfermedad de una estrella encendida
  function showTip(k: number, fixo = false) {
    const c = ceo;
    const tip = tipRef.current;
    const f = figRef.current;
    if (!c || !tip || !f) return;
    const s = c.stars[c.order[k]];
    const b = document.createElement("b");
    const d = document.createElement("span");
    b.textContent = c.kids[k];
    d.textContent = ENFERMIDADES[c.nm[k]];
    tip.replaceChildren(b, d);
    fixoRef.current = fixo;
    tip.classList.toggle("apal-fixo", fixo);
    const W = f.clientWidth;
    const H = f.clientHeight;
    const x = (s.x / 600) * W;
    const y = (s.y / 560) * H;
    const w = tip.offsetWidth;
    const th = tip.offsetHeight;
    tip.style.left = `${Math.max(6, Math.min(W - w - 6, x - w / 2))}px`;
    tip.style.top = `${y - th - 14 < 6 ? y + 14 : y - th - 14}px`;
    tip.classList.add("apal-on");
  }
  // El índice va en data-k: así los manejadores son los mismos para todas las estrellas
  const verTip = (e: { currentTarget: SVGGElement }) => {
    if (!fixoRef.current) showTip(Number(e.currentTarget.dataset.k));
  };
  const fixarTip = (e: { currentTarget: SVGGElement }) => showTip(Number(e.currentTarget.dataset.k), true);
  const soltarTip = () => {
    if (!fixoRef.current) tipRef.current?.classList.remove("apal-on");
  };
  const hideTip = () => {
    fixoRef.current = false;
    tipRef.current?.classList.remove("apal-on", "apal-fixo");
  };

  // Estrella fugaz con el nombre hasta su sitio; al llegar, queda encendida
  function light() {
    const c = ceoRef.current;
    const G = shootRef.current;
    if (!c || !G || litRef.current >= c.stars.length || busyRef.current > 2) return;
    const k = litRef.current++;
    setLit(litRef.current);
    try {
      localStorage.setItem(CLAVE_ESTRELAS, String(litRef.current));
    } catch {}
    const s = c.stars[c.order[k]];
    const fromL = s.x > 300;
    const x0 = fromL ? -20 : 620;
    const y0 = 10 + Math.random() * 60;
    const g = document.createElementNS(NS, "g");
    G.appendChild(g);
    busyRef.current++;
    const pa = document.createElementNS(NS, "path");
    pa.setAttribute("stroke", "#ffe7a3");
    pa.setAttribute("stroke-width", "2.5");
    pa.setAttribute("stroke-linecap", "round");
    pa.setAttribute("fill", "none");
    pa.setAttribute("filter", "url(#apal-soft)");
    const hd = document.createElementNS(NS, "circle");
    hd.setAttribute("r", "3");
    hd.setAttribute("fill", "#fff");
    hd.setAttribute("filter", "url(#apal-soft)");
    const tx2 = document.createElementNS(NS, "text");
    tx2.textContent = c.kids[k];
    g.append(pa, hd, tx2);
    let tw = 0;
    try {
      tw = tx2.getComputedTextLength();
    } catch {
      tw = c.kids[k].length * 9;
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const D = reduce ? 600 : 2800;
    const t0 = performance.now();
    const step = (now: number) => {
      const e = Math.min(1, (now - t0) / D);
      const q = 1 - (1 - e) ** 2.2;
      const q2 = Math.max(0, q - 0.22);
      const X = (a: number) => x0 + (s.x - x0) * a;
      const Y = (a: number) => y0 + (s.y - y0) * a - Math.sin(Math.PI * a) * 30;
      pa.setAttribute(
        "d",
        `M${X(q2).toFixed(1)} ${Y(q2).toFixed(1)}Q${X((q + q2) / 2).toFixed(1)} ${Y((q + q2) / 2).toFixed(1)} ${X(q).toFixed(1)} ${Y(q).toFixed(1)}`,
      );
      hd.setAttribute("cx", String(X(q)));
      hd.setAttribute("cy", String(Y(q)));
      const hx = X(q);
      const want = fromL ? hx - 14 - tw : hx + 14;
      tx2.setAttribute("x", String(Math.max(10, Math.min(590 - tw, want))));
      tx2.setAttribute("y", String(Math.max(24, Math.min(548, Y(q) - 12))));
      tx2.setAttribute("opacity", String(e < 0.12 ? e / 0.12 : e > 0.85 ? (1 - e) / 0.15 : 1));
      pa.setAttribute("opacity", String(e > 0.9 ? (1 - e) / 0.1 : 1));
      if (e < 1) requestAnimationFrame(step);
      else {
        g.remove();
        busyRef.current--;
        setVisibles((v) => new Set(v).add(k));
      }
    };
    requestAnimationFrame(step);
  }

  // Listado de todas, en orden alfabético, con las ya encendidas en este dispositivo marcadas
  const todas = useMemo(
    () => [...ENFERMIDADES].sort((a, b) => a.localeCompare(b, "gl")).map((nome) => ({ nome })),
    [],
  );
  const acesas = new Set(ceo ? [...visibles].map((k) => ENFERMIDADES[ceo.nm[k]]) : []);
  const sinTil = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const busca = sinTil(filtro.trim());
  const lista = todas.filter((e) => !busca || sinTil(e.nome).includes(busca)).map((e) => ({ ...e, acesa: acesas.has(e.nome) }));

  const ocultas = new Set(ceo ? [...visibles].map((k) => ceo.order[k]) : []);

  return (
    <div className="apal-raiz">
      <header className="apal-band">
        <div className="apal-cabecera">
          <div>
            <div className="apal-brand">
              <b>altofalante</b> · {t.marca(ano ?? 2026)}
            </div>
            <h1>{t.h1}</h1>
            <p className="apal-lede">{t.intro}</p>
            <button type="button" className={`apal-ghost apal-quen`} onClick={() => (medirUso("apalpador:historia"), dlgRef.current?.showModal())}>
              {t.quen}
            </button>
          </div>
          <div className="apal-count" aria-live="polite">
            {cuenta?.tipo === "antes" && (
              <>
                <div>
                  <b>{cuenta.d}</b>
                  <span>{t.conta.dias}</span>
                </div>
                <div>
                  <b>{cuenta.h}</b>
                  <span>{t.conta.horas}</span>
                </div>
                <div>
                  <b>{cuenta.m}</b>
                  <span>{t.conta.min}</span>
                </div>
              </>
            )}
            {cuenta?.tipo === "durante" && (
              <div>
                <b>{cuenta.hora}</b>
                <span>{cuenta.demo ? t.conta.proba : t.conta.directo}</span>
              </div>
            )}
            {cuenta?.tipo === "despois" && (
              <div>
                <b>✓</b>
                <span>{t.conta.feita}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className={`apal-band apal-sinArriba`}>
        <div className="apal-main">
          <div className="apal-mapcol">
            <div className="apal-ceo">
              <h3>
                <svg viewBox="-10 -10 20 20" aria-hidden="true">
                  <circle r="9" fill="url(#apal-glow)" />
                  <use href="#apal-star" />
                </svg>
                {t.ceo}
              </h3>
              <div className="apal-btns">
                <button type="button" onClick={() => (medirUso("apalpador:estrela"), light())} disabled={!ceo}>
                  {t.acender}
                </button>
                {/* Siempre en el sitio (invisible hasta la primera) para que el botón no salte */}
                <span className="apal-small" style={{ visibility: lit > 0 ? "visible" : "hidden" }} aria-hidden={lit === 0}>
                  {t.acendidas(lit, ceo?.stars.length ?? 430)}
                </span>
              </div>
            </div>
            <div className="apal-fig" ref={figRef} onClick={hideTip}>
              <svg viewBox="0 0 600 560" role="img" aria-label={t.mapa}>
                <defs>
                  <linearGradient id="apal-landg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#55876a" />
                    <stop offset="1" stopColor="#3a6249" />
                  </linearGradient>
                  <radialGradient id="apal-glow">
                    <stop offset="0" stopColor="#ffd27a" stopOpacity=".9" />
                    <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
                  </radialGradient>
                  <filter id="apal-soft" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="2.2" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <g id="apal-star">
                    <path d="M0-6 1.6-1.8 6-1.8 2.4 1 3.7 5.4 0 2.8-3.7 5.4-2.4 1-6-1.8-1.6-1.8Z" fill="#ffe7a3" />
                  </g>
                </defs>
                <g>
                  {ceo?.stars.map((s, i) =>
                    ocultas.has(i) ? null : (
                      <circle
                        key={i}
                        className="apal-tw"
                        style={{ animationDelay: `${(i % 17) / 7}s` }}
                        cx={s.x.toFixed(1)}
                        cy={s.y.toFixed(1)}
                        r={s.r.toFixed(2)}
                        fill="#fff"
                        opacity=".55"
                      />
                    ),
                  )}
                </g>
                <g className="apal-coast">
                  {PROVINCIAS.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
                <g className="apal-land">
                  {PROVINCIAS.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </g>
                <path className="apal-route" d={"M" + PTS.map((p) => `${p.x} ${p.y}`).join("L")} />
                <path className="apal-trail" ref={trailRef} />
                <g>
                  {PARADAS.map((p, i) => {
                    const dereita = p.x > 480;
                    return (
                      <g
                        key={p.id}
                        className={`apal-stop ${i > 0 && feita(i) ? "apal-done" : ""} ${sel === i ? "apal-sel" : ""}`}
                        tabIndex={0}
                        role="button"
                        aria-label={t.info[p.id][0]}
                        transform={`translate(${p.x} ${p.y})`}
                        onClick={() => pick(i)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            pick(i);
                          }
                        }}
                      >
                        <circle className="apal-ring" r="7" />
                        <circle r="2.5" fill="#fff" />
                        <text x={dereita ? -10 : 10} y={p.id === "ourense" || p.id === "baiona" ? 20 : -10} textAnchor={dereita ? "end" : "start"}>
                          {t.info[p.id][0]}
                        </text>
                      </g>
                    );
                  })}
                </g>
                <g ref={apalRef} transform={`translate(${PTS[0].x} ${PTS[0].y})`}>
                  <circle r="34" fill="url(#apal-glow)" />
                  <g className="apal-bob">
                    <ellipse cx="0" cy="22" rx="16" ry="4" fill="#000" opacity=".3" />
                    <path d="M9 2c10-2 16 4 15 12-1 6-7 8-13 7z" fill="#8a6a46" stroke="#5a4127" strokeWidth="1.5" />
                    <circle cx="16" cy="6" r="4" fill="#ffe7a3" />
                    <circle cx="16" cy="6" r="7" fill="url(#apal-glow)" />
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
                </g>
                <g>
                  {ceo &&
                    [...visibles].map((k) => {
                      const s = ceo.stars[ceo.order[k]];
                      return (
                        <g
                          key={k}
                          className="apal-ls"
                          tabIndex={0}
                          role="button"
                          aria-label={`${ceo.kids[k]}: ${ENFERMIDADES[ceo.nm[k]]}`}
                          transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}
                          data-k={k}
                          onPointerEnter={verTip}
                          onPointerLeave={soltarTip}
                          onFocus={verTip}
                          onBlur={soltarTip}
                          onClick={(e) => {
                            e.stopPropagation();
                            fixarTip(e);
                          }}
                        >
                          <circle className="apal-hit" r="9" fill="transparent" />
                          <circle r="7" fill="url(#apal-glow)" />
                          <circle r="2.2" fill="#ffe7a3" />
                        </g>
                      );
                    })}
                </g>
                <g ref={snowRef} />
                <g ref={shootRef} className="apal-shoot" />
              </svg>
              <div className="apal-tip" ref={tipRef} onClick={(e) => e.stopPropagation()} />
            </div>
            <p className="apal-desc">
              {t.ceoTexto[0]}
              <b>{t.ceoTexto[1]}</b>
              {t.ceoTexto[2]}
              <b>{t.ceoTexto[3]}</b>
              {t.ceoTexto[4]}{" "}
              <span className="apal-small">
                {t.fonte} · <a href="https://www.enfermedades-raras.org" target="_blank" rel="noopener">FEDER</a>
              </span>
            </p>
          </div>

          <aside className="apal-card" aria-live="polite">
            <div className="apal-status">{status}</div>
            <h2>{nome}</h2>
            <p className="apal-fact">{dato}</p>
            <div className="apal-meta">
              {ci === 0 ? (
                <>
                  <span>
                    {t.saida} <b>{hhmm(S)}</b>
                  </span>
                  <span>
                    {t.volta} <b>{hhmm(E)}</b>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {t.chegada} <b>{hhmm(chegada(ci, ano ?? 2026))}</b>
                  </span>
                  {ci < SEG && (
                    <span>
                      {t.seguinte} <b>{t.info[PTS[ci + 1].id][0]}</b>
                    </span>
                  )}
                </>
              )}
            </div>
            {n > 0 ? (
              <Link className="apal-cta" href={ruta(`/concello/${proximos[0].slug}`)} onClick={() => medirUso("apalpador:concello")}>
                <small>{t.plansAqui}</small>
                <strong>{t.plans(n, zona)}</strong>
              </Link>
            ) : (
              <Link className="apal-cta" href={ruta("/enviar")} onClick={() => medirUso("apalpador:enviar")}>
                <small>{t.semPlans}</small>
                <strong>{t.envianolo}</strong>
              </Link>
            )}
            <div className="apal-btns">
              <button
                type="button"
                onClick={() => {
                  medirUso("apalpador:viaxe");
                  demoRef.current = performance.now();
                  setDemo(demoRef.current);
                  setSel(null);
                }}
              >
                {t.demo}
              </button>
              <button
                type="button"
                className="apal-ghost"
                disabled={demo === null && sel === null}
                onClick={() => {
                  demoRef.current = null;
                  setDemo(null);
                  setSel(null);
                }}
              >
                {t.directo}
              </button>
            </div>
          </aside>
        </div>
      </section>

      <section className={`apal-band apal-sinArriba`}>
        <h3 className="apal-stripTitulo">{esNoiteBoa ? t.paradasHoxe : t.paradas}</h3>
        <div className="apal-strip">
          {PTS.map((p, i) => (
            <button type="button" key={p.id} className={feita(i) && ano !== null ? "apal-done" : ""} onClick={() => pick(i)}>
              <span>{t.info[p.id][0]}</span>
              <time>{i === 0 ? `${t.saida} ${hhmm(S)}` : `${t.chega} ${hhmm(chegada(i, ano ?? 2026))}`}</time>
            </button>
          ))}
        </div>
      </section>

      <section className={`apal-band apal-sinArriba`}>
        <details className="apal-listado">
          <summary>{t.listado(ENFERMIDADES.length)}</summary>
          <p className="apal-small">
            {t.listadoNota[0]}
            <a href="https://www.orpha.net/es" target="_blank" rel="noopener">
              Orphanet
            </a>
            {t.listadoNota[1]}
            <a href="https://www.enfermedades-raras.org" target="_blank" rel="noopener">
              FEDER
            </a>
            {t.listadoNota[2]}
          </p>
          <input
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder={t.buscar}
            aria-label={t.buscar}
          />
          {lista.length > 0 ? (
            <ul>
              {lista.map(({ nome: en, acesa }) => (
                <li key={en}>
                  {en}
                  {acesa && <span aria-hidden="true"> ★</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="apal-small">{t.semResultados}</p>
          )}
        </details>
        <p className="apal-small">{t.ficticios}</p>
      </section>

      <footer className={`apal-band apal-sinArriba`}>
        <p className="apal-pe">
          {t.pe} <Link href={ruta("/enviar")}>{t.peEnviar}</Link>
        </p>
      </footer>

      <dialog ref={dlgRef} className="apal-dialogo" aria-labelledby="apal-dt">
        <h2 id="apal-dt">{t.quen}</h2>
        {t.historia.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className="apal-small">{t.historiaNota}</p>
        <button type="button" onClick={() => dlgRef.current?.close()}>
          {t.seguir}
        </button>
      </dialog>
    </div>
  );
}
