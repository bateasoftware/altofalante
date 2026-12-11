"use client";

import { useEffect, useRef, useState } from "react";
import { ALTO_VIDEO, ANCHO_VIDEO, dibujarFotograma, duracionTotal, FPS_VIDEO, type GuionVideo, type Imagenes } from "@/lib/video-animacion";

const FAMILIA = "Space Grotesk Variable";

/** El primer formato de vídeo que sabe grabar este navegador: MP4 (lo que piden Instagram y TikTok) si puede */
function formato(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const mime of ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"])
    if (MediaRecorder.isTypeSupported(mime)) return { mime, ext: mime.startsWith("video/mp4") ? "mp4" : "webm" };
  return null;
}

/**
 * Vídeo vertical animado (1080×1920) para TikTok, Reels y Shorts: se ve en bucle aquí y «Grabar» lo graba en tiempo real
 * (dura lo que dura el vídeo) con MediaRecorder. Sin música: en TikTok e Instagram se pone un sonido de los que están de moda.
 */
export default function Video({ guion, nombre }: { guion: GuionVideo; nombre: string }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  // El guion para el que ya están cargados fuentes y carteles (si cambia el guion, hay que volver a cargar)
  const [listoPara, setListoPara] = useState("");
  const [grabando, setGrabando] = useState(0);
  const [grabado, setVideo] = useState<{ url: string; fichero: File; clave: string } | null>(null);
  const [aviso, setAviso] = useState("");
  const imagenes = useRef<Imagenes>(new Map());
  const grabar = useRef(false);
  const total = duracionTotal(guion);
  const clave = JSON.stringify(guion);
  const listo = listoPara === clave;
  const video = grabado?.clave === clave ? grabado : null;

  // Fuentes y carteles, antes de pintar nada
  useEffect(() => {
    let cancelado = false;
    const urls = [...new Set(guion.planes.map((p) => p.cartel).filter((u): u is string => !!u))];
    Promise.all([
      document.fonts.load(`700 100px "${FAMILIA}"`),
      document.fonts.load(`600 100px "${FAMILIA}"`),
      ...urls.map(async (u) => {
        const img = new Image();
        img.src = u;
        try {
          await img.decode();
          imagenes.current.set(u, img);
        } catch {
          // Sin cartel: va el color de la categoría
        }
      }),
    ]).then(() => !cancelado && setListoPara(clave));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` resume el guion
  }, [clave]);

  // Vista previa en bucle (se para mientras se graba: entonces manda la grabación)
  useEffect(() => {
    if (!listo) return;
    const ctx = lienzo.current?.getContext("2d");
    if (!ctx) return;
    let id = 0;
    const inicio = performance.now();
    const pintar = (ahora: number) => {
      if (!grabar.current) dibujarFotograma(ctx, FAMILIA, guion, ((ahora - inicio) / 1000) % total, imagenes.current);
      id = requestAnimationFrame(pintar);
    };
    id = requestAnimationFrame(pintar);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `clave` resume el guion
  }, [listo, clave, total]);

  /**
   * Rápido y sin saltos: cada fotograma se pinta en un lienzo aparte y se codifica en H.264 con WebCodecs (mediabunny lo
   * mete en un MP4). Tarda menos que el propio vídeo y no depende de que la pestaña esté delante. Devuelve false si este
   * navegador no sabe codificar H.264 (entonces se graba en tiempo real con MediaRecorder).
   */
  async function grabarRapido(): Promise<boolean> {
    const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, canEncodeVideo } = await import("mediabunny");
    if (typeof VideoEncoder === "undefined" || !(await canEncodeVideo("avc", { width: ANCHO_VIDEO, height: ALTO_VIDEO, quality: QUALITY_HIGH }))) return false;
    const canvas = document.createElement("canvas");
    canvas.width = ANCHO_VIDEO;
    canvas.height = ALTO_VIDEO;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const salida = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    const fuenteVideo = new CanvasSource(canvas, { codec: "avc", bitrate: QUALITY_HIGH, keyFrameInterval: 2 });
    salida.addVideoTrack(fuenteVideo, { frameRate: FPS_VIDEO });
    await salida.start();
    const fotogramas = Math.round(total * FPS_VIDEO);
    for (let i = 0; i < fotogramas; i++) {
      dibujarFotograma(ctx, FAMILIA, guion, i / FPS_VIDEO, imagenes.current);
      await fuenteVideo.add(i / FPS_VIDEO, 1 / FPS_VIDEO);
      if (i % 15 === 0) setGrabando(Math.max(0.01, i / fotogramas));
    }
    await salida.finalize();
    const blob = new Blob([salida.target.buffer!], { type: "video/mp4" });
    const fichero = new File([blob], `${nombre}.mp4`, { type: "video/mp4" });
    setVideo({ url: URL.createObjectURL(blob), fichero, clave });
    setGrabando(0);
    return true;
  }

  async function grabarVideo() {
    setAviso("");
    setVideo(null);
    setGrabando(0.01);
    try {
      if (await grabarRapido()) return;
    } catch (err) {
      console.error("[video] WebCodecs falló, se graba en tiempo real:", err);
    }
    setGrabando(0);
    await grabarEnTiempoReal();
  }

  async function grabarEnTiempoReal() {
    const f = formato();
    const canvas = lienzo.current;
    const ctx = canvas?.getContext("2d");
    if (!f || !canvas || !ctx) return setAviso("Este navegador no sabe grabar vídeo. Prueba con Chrome o Safari actualizados.");
    setAviso("");
    setVideo(null);
    grabar.current = true;
    const flujo = canvas.captureStream(FPS_VIDEO);
    const rec = new MediaRecorder(flujo, { mimeType: f.mime, videoBitsPerSecond: 6_000_000 });
    const trozos: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && trozos.push(e.data);
    const terminado = new Promise<void>((ok) => (rec.onstop = () => ok()));
    dibujarFotograma(ctx, FAMILIA, guion, 0, imagenes.current);
    rec.start(250);
    const inicio = performance.now();
    // Si la pestaña se va a segundo plano, el navegador casi deja de pintar y el vídeo saldría a saltos: se cancela
    let oculta = document.hidden;
    const alOcultar = () => {
      if (document.hidden) oculta = true;
    };
    document.addEventListener("visibilitychange", alOcultar);
    await new Promise<void>((ok) => {
      const paso = (ahora: number) => {
        const t = (ahora - inicio) / 1000;
        dibujarFotograma(ctx, FAMILIA, guion, Math.min(t, total), imagenes.current);
        setGrabando(Math.min(1, t / total));
        if (t < total + 0.2 && !oculta) requestAnimationFrame(paso);
        else ok();
      };
      if (oculta) ok();
      else requestAnimationFrame(paso);
    });
    document.removeEventListener("visibilitychange", alOcultar);
    rec.stop();
    await terminado;
    flujo.getTracks().forEach((tr) => tr.stop());
    grabar.current = false;
    setGrabando(0);
    if (oculta) return setAviso("Grabación cancelada: la pestaña pasó a segundo plano. Vuelve a grabar y déjala delante hasta que acabe.");
    const blob = new Blob(trozos, { type: f.mime.split(";")[0] });
    const fichero = new File([blob], `${nombre}.${f.ext}`, { type: blob.type });
    setVideo({ url: URL.createObjectURL(blob), fichero, clave });
    if (f.ext === "webm") setAviso("Este navegador graba en WebM: TikTok lo acepta; para Instagram, mejor grabarlo desde Safari o un Chrome reciente (MP4).");
  }

  return (
    <div className="flex flex-wrap items-start gap-4">
      <canvas
        ref={lienzo}
        width={ANCHO_VIDEO}
        height={ALTO_VIDEO}
        className="h-[384px] w-[216px] shrink-0 rounded-xl border border-[var(--linea)] bg-[var(--arena)]"
        aria-label="Vista previa del vídeo"
      />
      <div className="min-w-0 flex-1 basis-56 text-sm">
        <p className="text-[var(--gris)]">
          Vertical 1080×1920, {Math.round(total)} segundos, sin música (ponle un sonido de los que están de moda al subirlo: TikTok e Instagram lo premian). Sirve tal
          cual para TikTok, Reels y Shorts de YouTube.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!listo || grabando > 0}
            onClick={grabarVideo}
            className="rounded-full bg-[var(--tinta)] px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {grabando > 0 ? `Grabando… ${Math.round(grabando * 100)} %` : listo ? "🎬 Grabar vídeo" : "Preparando…"}
          </button>
          {video && (
            <>
              <a href={video.url} download={video.fichero.name} className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 font-medium hover:border-[var(--tinta)]">
                ⬇️ Descargar
              </a>
              {typeof navigator !== "undefined" && "canShare" in navigator && navigator.canShare?.({ files: [video.fichero] }) && (
                <button
                  type="button"
                  onClick={() => navigator.share({ files: [video.fichero] }).catch(() => {})}
                  className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 font-medium hover:border-[var(--tinta)]"
                >
                  📲 Guardar o compartir
                </button>
              )}
            </>
          )}
        </div>
        {grabando > 0 && <p className="mt-2 text-xs text-[var(--gris)]">Unos segundos. Si tu navegador no sabe hacerlo rápido, se graba en tiempo real: entonces deja esta pestaña delante hasta que acabe.</p>}
        {aviso && <p className="mt-2 text-xs text-amber-800">{aviso}</p>}
      </div>
    </div>
  );
}
