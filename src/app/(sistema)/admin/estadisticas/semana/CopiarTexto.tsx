"use client";

import { useState } from "react";

/** Copia un texto al portapapeles */
export default function CopiarTexto({ texto }: { texto: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setHecho(true);
        setTimeout(() => setHecho(false), 2000);
      }}
      className="rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-white"
    >
      {hecho ? "✓ Copiado" : "Copiar resumen"}
    </button>
  );
}
