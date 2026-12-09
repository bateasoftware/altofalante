// Webs en WordPress con The Events Calendar (IFEVI…): su API (/wp-json/tribe/events/v1/events) da fecha, recinto,
// precio e imagen de cada evento. Si el recinto no trae coordenadas, se usa el `lugar` fijo de la fuente.
// Nunca se copia la descripción.
import { fechaHoraGalicia } from "../fechas";
import type { Fuente } from "../fuentes";
import type { EventoBorrador, Lugar } from "../tipos";
import { enZona } from "../zona";
import { categoriasDe, descargar, IMPORTADORES, idiomaDe, resumenPropio, slugDe, type Candidato } from "./importadores";
import { ubicar } from "./ubicar";
import { textoPlano } from "./wordpress";

const PAUSA_MS = 1000;
const MAX_PAGINAS = 10;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type EventoTribe = {
  id: number;
  title: string;
  url: string;
  start_date: string;
  end_date?: string;
  all_day?: boolean;
  cost?: string;
  image?: { url?: string } | false;
  venue?: { venue?: string; address?: string; city?: string; geo_lat?: number | string | null; geo_lng?: number | string | null } | unknown[];
  categories?: { name: string }[];
};

export function candidatoTribe(e: EventoTribe, fuente: Fuente, recibido = fechaHoraGalicia()): Candidato | null {
  const titulo = textoPlano(e.title);
  const dia = e.start_date.slice(0, 10);
  const finDia = e.end_date?.slice(0, 10);
  const hora = e.all_day ? undefined : e.start_date.slice(11, 16);
  const horaFin = e.all_day ? undefined : e.end_date?.slice(11, 16);
  const inicio = hora ? `${dia}T${hora}` : dia;
  const fin = finDia && finDia > dia ? `${finDia}${horaFin ? `T${horaFin}` : ""}` : hora && horaFin && horaFin > hora ? `${dia}T${horaFin}` : undefined;

  const v = Array.isArray(e.venue) ? undefined : e.venue;
  const lat = Number(v?.geo_lat);
  const lng = Number(v?.geo_lng);
  const u = ubicar(`${v?.venue ?? ""} - ${v?.city ?? fuente.concello}`) ?? ubicar(fuente.concello);
  const concello = u?.concello ?? v?.city ?? fuente.concello;
  if (!enZona(concello) && !fuente.extra) return null;
  const lugar: Lugar =
    lat && lng
      ? { nombre: v?.venue ?? fuente.nombre, ...(v?.address ? { direccion: v.address } : {}), lat, lng }
      : fuente.lugar
        ? { ...fuente.lugar }
        : u?.lugar ?? { nombre: v?.venue ?? fuente.nombre, lat: 0, lng: 0 };
  if (!lugar.lat || !lugar.lng) return null;

  const cats = categoriasDe(titulo, (e.categories ?? []).map((c) => c.name).join(" "));
  const idioma = idiomaDe(titulo);
  const inferido = ["resumen", "categorías"];
  if (!hora) inferido.push("hora: la fuente no la da");
  if (lugar.aprox) inferido.push("coordenadas");
  const precio = textoPlano(e.cost ?? "");
  const evento: EventoBorrador = {
    slug: slugDe(titulo, inicio),
    titulo,
    ...(idioma === "gl" ? { titulo_gl: titulo } : {}),
    resumen: resumenPropio(cats, lugar.nombre, concello),
    sesiones: [{ inicio, ...(fin ? { fin } : {}) }],
    lugares: [lugar],
    concello,
    ...(u?.parroquia ? { parroquia: u.parroquia } : {}),
    organizadores: [],
    categorias: cats,
    ...(precio ? { precio: precio.slice(0, 120) } : {}),
    idioma,
    fuente: { canal: "datos-abiertos", recibido, id_fuente: fuente.id, uid: String(e.id), url: e.url },
    inferido,
    confianza: 0.7,
  };
  const img = e.image && typeof e.image === "object" ? e.image.url : undefined;
  return { uid: String(e.id), evento, ...(img && /^https?:\/\//.test(img) ? { cartel: img } : {}) };
}

export async function importarTribe(fuente: Fuente, hoy = fechaHoraGalicia().slice(0, 10)): Promise<Candidato[]> {
  const url = new URL(fuente.url_datos!);
  url.searchParams.set("per_page", "50");
  url.searchParams.set("start_date", hoy);
  let siguiente: string | undefined = url.toString();
  const salida: Candidato[] = [];
  for (let n = 0; siguiente && n < MAX_PAGINAS; n++) {
    if (n) await esperar(PAUSA_MS);
    const d = (await (await descargar(siguiente)).json()) as { events?: EventoTribe[]; next_rest_url?: string };
    for (const e of d.events ?? []) {
      const c = candidatoTribe(e, fuente);
      if (c) salida.push(c);
    }
    siguiente = d.next_rest_url;
  }
  return salida;
}

IMPORTADORES["tribe-events"] = (f) => importarTribe(f);
