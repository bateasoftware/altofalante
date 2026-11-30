"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useIdioma } from "./Idioma";
import { OpcionesTema } from "./Tema";

export type Seccion = { href: string; nombre: string; icono: string };

/** Menú de secciones para pantallas estrechas: un botón a la derecha que despliega Exposiciones, Concellos, Inscripciones… */
export default function MenuSecciones({ secciones }: { secciones: Seccion[] }) {
  const { t } = useIdioma();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div ref={caja} className="relative md:hidden">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-controls="menu-secciones"
        aria-label={t.nav.menu}
        title={t.nav.menu}
        className={`grid h-9 w-9 place-items-center rounded-lg ${abierto ? "bg-[var(--arena)]" : "hover:bg-[var(--arena)]"}`}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {abierto && (
        <nav
          id="menu-secciones"
          aria-label={t.nav.menu}
          className="absolute top-full right-0 z-[1100] mt-2 w-60 overflow-hidden rounded-2xl border border-[var(--linea)] bg-white py-1 shadow-lg"
        >
          {secciones.map((s) => (
            <Link key={s.href} href={s.href} onClick={() => setAbierto(false)} className="flex items-center gap-3 px-4 py-3 text-[15px] hover:bg-[var(--arena)]">
              <span aria-hidden>{s.icono}</span>
              {s.nombre}
            </Link>
          ))}
          <OpcionesTema />
        </nav>
      )}
    </div>
  );
}
