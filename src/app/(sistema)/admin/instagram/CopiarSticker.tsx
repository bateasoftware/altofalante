"use client";

import { useState } from "react";

/**
 * Los dos datos del sticker «Enlace» de una historia: el texto que se ve y la dirección.
 * Se quedan marcados (✓) al copiarlos para saber por qué historia vas.
 */
export default function CopiarSticker({ texto, url }: { texto: string; url: string }) {
  const [hecho, setHecho] = useState({ texto: false, url: false });
  const copiar = async (que: "texto" | "url") => {
    await navigator.clipboard.writeText(que === "texto" ? texto : url);
    setHecho((h) => ({ ...h, [que]: true }));
  };
  const boton = (activo: boolean) =>
    `shrink-0 rounded-full px-3 py-1.5 ${activo ? "border border-[var(--linea)] bg-[var(--arena)]" : "bg-[var(--tinta)] text-white"}`;
  return (
    <span className="flex shrink-0 gap-2">
      <button type="button" onClick={() => copiar("texto")} className={boton(hecho.texto)} title={texto}>
        {hecho.texto ? "✓ Texto" : "Copiar texto"}
      </button>
      <button type="button" onClick={() => copiar("url")} className={boton(hecho.url)} title={url}>
        {hecho.url ? "✓ Enlace" : "Copiar enlace"}
      </button>
    </span>
  );
}
