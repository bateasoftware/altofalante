// Configuración general. La marca (colores y símbolo) está en src/lib/marca.ts.
export const SITIO = {
  nombre: "altofalante",
  /** Lema de marca (propuesta de partida, se puede cambiar) */
  eslogan: "Que se saiba.",
  lema: "Qué hacer en la provincia de Pontevedra",
  descripcion:
    "Agenda de eventos de los 61 concellos de la provincia de Pontevedra (fiestas, cine, deporte, actividades infantiles y más) y de los grandes conciertos y espectáculos de Galicia, en mapa y calendario.",
  // Hasta tener dominio propio sigue siendo la dirección de Vercel (ver docs/pendientes-juan.md)
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://altofalante.es",
  emailEnvio: process.env.NEXT_PUBLIC_EMAIL_ENVIO || "hola.altofalante@gmail.com",
  instagram: "hola.altofalante",
  zonaHoraria: "Europe/Madrid",
};
