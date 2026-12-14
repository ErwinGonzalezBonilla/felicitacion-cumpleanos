/** Utilidades de imagen para el navegador (compresión antes de subir). */

export const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // 15 MB de origen
export const MAX_SIDE = 2000;
export const JPEG_QUALITY = 0.85;

const IMAGE_EXT = /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i;

/** Devuelve un mensaje de error en español o null si el archivo es aceptable. */
export function validateImageFile(file: File): string | null {
  const looksLikeImage = file.type.startsWith("image/") || (!file.type && IMAGE_EXT.test(file.name));
  if (!looksLikeImage) return `«${file.name}» no es una foto. Elige una imagen (JPG, PNG…).`;
  if (file.size > MAX_SOURCE_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return `«${file.name}» pesa ${mb} MB y el máximo es 15 MB.`;
  }
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("decode"));
    img.src = src;
  });
}

/**
 * Redimensiona (máx. 2000 px de lado) y convierte a JPEG 0,85.
 * Los navegadores actuales aplican la orientación EXIF al dibujar la imagen,
 * así que las fotos verticales del móvil salen derechas.
 */
export async function compressImage(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  try {
    let img: HTMLImageElement;
    try {
      img = await loadImage(objectUrl);
    } catch {
      throw new Error(`No se pudo abrir «${file.name}». Prueba con otra foto o hazle una captura de pantalla.`);
    }
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    if (!w0 || !h0) throw new Error(`«${file.name}» parece estar dañada.`);

    const scale = Math.min(1, MAX_SIDE / Math.max(w0, h0));
    const width = Math.max(1, Math.round(w0 * scale));
    const height = Math.max(1, Math.round(h0 * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no permite preparar la foto. Prueba con otro navegador.");
    ctx.fillStyle = "#ffffff"; // fondo blanco para PNG con transparencia
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) throw new Error(`No se pudo comprimir «${file.name}».`);
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** UUID v4 que funciona también fuera de HTTPS (p. ej. probando por la red local). */
export function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto && window.isSecureContext) {
    return crypto.randomUUID();
  }
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Sube un archivo al bucket con progreso real (XHR contra la API de Storage). */
export function uploadWithProgress(opts: {
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
  bucket: string;
  path: string;
  blob: Blob;
  onProgress: (fraction: number) => void;
  tooLargeMessage?: string;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${opts.supabaseUrl}/storage/v1/object/${opts.bucket}/${encodeURIComponent(opts.path)}`);
    xhr.setRequestHeader("Authorization", `Bearer ${opts.accessToken}`);
    xhr.setRequestHeader("apikey", opts.anonKey);
    xhr.setRequestHeader("Content-Type", opts.blob.type || "image/jpeg");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        opts.onProgress(1);
        resolve();
        return;
      }
      let detail = "";
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        detail = body.message || body.error || "";
      } catch {
        detail = xhr.statusText;
      }
      if (xhr.status === 413 || /size/i.test(detail)) reject(new Error(opts.tooLargeMessage ?? "El archivo es demasiado grande."));
      else if (/mime|type/i.test(detail)) reject(new Error("Ese tipo de archivo no está permitido."));
      else if (xhr.status === 401 || xhr.status === 403 || /policy|row-level/i.test(detail))
        reject(new Error("No tienes permiso para subir archivos o la sesión ha caducado. Vuelve a entrar."));
      else reject(new Error(`No se pudo subir el archivo${detail ? `: ${detail}` : "."}`));
    };
    xhr.onerror = () => reject(new Error("Sin conexión. Comprueba internet y vuelve a intentarlo."));
    xhr.ontimeout = () => reject(new Error("La subida tardó demasiado. Vuelve a intentarlo."));
    xhr.timeout = 120_000;
    xhr.send(opts.blob);
  });
}

/** Traduce errores habituales a español sencillo. */
export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (/failed to fetch|network|load failed/i.test(msg)) return "Sin conexión. Comprueba internet y vuelve a intentarlo.";
  if (/jwt|expired|session/i.test(msg)) return "La sesión ha caducado. Cierra sesión y vuelve a entrar.";
  if (/row-level|permission|policy/i.test(msg)) return "Esta cuenta no tiene permiso para hacer cambios.";
  return msg ? `Algo salió mal: ${msg}` : "Algo salió mal. Vuelve a intentarlo.";
}
