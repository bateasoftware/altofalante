"use client";

import { useEffect } from "react";
import { medirOrganizador } from "@/lib/metricas/cliente";

/** Cuenta la visita a la página del organizador (sin cookies; ver src/lib/metricas) */
export function VistaOrganizador({ slug }: { slug: string }) {
  useEffect(() => medirOrganizador("vista", slug), [slug]);
  return null;
}

/** Enlace a la web o redes del organizador que cuenta el clic */
export function EnlaceOrganizador({ slug, href, children }: { slug: string; href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener nofollow"
      onClick={() => medirOrganizador("web", slug)}
      className="rounded-full border border-[var(--linea)] bg-white px-3 py-1.5 text-sm font-medium hover:border-[var(--tinta)]"
    >
      {children}
    </a>
  );
}
