"use client";

import Script from "next/script";
import { useState } from "react";
import { MAX_BYTES_ARCHIVO, reducirImagen } from "@/lib/reducir-imagen";
import { useIdioma } from "@/components/Idioma";

const campo = "w-full rounded-xl border border-[var(--linea)] bg-white px-3 py-2.5 text-[15px]";

type Estado = { tipo: "inicial" } | { tipo: "enviando" } | { tipo: "ok"; eventos: number } | { tipo: "error"; motivo: string };

export default function FormularioEnvio({ turnstile }: { turnstile?: string }) {
  const { lang, t } = useIdioma();
  const f = t.enviar.formulario;
  const [estado, setEstado] = useState<Estado>({ tipo: "inicial" });

  async function enviar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const datos = new FormData(form);
    const archivo = datos.get("archivo");
    if (archivo instanceof File && archivo.size) {
      const reducido = await reducirImagen(archivo);
      if (reducido.size > MAX_BYTES_ARCHIVO) return setEstado({ tipo: "error", motivo: f.grande });
      datos.set("archivo", reducido, archivo.name.replace(/\.\w+$/, reducido === archivo ? "$&" : ".jpg"));
    }
    setEstado({ tipo: "enviando" });
    try {
      const res = await fetch("/api/enviar", { method: "POST", body: datos });
      const r = (await res.json()) as { estado: string; eventos?: number; motivo?: string };
      if (!res.ok || r.estado === "error") return setEstado({ tipo: "error", motivo: r.motivo ?? f.fallo });
      setEstado({ tipo: "ok", eventos: r.eventos ?? 1 });
      form.reset();
    } catch {
      setEstado({ tipo: "error", motivo: f.sinConexion });
    }
  }

  if (estado.tipo === "ok")
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="font-display text-xl">{f.recibido}</p>
        <p className="mt-1 text-sm">
          {f.encontrados(estado.eventos)}{f.revisamos}
        </p>
        <button onClick={() => setEstado({ tipo: "inicial" })} className="mt-3 text-sm underline">
          {f.otro}
        </button>
      </div>
    );

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-[var(--linea)] bg-white p-4 sm:p-5">
      {turnstile && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
      <label className="block">
        <span className="text-sm font-medium">{f.cartel}</span>
        <span className="block text-xs text-[var(--gris)]">{f.cartelAyuda}</span>
        <input name="archivo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" className="mt-1 block w-full text-sm" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-sm font-medium">{f.que}</span>
          <input name="que" placeholder={f.quePlaceholder} className={campo} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{f.cuando}</span>
          <input name="cuando" placeholder={f.cuandoPlaceholder} className={campo} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{f.donde}</span>
          <input name="donde" placeholder={f.dondePlaceholder} className={campo} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{f.organiza}</span>
          <input name="organiza" className={campo} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">{f.email}</span>
          <input name="email" type="email" autoComplete="email" placeholder={f.emailPlaceholder} className={campo} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-medium">{f.mas}</span>
          <textarea name="mas" rows={2} placeholder={f.masPlaceholder} className={campo} />
        </label>
      </div>
      {/* Campo trampa para bots: las personas no lo ven */}
      <input name="web" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="permiso" value="si" required className="mt-1" />
        <span>{f.permiso}</span>
      </label>
      {turnstile && <div className="cf-turnstile" data-sitekey={turnstile} data-language={lang} />}
      {estado.tipo === "error" && (
        <p role="alert" className="text-sm text-red-700">
          {estado.motivo}
        </p>
      )}
      <button disabled={estado.tipo === "enviando"} className="w-full rounded-full bg-[var(--mar)] px-5 py-2.5 font-medium text-white disabled:opacity-60 sm:w-auto">
        {estado.tipo === "enviando" ? f.enviando : f.enviar}
      </button>
    </form>
  );
}
