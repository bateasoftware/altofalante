/**
 * Publicación automática en redes (Instagram, Facebook, YouTube Shorts y borradores de TikTok).
 * La lanza a diario el workflow .github/workflows/redes.yml; qué se publica cada día está en src/lib/redes/estado.ts
 * (TAREAS) y se enciende o pausa en /admin/redes. Necesita ffmpeg para los vídeos.
 *
 *   npm run publicar-redes                              → lo que toque hoy
 *   npm run publicar-redes -- --tarea=video-finde       → esa tarea aunque no sea su día (o el interruptor esté apagado)
 *   npm run publicar-redes -- --prueba [--dia=AAAA-MM-DD] [--tarea=…] [--salida=carpeta]
 *                                                        → no publica: deja vídeos y textos en la carpeta
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { almacen, almacenDisponible } from "../src/lib/almacen";
import { eventosDelRepositorio } from "../src/lib/eventos";
import { fechaHoraGalicia, primerInicio } from "../src/lib/fechas";
import { SITIO } from "../src/lib/sitio";
import type { Evento } from "../src/lib/tipos";
import { prepararContenido, type Contenido } from "../src/lib/redes/contenido";
import {
  apuntar,
  guardarConexion,
  IDS_TAREAS,
  leerConexiones,
  leerConfig,
  leerHistorial,
  NOMBRE_RED,
  planDelDia,
  redActiva,
  redesConectadas,
  REDES,
  TAREAS,
  type Apunte,
  type Red,
  type TareaId,
} from "../src/lib/redes/estado";
import { claveFirma, firmar } from "../src/lib/redes/firma";
import { sinSecretos } from "../src/lib/redes/http";
import { carruselInstagram, fotosFacebook, historiasInstagram, reelInstagram, videoFacebook } from "../src/lib/redes/meta";
import { borradorTiktok, tiktokAlDia } from "../src/lib/redes/tiktok";
import { grabarVideo } from "../src/lib/redes/video-servidor";
import { subirShort } from "../src/lib/redes/youtube";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const prueba = process.argv.includes("--prueba");
const forzada = arg("tarea") as TareaId | undefined;
const BASE = SITIO.url.replace(/\/$/, "");

/** Los publicados: los de git (salvo retirados) y los de la base de datos, como en la web */
async function eventos(): Promise<Evento[]> {
  const porSlug = new Map<string, Evento>();
  const remoto = almacenDisponible() ? almacen() : null;
  const retirados = new Set(remoto ? await remoto.slugsRetirados() : []);
  for (const e of eventosDelRepositorio()) if (!retirados.has(e.slug)) porSlug.set(e.slug, e);
  if (remoto) for (const e of await remoto.publicados()) porSlug.set(e.slug, e);
  return [...porSlug.values()].sort((a, b) => primerInicio(a).localeCompare(primerInicio(b)));
}

/** URLs firmadas de las imágenes; se piden antes para comprobar que salen (y que Meta las encuentre ya hechas) */
async function urlsImagenes(c: Contenido): Promise<string[]> {
  const urls = c.imagenes.map((q) => `${BASE}/api/redes/imagen?${firmar(q, 24)}`);
  for (const u of urls) {
    const r = await fetch(u, { signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`La web no da la imagen (${r.status}): ¿está desplegada y con REDES_FIRMA?`);
  }
  return urls;
}

const etiquetas = (texto: string) => [...texto.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]).slice(0, 15);

