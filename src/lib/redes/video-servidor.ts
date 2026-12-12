// Vídeos de las publicaciones automáticas, fuera del navegador (GitHub Actions): el mismo dibujo que Video.tsx
// (src/lib/video-animacion.ts) en un canvas de Node (@napi-rs/canvas) y ffmpeg para el MP4 (H.264, 30 fps).
// Solo para scripts: no se importa desde la web.
import { spawn } from "node:child_process";
import path from "node:path";
import sharp from "sharp";
import { descargarCartel } from "../og-cartel";
import type { Evento } from "../tipos";
import { ALTO_VIDEO, ANCHO_VIDEO, FPS_VIDEO, dibujarFotograma, duracionTotal, type GuionVideo, type Imagenes } from "../video-animacion";

const FAMILIA = "Space Grotesk Variable";

/** Genera el MP4 en `salida`. `base`: dirección de la web, para los carteles con ruta relativa */
export async function grabarVideo(guion: GuionVideo, todos: Evento[], base: string, salida: string): Promise<void> {
  const { createCanvas, GlobalFonts, loadImage } = await import("@napi-rs/canvas");
  for (const peso of [600, 700]) GlobalFonts.registerFromPath(path.join(process.cwd(), "marca", "fuentes", `space-grotesk-${peso}.woff`), FAMILIA);

  // Carteles: la clave es la que pone planParaVideo (/admin/instagram/cartel?slug=…)
  const imagenes: Imagenes = new Map();
  for (const p of guion.planes) {
    if (!p.cartel || imagenes.has(p.cartel)) continue;
    const slug = new URL(p.cartel, base).searchParams.get("slug");
    const e = todos.find((x) => x.slug === slug);
    const original = e ? await descargarCartel(e, base) : null;
    if (!original) continue;
    const jpeg = await sharp(original).resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    imagenes.set(p.cartel, (await loadImage(jpeg)) as unknown as HTMLImageElement);
  }

  const canvas = createCanvas(ANCHO_VIDEO, ALTO_VIDEO);
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  const ffmpeg = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${ANCHO_VIDEO}x${ALTO_VIDEO}`, "-r", String(FPS_VIDEO), "-i", "-",
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", salida],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const termina = new Promise<void>((ok, mal) => {
    ffmpeg.on("error", mal);
    ffmpeg.on("close", (c) => (c === 0 ? ok() : mal(new Error(`ffmpeg terminó con código ${c}`))));
  });
  const fotogramas = Math.round(duracionTotal(guion) * FPS_VIDEO);
  for (let i = 0; i < fotogramas; i++) {
    dibujarFotograma(ctx, FAMILIA, guion, i / FPS_VIDEO, imagenes);
    const datos = (ctx as unknown as { getImageData: (x: number, y: number, w: number, h: number) => { data: Uint8ClampedArray } }).getImageData(0, 0, ANCHO_VIDEO, ALTO_VIDEO).data;
    if (!ffmpeg.stdin.write(Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength))) await new Promise((r) => ffmpeg.stdin.once("drain", r));
  }
  ffmpeg.stdin.end();
  await termina;
}
