import { guardarConexion } from "@/lib/redes/estado";
import { flujoOAuth } from "@/lib/redes/oauth";
import { canjearYoutube, urlAutorizacionYoutube } from "@/lib/redes/youtube";

// GET /admin/redes/youtube: conectar el canal de YouTube (OAuth). Solo con sesión del panel.
export async function GET(req: Request) {
  return flujoOAuth(req, "youtube", urlAutorizacionYoutube, async (code, redirect) => {
    const { refresh, canal } = await canjearYoutube(code, redirect);
    await guardarConexion("youtube", { refresh, canal, desde: new Date().toISOString() });
  });
}
