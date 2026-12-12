import { guardarConexion } from "@/lib/redes/estado";
import { flujoOAuth } from "@/lib/redes/oauth";
import { canjearTiktok, urlAutorizacionTiktok } from "@/lib/redes/tiktok";

// GET /admin/redes/tiktok: conectar la cuenta de TikTok (OAuth, permiso para mandar vídeos a borradores). Solo con sesión.
export async function GET(req: Request) {
  return flujoOAuth(req, "tiktok", urlAutorizacionTiktok, async (code, redirect) => {
    await guardarConexion("tiktok", await canjearTiktok(code, redirect));
  });
}
