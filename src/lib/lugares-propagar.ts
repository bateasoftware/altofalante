// Al cambiar un lugar habitual en /admin/lugares, los eventos que lo usan (publicados y pendientes) se actualizan:
// así se revisan las coordenadas de todos de una vez, desde el mapa de lugares.
import type { Almacen } from "./almacen";
import { distanciaKm } from "./cerca";
import { claveLugar, type LugarConocido } from "./lugares";
import { PARECIDO_MINIMO, parecidoLugares } from "./lugares-parecidos";
import { normalizar } from "./importar/ubicar";
import type { Evento, EventoBorrador, Lugar } from "./tipos";

/**
 * El evento con el lugar cambiado, o null si no lo usa o ya estaba igual.
 * Un evento usa el lugar si alguno de sus sitios es del mismo concello y se llama igual (sin tildes ni mayúsculas)
 * o igual quitando el nombre del concello («Coliseum» y «Coliseum A Coruña», `nombreSinConcello`); se compara con el
 * nombre anterior y con el nuevo (así también se arreglan los eventos de un lugar recién creado). `otros` son las
 * claves (`claveLugar`) de los demás lugares habituales: un sitio que ya se llama como otro de ellos no se toca.
 */
export function aplicarLugar<E extends Pick<EventoBorrador, "concello" | "lugares">>(
  e: E,
  lugar: LugarConocido,
  anterior?: { nombre: string; concello: string },
  otros?: Set<string>,
): E | null {
  const claves = new Set([claveLugar(lugar.nombre, lugar.concello), ...(anterior ? [claveLugar(anterior.nombre, anterior.concello)] : [])]);
  const mismoConcello = normalizar(e.concello) === normalizar(lugar.concello);
  // «Coliseum» → «coliseum»; los muy cortos no valen («Praza de Vigo» → «praza»)
  const sinConcello = [lugar, ...(anterior ? [anterior] : [])].map((x) => nombreSinConcello(x.nombre, x.concello)).filter((n) => n.length >= 5);
  let cambia = false;
  const lugares = e.lugares.map((l): Lugar => {
    const clave = claveLugar(l.nombre, e.concello);
    const usa = claves.has(clave) || (mismoConcello && !otros?.has(clave) && sinConcello.includes(nombreSinConcello(l.nombre, e.concello)));
    if (!usa) return l;
    const { aprox: _a, ...resto } = l;
    void _a;
    const nuevo: Lugar = {
      ...resto,
      nombre: lugar.nombre,
      lat: lugar.lat,
      lng: lugar.lng,
      ...(lugar.direccion ? { direccion: lugar.direccion } : {}),
      ...(lugar.aprox ? { aprox: true } : {}),
    };
    if (JSON.stringify(nuevo) !== JSON.stringify(l)) cambia = true;
    return nuevo;
  });
  return cambia ? { ...e, lugares } : null;
}

/**
 * Aplica el lugar a todos los eventos publicados y a los pendientes. `repositorio` son los de data/eventos
 * (eventosDelRepositorio): con base de datos, los que cambian se copian a ella y ganan al fichero.
 */
export async function propagarLugar(
  a: Almacen,
  lugar: LugarConocido,
  anterior: { nombre: string; concello: string } | undefined,
  repositorio: Evento[] = [],
): Promise<{ publicados: number; pendientes: number }> {
  let publicados = 0;
  let pendientes = 0;
  const clave = (x: { nombre: string; concello: string }) => claveLugar(x.nombre, x.concello);
  const propias = new Set([clave(lugar), ...(anterior ? [clave(anterior)] : [])]);
  const otros = new Set((await a.lugares()).map(clave).filter((k) => !propias.has(k)));
  const enAlmacen = await a.publicadosConId();
  for (const p of enAlmacen) {
    const nuevo = aplicarLugar(p.evento, lugar, anterior, otros);
    if (!nuevo) continue;
    await a.guardarPublicado(p.id, nuevo);
    publicados++;
  }
  // Con base de datos, los de data/eventos que siguen en la web se copian a ella con el cambio (ganan al fichero)
  if (a.tipo !== "local") {
    const enNube = new Set(enAlmacen.map((p) => p.evento.slug));
    const retirados = new Set(await a.slugsRetirados());
    for (const e of repositorio) {
      if (enNube.has(e.slug) || retirados.has(e.slug)) continue;
      const nuevo = aplicarLugar(e, lugar, anterior, otros);
      if (!nuevo) continue;
      await a.adoptar(nuevo);
      publicados++;
    }
  }
  for (const p of await a.pendientes()) {
    const nuevo = aplicarLugar(p.evento, lugar, anterior, otros);
    if (!nuevo) continue;
    await a.guardar(p.id, nuevo);
    pendientes++;
  }
  return { publicados, pendientes };
}

