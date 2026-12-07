import Link from "next/link";

export type Atajo = { href: string; icono: string; titulo: string; sub: string };

/**
 * Accesos a las páginas de planes (cerca de ti, finde, con niños, inscripciones). Son enlaces normales,
 * con texto, para que los buscadores los sigan; el subtítulo lleva la zona («Qué hacer en Vigo»).
 */
export default function Atajos({ items, etiqueta }: { items: Atajo[]; etiqueta: string }) {
  return (
    <nav aria-label={etiqueta} className={`grid grid-cols-2 gap-2 sm:gap-3 [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1 ${items.length > 3 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
      {items.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="group/atajo flex min-w-0 items-start gap-2.5 rounded-2xl border border-[var(--linea)] bg-white p-3 transition hover:-translate-y-0.5 hover:border-[var(--tinta)] hover:shadow-sm"
        >
          <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--arena)] text-lg">
            {a.icono}
          </span>
          <span className="min-w-0">
            <span className="block font-medium leading-tight text-[var(--tinta)] group-hover/atajo:text-[var(--mar)]">{a.titulo}</span>
            <span className="mt-0.5 block text-xs leading-snug text-[var(--gris)]">{a.sub}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
