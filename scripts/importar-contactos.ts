/**
 * Carga listados de trabajo en CSV (los de privado/, separados por «;») en los contactos del panel (/admin/contactos).
 *
 *   npm run importar-contactos -- privado/locales-movimiento.csv --etiqueta locales-2026-12
 *   npm run importar-contactos -- privado/contactos-difusion.csv --etiqueta asociaciones-2026-12 \
 *       --enviados privado/correos-enviados-2026-12-04.txt --fecha 2026-12-04 --texto "Correo «Os vosos eventos en altofalante»"
 *   … --simular   → enseña lo que haría, sin guardar
 *   … --local     → en privado/contactos.json aunque haya base de datos en .env.local
 *
 * Si ya existe (mismo nombre y concello) se completa sin pisar nada: rellena lo vacío, suma etiquetas e historial,
 * y el estado solo avanza. `--enviados` es un fichero con un correo por línea: a esos se les apunta el envío.
 */
import fs from "node:fs";
import { almacen, almacenLocal, NOMBRE_ALMACEN } from "../src/lib/almacen";
import { claveEntidad, EntidadSchema, fusionar, type Entidad } from "../src/lib/entidades";
import { desdeFila, leerCsv } from "../src/lib/entidades-importar";
import { leerFuentes } from "../src/lib/fuentes";

const args = process.argv.slice(2);
const opcion = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const conValor = new Set(["--etiqueta", "--enviados", "--fecha", "--texto"]);
const ficheros = args.filter((a, i) => !a.startsWith("--") && !conValor.has(args[i - 1] ?? ""));
const simular = args.includes("--simular");

async function main() {
  if (!ficheros.length) return console.log("Uso: npm run importar-contactos -- fichero.csv [--etiqueta x] [--enviados correos.txt --fecha AAAA-MM-DD] [--simular] [--local]");
  const destino = args.includes("--local") ? almacenLocal() : almacen();
  console.log(`Destino: ${destino.tipo === "local" ? "privado/contactos.json" : NOMBRE_ALMACEN[destino.tipo]}${simular ? " (simulación)" : ""}`);
  const enviadosRuta = opcion("enviados");
  const enviados = enviadosRuta
    ? {
        correos: fs.readFileSync(enviadosRuta, "utf8").split(/\s+/).filter((c) => c.includes("@")),
        fecha: opcion("fecha") ?? enviadosRuta.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? new Date().toISOString().slice(0, 10),
        texto: opcion("texto") ?? "Correo de presentación",
      }
    : undefined;
  const fuentes = leerFuentes().map((f) => ({ id: f.id, nombre: f.nombre }));

  const existentes = new Map((await destino.entidades()).map((e) => [claveEntidad(e), e]));
  const cambiados = new Map<string, Entidad>();
  let nuevos = 0;
  let completados = 0;
  for (const fichero of ficheros) {
    const filas = leerCsv(fs.readFileSync(fichero, "utf8"));
    let n = 0;
    for (const fila of filas) {
      const e = desdeFila(fila, { etiqueta: opcion("etiqueta"), enviados, fuentes });
      if (!e) continue;
      const v = EntidadSchema.safeParse(e);
      if (!v.success) {
        console.log(`  ✗ ${e.nombre}: ${v.error.issues[0].path.join(".")} ${v.error.issues[0].message}`);
        continue;
      }
      n++;
      const clave = claveEntidad(v.data);
      const previo = cambiados.get(clave) ?? existentes.get(clave);
      if (previo) {
        cambiados.set(clave, { ...fusionar(previo, v.data), actualizado: new Date().toISOString() });
        completados++;
      } else {
        cambiados.set(clave, v.data);
        nuevos++;
      }
    }
    console.log(`→ ${fichero}: ${n} filas`);
  }
  if (!simular) for (const e of cambiados.values()) await destino.guardarEntidad(e);
  const porEstado: Record<string, number> = {};
  for (const e of cambiados.values()) porEstado[e.estado] = (porEstado[e.estado] ?? 0) + 1;
  console.log(`\n${nuevos} nuevos, ${completados} completados${simular ? " (sin guardar)" : ""}. Por estado: ${JSON.stringify(porEstado)}`);
}

main();
