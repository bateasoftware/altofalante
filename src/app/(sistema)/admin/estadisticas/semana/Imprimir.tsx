"use client";

/** Imprimir la página (o guardarla como PDF desde el diálogo de impresión) */
export default function Imprimir() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full bg-[var(--tinta)] px-3 py-1 font-medium text-white">
      🖨️ Imprimir o PDF
    </button>
  );
}
