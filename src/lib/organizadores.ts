// Fichas opcionales de organizadores (data/organizadores.json): web, redes y logo para su página pública.
// El resto (nombre y eventos) sale de los eventos publicados (`organizadores()` en eventos.ts).
import { z } from "zod";
import datos from "../../data/organizadores.json";

const urlWeb = z.url({ protocol: /^https?$/ });
export const FichaOrganizador = z.object({
  nombre: z.string().trim().min(1).max(120).optional(),
  web: urlWeb.optional(),
  /** Usuario de Instagram, sin @ */
  instagram: z
    .string()
    .regex(/^@?[A-Za-z0-9._]{1,30}$/)
    .transform((v) => v.replace(/^@/, ""))
    .optional(),
  facebook: urlWeb.optional(),
  /** https://… o una ruta de /public (/organizadores/logo.png) */
  logo: z
    .string()
    .regex(/^(https:\/\/|\/(?!\/))\S+$/)
    .optional(),
});
export type FichaOrganizador = z.infer<typeof FichaOrganizador>;

/** Las fichas válidas por slug (las claves que empiezan por «_» son comentarios) */
export function leerFichas(json: Record<string, unknown>): Map<string, FichaOrganizador> {
  const m = new Map<string, FichaOrganizador>();
  for (const [slug, v] of Object.entries(json)) {
    if (slug.startsWith("_")) continue;
    const r = FichaOrganizador.safeParse(v);
    if (r.success) m.set(slug, r.data);
    else console.warn(`[organizadores] ficha no válida: ${slug}`);
  }
  return m;
}

const FICHAS = leerFichas(datos as Record<string, unknown>);

export const fichaOrganizador = (slug: string) => FICHAS.get(slug);
export const slugsConFicha = () => [...FICHAS.keys()];

/** Enlaces públicos de un organizador (web y redes), en orden */
export function enlacesOrganizador(f: FichaOrganizador | undefined): { tipo: "web" | "instagram" | "facebook"; url: string }[] {
  if (!f) return [];
  return [
    f.web && { tipo: "web" as const, url: f.web },
    f.instagram && { tipo: "instagram" as const, url: `https://www.instagram.com/${f.instagram}/` },
    f.facebook && { tipo: "facebook" as const, url: f.facebook },
  ].filter((x) => !!x);
}

/** ¿Tiene ficha propia? (La página existe también si tiene eventos publicados: `organizadores()` en eventos.ts) */
export const tieneFicha = (slug: string) => FICHAS.has(slug);