/** Cuánto pueden separarse las coordenadas de la fuente y las del lugar habitual para darlo por el mismo sitio */
export const CERCA_KM = 0.15;

/** El nombre sin el del concello: «Coliseum A Coruña», «Palacio da Ópera da Coruña» → «coliseum», «palacio da opera» */
export function nombreSinConcello(nombre: string, concello: string): string {
  const nucleo = normalizar(concello).replace(/^(a|o|as|os) /, "");
  if (!nucleo) return normalizar(nombre);
  let n = ` ${normalizar(nombre)} `.replace(new RegExp(` (?:(?:de|da|do|en) )?(?:(?:a|o|as|os) )?${nucleo} `, "g"), " ");
  // Lo que quede colgando al final («… de», «… da»)
  while (/ (de|da|do|en|a|o) $/.test(n)) n = n.replace(/ (de|da|do|en|a|o) $/, " ");
  return n.trim();
}

/**
 * El lugar habitual que corresponde a un sitio importado, del mismo concello:
 *  1. el que se llama igual (sin tildes ni mayúsculas);
 *  2. si no, el único que se llama igual quitando el nombre del concello («Coliseum» = «Coliseum A Coruña»);
 *  3. si no, el de nombre parecido (`parecidoLugares`) que está a menos de 150 m de las coordenadas de la fuente.
 * Solo con el nombre parecido no basta: «Auditorio Mar de Vigo» se parece tanto al Palacio de Congresos como al
 * Auditorio Municipal; la distancia es la que decide.
 */
export function habitualDe(l: Pick<Lugar, "nombre" | "lat" | "lng">, concello: string, habituales: LugarConocido[]): LugarConocido | undefined {
  const delConcello = habituales.filter((h) => normalizar(h.concello) === normalizar(concello));
  const exacto = delConcello.find((h) => normalizar(h.nombre) === normalizar(l.nombre));
  if (exacto) return exacto;
  const sin = nombreSinConcello(l.nombre, concello);
  const mismos = sin ? delConcello.filter((h) => nombreSinConcello(h.nombre, concello) === sin) : [];
  if (mismos.length === 1) return mismos[0];
  return delConcello
    .filter((h) => !h.aprox && distanciaKm(l, h) <= CERCA_KM)
    .map((h) => ({ h, p: parecidoLugares(l.nombre, h.nombre) }))
    .filter((x) => x.p >= PARECIDO_MINIMO)
    .sort((x, y) => y.p - x.p)[0]?.h;
}

/**
 * Al importar: cada sitio que corresponde a un lugar habitual de su concello (`habitualDe`) toma su nombre,
 * coordenadas y dirección, que son los revisados en /admin/lugares.
 */
export function conLugaresHabituales<E extends Pick<EventoBorrador, "concello" | "lugares" | "inferido">>(e: E, habituales: LugarConocido[]): E {
  let r = e;
  for (const l of e.lugares) {
    const h = habitualDe(l, e.concello, habituales);
    if (!h) continue;
    // aplicarLugar con el nombre de la fuente como «anterior»: cambia ese sitio y deja los demás como estaban
    r = aplicarLugar(r, h, { nombre: l.nombre, concello: e.concello }) ?? r;
  }
  if (r === e) return e;
  const aprox = r.lugares.some((l) => l.aprox);
  return aprox || !r.inferido ? r : { ...r, inferido: r.inferido.filter((x) => x !== "coordenadas") };
}
