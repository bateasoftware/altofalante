// CSV para Excel, LibreOffice y Google Sheets: separado por «;» (Excel en español), con BOM para las tildes.
// Un texto que empiece por = + - @ lo interpretaría Excel como fórmula: se antepone un apóstrofo.
export const celda = (v: string | number) => (typeof v === "number" ? String(v) : `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`);

export const csv = (filas: (string | number)[][]) => "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n") + "\r\n";

/** Respuesta de descarga, privada y fuera de los buscadores */
export function respuestaCsv(contenido: string, nombre: string): Response {
  return new Response(contenido, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre.replace(/[^a-z0-9._-]/gi, "-")}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
