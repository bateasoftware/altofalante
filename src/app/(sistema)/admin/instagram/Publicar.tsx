"use client";

import { useState } from "react";

type Imagen = { url: string; nombre: string };

async function comoFicheros(imagenes: Imagen[]): Promise<File[]> {
  return Promise.all(
    imagenes.map(async (i) => {
      const r = await fetch(i.url);
      return new File([await r.blob()], i.nombre, { type: "image/png" });
    }),
  );
}

/** Vista previa del carrusel, texto editable y botones: copiar, descargar y (en el móvil) compartir con Instagram */
export default function Publicar({ imagenes, texto: inicial }: { imagenes: Imagen[]; texto: string }) {
  const [texto, setTexto] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const avisar = (t: string) => {
    setAviso(t);
    setTimeout(() => setAviso(""), 4000);
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      avisar("Texto copiado");
    } catch {
      avisar("No se pudo copiar: selecciónalo a mano");
    }
  };
  const descargar = async () => {
    setOcupado(true);
    try {
      for (const f of await comoFicheros(imagenes)) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        await new Promise((r) => setTimeout(r, 300)); // algunos navegadores bloquean descargas seguidas
      }
      avisar(`${imagenes.length} imágenes descargadas`);
    } catch {
      avisar("No se pudieron descargar. Prueba una a una.");
    } finally {
      setOcupado(false);
    }
  };
  const compartir = async () => {
    setOcupado(true);
    try {
      await navigator.clipboard.writeText(texto).catch(() => {});
      const files = await comoFicheros(imagenes);
      if (!navigator.canShare?.({ files })) {
        avisar("Este navegador no puede compartir imágenes: descárgalas");
        return;
      }
      await navigator.share({ files });
      avisar("Texto copiado: pégalo en Instagram");
    } catch {
      // compartir cancelado
    } finally {
      setOcupado(false);
    }
  };

  const boton = "rounded-full px-4 py-2 text-sm font-medium disabled:opacity-60";
  return (
    <section className="mt-6">
      <div className="sin-barra -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {imagenes.map((i, n) => (
          <a key={i.url} href={i.url} download={i.nombre} className="shrink-0" title={`Descargar ${n + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- imágenes generadas, sin optimizar */}
            <img src={i.url} alt={`Diapositiva ${n + 1}`} width={216} height={270} loading="lazy" className="h-[270px] w-[216px] rounded-xl border border-[var(--linea)] bg-[var(--arena)] object-cover" />
          </a>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={compartir} disabled={ocupado} className={`${boton} bg-[var(--tinta)] text-white`}>
          📤 Compartir (móvil)
        </button>
        <button type="button" onClick={descargar} disabled={ocupado} className={`${boton} border border-[var(--linea)] bg-white`}>
          ⬇️ Descargar las {imagenes.length} imágenes
        </button>
        <button type="button" onClick={copiar} className={`${boton} border border-[var(--linea)] bg-white`}>
          📋 Copiar texto
        </button>
        {aviso && (
          <span role="status" className="self-center text-sm text-[var(--gris)]">
            {aviso}
          </span>
        )}
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-medium">Texto de la publicación</span>
        <span className="block text-xs text-[var(--gris)]">Puedes retocarlo antes de copiarlo. Instagram admite hasta 2.200 caracteres ({texto.length} ahora).</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={14} className="mt-1 w-full rounded-xl border border-[var(--linea)] bg-white px-3 py-2 font-mono text-[13px]" />
      </label>
    </section>
  );
}
