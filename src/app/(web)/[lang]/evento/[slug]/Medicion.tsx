"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { medir } from "@/lib/metricas/cliente";
import type { TipoMetrica } from "@/lib/metricas/modelo";
import { useIdioma } from "@/components/Idioma";

/** Cuenta la visita a la ficha (una vez por página abierta) */
export function VistaEvento({ slug }: { slug: string }) {
  useEffect(() => medir("vista", slug), [slug]);
  return null;
}

/** Un enlace normal que además cuenta el clic (cómo llegar, calendario, inscripción…) */
export function EnlaceMedido({ slug, tipo, ...props }: ComponentProps<"a"> & { slug: string; tipo: TipoMetrica }) {
  return <a {...props} onClick={() => medir(tipo, slug)} />;
}

/** Compartir: el menú del sistema en el móvil; si no lo hay, copia el enlace */
export function BotonCompartir({ slug, titulo, url }: { slug: string; titulo: string; url: string }) {
  const { t } = useIdioma();
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        medir("compartir", slug);
        try {
          if (navigator.share) await navigator.share({ title: titulo, url });
          else {
            await navigator.clipboard.writeText(url);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2500);
          }
        } catch {
          // compartir cancelado
        }
      }}
      className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 text-sm font-medium hover:border-[var(--tinta)]"
    >
      {copiado ? t.evento.enlaceCopiado : t.evento.compartir}
    </button>
  );
}

/**
 * «Imagen para historias»: la imagen vertical de /imagen/historia/<slug> para subirla a Instagram.
 * En el móvil abre el menú de compartir con el archivo (Instagram, Guardar imagen…); si no se puede, la descarga.
 * Si el navegador no deja compartir porque la imagen tardó (pide que sea justo tras el toque), queda lista para otro toque.
 */
export function BotonImagenHistoria({ slug }: { slug: string }) {
  const { t, lang } = useIdioma();
  const [estado, setEstado] = useState<"normal" | "preparando" | "lista">("normal");
  const [archivo, setArchivo] = useState<File | null>(null);
  const nombre = `altofalante-${slug}.jpg`;

  const entregar = async (f: File) => {
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f] });
        setEstado("normal");
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return setEstado("normal");
        if ((err as Error).name === "NotAllowedError") return setEstado("lista");
      }
    }
    const url = URL.createObjectURL(f);
    const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setEstado("normal");
  };

  return (
    <button
      type="button"
      title={t.evento.imagenAyuda}
      disabled={estado === "preparando"}
      onClick={async () => {
        if (archivo) return entregar(archivo);
        medir("compartir", slug);
        setEstado("preparando");
        try {
          const r = await fetch(`/imagen/historia/${encodeURIComponent(slug)}?lang=${lang}`);
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const f = new File([await r.blob()], nombre, { type: "image/jpeg" });
          setArchivo(f);
          await entregar(f);
        } catch {
          setEstado("normal");
        }
      }}
      className="rounded-full border border-[var(--linea)] bg-white px-4 py-2 text-sm font-medium hover:border-[var(--tinta)] disabled:opacity-60"
    >
      {estado === "preparando" ? t.evento.imagenPreparando : estado === "lista" ? t.evento.imagenLista : t.evento.imagenHistoria}
    </button>
  );
}
