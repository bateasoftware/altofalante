"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { marcarAdmin } from "@/lib/admin/en-este-navegador";
import { noContarPorDefecto } from "@/lib/metricas/sin-contar";
import { salir } from "./acciones";

const SECCIONES: [href: string, icono: string, nombre: string][] = [
  ["/admin", "📥", "Pendientes"],
  ["/admin/publicados", "✅", "Publicados"],
  ["/admin/estadisticas", "📊", "Estadísticas"],
  ["/admin/instagram", "📸", "Instagram"],
  ["/admin/redes", "🤖", "Redes"],
  ["/admin/lugares", "📍", "Lugares"],
  ["/admin/contactos", "🤝", "Contactos"],
  ["/admin/cobertura", "🗂️", "Cobertura"],
  ["/admin/manual", "❓", "Manual"],
];

/** Barra de secciones del panel: una fila que se desliza en el móvil, con la sección actual marcada */
export default function NavAdmin() {
  const ruta = usePathname();
  const actual = useRef<HTMLAnchorElement>(null);
  // En el móvil la fila se desliza: la sección actual tiene que quedar a la vista
  useEffect(() => {
    // Entre llaves: en Chrome reciente scrollIntoView devuelve una promesa, y useEffect solo admite devolver una función
    actual.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [ruta]);
  // Quien abre el panel es de casa: este dispositivo deja de contar en las estadísticas
  useEffect(() => {
    if (!ruta.startsWith("/admin/entrar")) noContarPorDefecto();
    // Y la ficha de cada evento le enseña «Editar»; en la pantalla de entrar (también al salir) se quita
    marcarAdmin(!ruta.startsWith("/admin/entrar"));
  }, [ruta]);
  if (ruta.startsWith("/admin/entrar")) return null;
  // «Pendientes» también cubre la ficha de un pendiente (/admin/<id>) y la pantalla de «publicado»
  const activa = SECCIONES.slice(1).find(([href]) => ruta === href || ruta.startsWith(`${href}/`))?.[0] ?? "/admin";
  return (
    <nav aria-label="Secciones del panel" className="sin-barra -mx-4 mb-5 flex items-center gap-1.5 overflow-x-auto border-b border-[var(--linea)] px-4 pb-3">
      {SECCIONES.map(([href, icono, nombre]) => (
        <Link
          key={href}
          href={href}
          ref={href === activa ? actual : undefined}
          aria-current={href === activa ? "page" : undefined}
          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${
            href === activa ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linea)] bg-white hover:border-[var(--tinta)]"
          }`}
        >
          <span aria-hidden>{icono}</span>
          {nombre}
        </Link>
      ))}
      <form action={salir} className="ml-auto shrink-0">
        <button className="rounded-full px-3 py-1.5 text-sm whitespace-nowrap text-[var(--gris)] hover:underline">Salir</button>
      </form>
    </nav>
  );
}
