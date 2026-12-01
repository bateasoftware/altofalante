"use client";

import { useState } from "react";

/** Copia una dirección completa: `ruta` con el dominio actual, o `url` tal cual */
export default function CopiarEnlace({ ruta, url }: { ruta?: string; url?: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(url ?? `${location.origin}${ruta}`);
        setHecho(true);
        setTimeout(() => setHecho(false), 2000);
      }}
      className="shrink-0 rounded-full bg-[var(--tinta)] px-3 py-1 text-white"
    >
      {hecho ? "✓ Copiado" : "Copiar enlace"}
    </button>
  );
}