async function main() {
  const hoy = arg("dia") ?? fechaHoraGalicia().slice(0, 10);
  const config = await leerConfig();
  const lang = config.lang;
  let conexiones = await leerConexiones();
  const salida = arg("salida") ?? path.join(os.tmpdir(), "altofalante-redes");
  fs.mkdirSync(salida, { recursive: true });

  // TikTok: renovar el token en cada pasada (el refresh rota y caduca si no se usa)
  if (!prueba && conexiones.tiktok) {
    try {
      const { conexion, cambiada } = await tiktokAlDia(conexiones.tiktok);
      if (cambiada) await guardarConexion("tiktok", conexion);
      conexiones = { ...conexiones, tiktok: conexion };
    } catch (err) {
      console.error("TikTok: no se pudo renovar el token:", sinSecretos((err as Error).message));
    }
  }

  const conectadas = redesConectadas(conexiones);
  const historial = await leerHistorial();
  const plan = forzada
    ? IDS_TAREAS.includes(forzada)
      ? [{ tarea: forzada, redes: (TAREAS[forzada].redes as readonly Red[]).filter((r) => prueba || (redActiva(config, r) && conectadas[r])) }]
      : (() => {
          throw new Error(`Tarea desconocida: ${forzada}. Hay: ${IDS_TAREAS.join(", ")}`);
        })()
    : prueba
      ? planDelDia(hoy, { ...config, activo: true, pausaHasta: undefined }, Object.fromEntries(REDES.map((r) => [r, true])))
      : planDelDia(hoy, config, conectadas, historial);

  console.log(`Redes ${prueba ? "(PRUEBA, no se publica)" : ""} · ${hoy} · ${lang} · ${plan.length ? plan.map((p) => `${p.tarea} → ${p.redes.join(", ")}`).join(" · ") : "nada que publicar hoy"}`);
  if (!plan.length) return;
  if (!prueba && !claveFirma()) throw new Error("Falta REDES_FIRMA");

  const todos = await eventos();
  const apuntes: Apunte[] = [];
  const apunte = (tarea: TareaId, red: Red, ok: boolean, detalle: string, enlace?: string) => {
    apuntes.push({ fecha: hoy, hora: new Date().toISOString(), tarea, red, ok, detalle: sinSecretos(detalle).slice(0, 400), enlace });
    console.log(`  ${ok ? "✓" : "✗"} ${TAREAS[tarea].nombre} · ${NOMBRE_RED[red]}: ${detalle}${enlace ? ` (${enlace})` : ""}`);
  };

  for (const { tarea, redes } of plan) {
    const c = prepararContenido(todos, tarea, hoy, lang);
    if (!c) {
      for (const r of redes) apunte(tarea, r, true, "Sin planes en esas fechas: no se publica");
      continue;
    }
    const { formato } = TAREAS[tarea];
    let video: string | undefined;
    let urls: string[] = [];
    try {
      if (formato === "video") {
        video = path.join(salida, `${tarea}-${hoy}-${lang}.mp4`);
        const t0 = Date.now();
        await grabarVideo(c.guion!, todos, BASE, video);
        console.log(`  vídeo: ${video} (${(fs.statSync(video).size / 1e6).toFixed(1)} MB en ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      } else if (!prueba) urls = await urlsImagenes(c);
    } catch (err) {
      for (const r of redes) apunte(tarea, r, false, `No se pudo preparar: ${(err as Error).message}`);
      continue;
    }
    if (prueba) {
      fs.writeFileSync(path.join(salida, `${tarea}-${hoy}-${lang}.txt`), `${c.titulo}\n\n${c.texto}\n\nImágenes: ${c.imagenes.length}\n`);
      console.log(`  ${tarea}: ${c.dentro.length} planes, ${c.imagenes.length} imágenes${video ? ", vídeo" : ""} → ${salida}`);
      continue;
    }
    for (const red of redes) {
      try {
        const m = conexiones.meta;
        if (red === "instagram" && m) {
          if (formato === "historias") apunte(tarea, red, true, `${await historiasInstagram(m, urls)} historias`);
          else if (formato === "carrusel") apunte(tarea, red, true, `Carrusel de ${urls.length} imágenes`, await carruselInstagram(m, urls, c.texto));
          else apunte(tarea, red, true, "Reel", await reelInstagram(m, video!, c.texto));
        } else if (red === "facebook" && m) {
          if (formato === "carrusel") apunte(tarea, red, true, `Publicación con ${urls.length} fotos`, await fotosFacebook(m, urls, c.texto));
          else if (formato === "video") apunte(tarea, red, true, "Vídeo", await videoFacebook(m, video!, c.texto));
        } else if (red === "youtube" && conexiones.youtube && video) {
          const { enlace, privacidad } = await subirShort(conexiones.youtube.refresh, video, c.titulo, c.texto, etiquetas(c.texto));
          apunte(tarea, red, true, privacidad === "public" ? "Short público" : `Short subido como «${privacidad}»: hazlo público en YouTube Studio`, enlace);
        } else if (red === "tiktok" && conexiones.tiktok && video) {
          await borradorTiktok(conexiones.tiktok, video);
          apunte(tarea, red, true, "En tus borradores de TikTok: ponle un sonido y publícalo desde la app");
        }
      } catch (err) {
        apunte(tarea, red, false, (err as Error).message);
      }
    }
  }
  if (!prueba) await apuntar(apuntes);
  if (apuntes.some((a) => !a.ok)) {
    console.error("Algo falló: mira /admin/redes");
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(sinSecretos(String((e as Error).stack ?? e)));
  process.exit(1);
});
