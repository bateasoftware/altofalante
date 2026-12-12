import type { NextConfig } from "next";

// Carteles publicados desde el panel: Vercel Blob (con Turso) o Supabase Storage (bucket "carteles")
const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).hostname : "*.supabase.co";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // El panel sube carteles desde un formulario (acciones del servidor): hasta 4 MB, como el resto de entradas
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/carteles/**" },
      { protocol: "https", hostname: supabase, pathname: "/storage/v1/object/public/carteles/**" },
    ],
  },
  partialPrefetching: true,
  // La web pública vive bajo app/(web)/[lang]. El castellano mantiene las direcciones de siempre (sin /es):
  // se reescriben por dentro a /es/… y quien escriba /es/… se redirige a la dirección sin prefijo. El gallego va en /gl.
  async rewrites() {
    const publicas = ["/concellos", "/concello/:path*", "/evento/:path*", "/exposiciones", "/cerca", "/organizador/:path*", "/enviar", "/organizadores", "/finde", "/ninos", "/inscripciones", "/apalpador", "/guardados", "/privacidad"];
    return { beforeFiles: [{ source: "/", destination: "/es" }, ...publicas.map((source) => ({ source, destination: `/es${source}` }))] };
  },
  // Cabeceras de seguridad. Nadie puede meter la web en un iframe (evita el clickjacking del panel), salvo
  // /widget/agenda, que está hecho para insertarse en otras webs.
  async headers() {
    const comunes = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Portapapeles: «Pegar imagen» en el panel y copiar textos. Lo demás, apagado.
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), clipboard-read=(self), clipboard-write=(self)" },
    ];
    return [
      { source: "/((?!widget/agenda).*)", headers: [...comunes, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] },
      { source: "/widget/agenda", headers: comunes },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/es", destination: "/", permanent: true },
      { source: "/es/:path*", destination: "/:path*", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
