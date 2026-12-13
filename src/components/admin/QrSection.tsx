"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlertTriangle, Download, Loader2 } from "lucide-react";
import { getConfiguredSiteUrl } from "@/lib/env";

function isLocalUrl(url: string) {
  try {
    const host = new URL(url).hostname;
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)
    );
  } catch {
    return true;
  }
}

export function QrSection() {
  const [url, setUrl] = useState<string | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const base = getConfiguredSiteUrl() ?? window.location.origin;
    const target = `${base}/`;
    setUrl(target);
    QRCode.toDataURL(target, {
      width: 1024,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#2b1d14", light: "#ffffff" },
    })
      .then(setDataUrl)
      .catch(() => setError("No se pudo generar el código QR. Recarga la página."));
  }, []);

  const local = url ? isLocalUrl(url) : false;

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-cocoa">
        Este QR lleva a la felicitación. Descárgalo para imprimirlo o enviarlo.
      </p>

      {local ? (
        <div role="alert" className="flex gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden />
          <p className="text-sm leading-relaxed">
            <strong>Atención:</strong> la dirección es local ({url}). Este QR no funcionará en otros móviles hasta publicar
            en Vercel.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col items-center gap-4">
        <div className="w-full max-w-sm rounded-2xl border border-sand bg-white p-3 shadow-sm">
          {dataUrl ? (
            <img src={dataUrl} alt={`Código QR que abre ${url}`} className="block aspect-square w-full" />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center text-cocoa">
              {error ? <p className="p-4 text-center text-red-700">{error}</p> : <Loader2 className="h-8 w-8 animate-spin" aria-label="Generando QR" />}
            </div>
          )}
        </div>
        {url ? <p className="max-w-full text-center font-mono text-sm break-all text-cocoa">{url}</p> : null}

        <a
          href={dataUrl ?? undefined}
          download="qr-felicitacion.png"
          aria-disabled={!dataUrl}
          className={`flex min-h-14 w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-ink px-5 text-lg font-semibold text-white ${
            dataUrl ? "" : "pointer-events-none opacity-50"
          }`}
        >
          <Download className="h-5 w-5" aria-hidden />
          Descargar PNG
        </a>
        <p className="max-w-sm text-center text-xs leading-relaxed text-cocoa">
          En iPhone, si se abre la imagen en vez de descargarse, mantén el dedo sobre ella y elige «Guardar en Fotos».
          <br />
          <strong>Antes de imprimirlo, pruébalo con otro móvil con la web ya publicada.</strong>
        </p>
      </div>
    </div>
  );
}
