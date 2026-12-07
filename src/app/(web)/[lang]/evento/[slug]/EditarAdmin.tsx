"use client";

import { useSyncExternalStore } from "react";
import { esAdminAqui, suscribirAdmin } from "@/lib/admin/en-este-navegador";

/**
 * Botón «Editar» flotante en la ficha, solo en el navegador de quien administra (marca que pone el panel).
 * Va a /admin/editar/<slug>, que comprueba la sesión. Siempre en castellano, como el panel.
 */
export default function EditarAdmin({ slug }: { slug: string }) {
  const admin = useSyncExternalStore(suscribirAdmin, esAdminAqui, () => false);
  if (!admin) return null;
  return (
    <a
      href={`/admin/editar/${encodeURIComponent(slug)}`}
      className="print:hidden fixed right-4 bottom-4 z-[900] rounded-full bg-[var(--tinta)] px-4 py-2.5 text-sm font-medium text-white shadow-lg hover:opacity-90"
    >
      ✏️ Editar
    </a>
  );
}
