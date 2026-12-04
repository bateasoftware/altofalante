"use client";

import { useEffect, useState } from "react";

type Imagen = { url: string; nombre: string };
type Preparadas = { ficheros: File[]; urls: string[] };

/**
 * Vista previa del carrusel, texto editable y botones.
 *
 * iPhone: Safari no deja descargar varias imágenes seguidas y lo que descarga va a Archivos, no a Fotos.
 * Lo que sí funciona es el menú Compartir con todas las imágenes: trae «Guardar N imágenes» (a Fotos) e Instagram.
 * Pero Safari solo abre ese menú si se llama justo al pulsar: por eso las imágenes se preparan antes, al abrir la página.
 */
export default function Publicar({ imagenes, texto: inicial, historia = false }: { imagenes: Imagen[]; texto: string; historia?: boolean }) {
  const [texto, setTexto] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [listas, setListas] = useState<Preparadas | null>(null);
  const [fallo, setFallo] = useState(false);
  const clave = imagenes.map((i) => i.url).join("|");

  useEffect(() => {
    let cancelado = false;
    const creadas: string[] = [];
    Promise.all(
      imagenes.map(async (i) => {
        const r = await fetch(i.url);
        if (!r.ok) throw new Error(String(r.status));
        return new File([await r.blob()], i.nombre, { type: "image/png" });
      }),
    )
      .then((ficheros) => {
        if (cancelado) return;
        const urls = ficheros.map((f) => URL.createObjectURL(f));
        creadas.push(...urls);
        setListas({ ficheros, urls });
      })
      .catch(() => !cancelado && setFallo(true));
    return () => {
      cancelado = true;
      creadas.forEach((u) => URL.revokeObjectURL(u));
    };
    // `clave` resume `imagenes`: solo se vuelve a preparar si cambian las imágenes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const avisar = (t: string) => {
    setAviso(t);
    setTimeout(() => setAviso(""), 5000);
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      avisar("Texto copiado");
    } catch {
      avisar("No se pudo copiar: selecciónalo a mano");
    }
  };
  const puedeCompartir = !!listas && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: listas.ficheros });

  /** Menú Compartir con todas las imágenes. Sin esperas antes de abrirlo: si no, Safari lo bloquea. */
  const compartir = () => {
    if (!listas) return;
    navigator.clipboard?.writeText(texto).catch(() => {});
    navigator
      .share({ files: listas.ficheros })
      .then(() => avisar("Hecho. El texto está copiado: pégalo en Instagram"))
      .catch((e: Error) => {
        if (e.name !== "AbortError") avisar("No se pudo abrir el menú. Mantén pulsada cada imagen y elige «Añadir a Fotos».");
      });
  };

  const descargar = async () => {
    if (!listas) return;
    for (const [n, f] of listas.ficheros.entries()) {
      const a = document.createElement("a");
      a.href = listas.urls[n];
      a.download = f.name;
      a.click();
      await new Promise((r) => setTimeout(r, 300)); // algunos navegadores bloquean descargas seguidas
    }
    avisar(`${listas.ficheros.length} imágenes descargadas`);
  };

  const boton = "rounded-full px-4 py-2 text-sm font-medium disabled:opacity-60";
  const n = imagenes.length;
  return (
    <section className="mt-6">
      <div className="sin-barra -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {imagenes.map((i, k) => (
          // Mantener pulsada una imagen en el iPhone también deja «Añadir a Fotos»
          // eslint-disable-next-line @next/next/no-img-element -- imágenes generadas, sin optimizar
          <img
            key={i.url}
            src={listas?.urls[k] ?? i.url}
            alt={`Diapositiva ${k + 1}`}
            width={historia ? 180 : 216}
            height={historia ? 320 : 270}
            className={`${historia ? "h-[320px] w-[180px]" : "h-[270px] w-[216px]"} shrink-0 rounded-xl border border-[var(--linea)] bg-[var(--arena)] object-cover`}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {puedeCompartir ? (
          <button type="button" onClick={compartir} className={`${boton} bg-[var(--tinta)] text-white`}>
            📲 Guardar en Fotos o compartir ({n})
          </button>
        ) : (
          <button type="button" onClick={descargar} disabled={!listas} className={`${boton} bg-[var(--tinta)] text-white`}>
            ⬇️ Descargar las {n} imágenes
          </button>
        )}
        <button type="button" onClick={copiar} className={`${boton} border border-[var(--linea)] bg-white`}>
          📋 {historia ? "Copiar enlaces" : "Copiar texto"}
        </button>
        {!listas && !fallo && <span className="text-sm text-[var(--gris)]">Preparando las imágenes…</span>}
        {fallo && <span className="text-sm text-red-700">No se pudieron preparar las imágenes. Recarga la página.</span>}
        {aviso && (
          <span role="status" className="text-sm text-[var(--gris)]">
            {aviso}
          </span>
        )}
      </div>
      {historia ? (
        <p className="mt-2 text-xs text-[var(--gris)]">
          Guárdalas en Fotos. En Instagram, nueva historia con la primera; en cada una: stickers → «Enlace», pega la dirección («Copiar enlace» en la lista de abajo,
          con el mismo número que la historia) y en «Personalizar texto del sticker» pega el texto («Copiar texto»). Pon el sticker en el hueco bajo «Toca el enlace».
        </p>
      ) : puedeCompartir && (
        <p className="mt-2 text-xs text-[var(--gris)]">
          En el iPhone, en el menú elige «Guardar {n} imágenes»: van a Fotos en orden. Luego, en Instagram, nueva publicación, selecciona varias y pega el texto (ya está
          copiado). También puedes elegir Instagram directamente en el menú.
        </p>
      )}

      <label className="mt-4 block">
        <span className="text-sm font-medium">{historia ? "Enlace de cada historia" : "Texto de la publicación"}</span>
        <span className="block text-xs text-[var(--gris)]">
          {historia
            ? "Llevan la marca ?de=ig-historia: así Estadísticas cuenta cuántas visitas traen las historias."
            : `Puedes retocarlo antes de copiarlo. Instagram admite hasta 2.200 caracteres (${texto.length} ahora).`}
        </span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={14} className="mt-1 w-full rounded-xl border border-[var(--linea)] bg-white px-3 py-2 font-mono text-[13px]" />
      </label>
    </section>
  );
}
