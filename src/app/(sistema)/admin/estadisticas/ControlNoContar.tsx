"use client";

import { useSyncExternalStore } from "react";
import { CLAVE_NO_CONTAR, EVENTO_NO_CONTAR, fijarNoContar, noContar } from "@/lib/metricas/sin-contar";

function suscribir(cb: () => void) {
  window.addEventListener(EVENTO_NO_CONTAR, cb);
  window.addEventListener("storage", (e) => e.key === CLAVE_NO_CONTAR && cb());
  return () => window.removeEventListener(EVENTO_NO_CONTAR, cb);
}

/** Interruptor de «no contar mis visitas» en este dispositivo, con cómo hacerlo en los demás */
export default function ControlNoContar() {
  const apagado = useSyncExternalStore(suscribir, noContar, () => false);
  return (
    <section className="mt-8 rounded-2xl border border-[var(--linea)] bg-white p-4 text-sm">
      <h2 className="font-display text-lg">Tus propias visitas</h2>
      <p className="mt-1 text-[var(--gris)]">
        Este dispositivo{" "}
        <strong className={apagado ? "text-emerald-700" : "text-[var(--tinta)]"}>{apagado ? "no cuenta" : "sí cuenta"}</strong> en las estadísticas (ni en Vercel Analytics ni en
        las propias). Se activa solo al abrir el panel.
      </p>
      <button type="button" onClick={() => fijarNoContar(!apagado)} className="mt-3 rounded-full border border-[var(--linea)] px-4 py-1.5 font-medium hover:border-[var(--tinta)]">
        {apagado ? "Volver a contar este dispositivo" : "No contar este dispositivo"}
      </button>
      <p className="mt-3 text-xs text-[var(--gris)]">
        En otros móviles u ordenadores (o en otro navegador), abre una vez <span className="font-mono">altofalante.es/?no-contar=1</span>; con <span className="font-mono">=0</span> vuelve a contar. Solo
        afecta a las visitas de ahora en adelante: las que ya están en Vercel no se pueden quitar.
      </p>
    </section>
  );
}
