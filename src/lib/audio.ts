/** Validación y tipos de los archivos de música. */

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

const BY_EXTENSION: Record<string, { ext: string; mime: string }> = {
  mp3: { ext: "mp3", mime: "audio/mpeg" },
  m4a: { ext: "m4a", mime: "audio/mp4" },
  mp4a: { ext: "m4a", mime: "audio/mp4" },
  aac: { ext: "aac", mime: "audio/aac" },
};

const BY_MIME: Record<string, { ext: string; mime: string }> = {
  "audio/mpeg": BY_EXTENSION.mp3,
  "audio/mp3": BY_EXTENSION.mp3,
  "audio/mpeg3": BY_EXTENSION.mp3,
  "audio/x-mpeg-3": BY_EXTENSION.mp3,
  "audio/mp4": BY_EXTENSION.m4a,
  "audio/x-m4a": BY_EXTENSION.m4a,
  "audio/m4a": BY_EXTENSION.m4a,
  "audio/aac": BY_EXTENSION.aac,
  "audio/x-aac": BY_EXTENSION.aac,
  "audio/aacp": BY_EXTENSION.aac,
};

/**
 * Devuelve la extensión y el tipo MIME normalizados (los que acepta el bucket "audio"),
 * o un mensaje de error en español.
 */
export function checkAudioFile(file: File): { ok: true; ext: string; mime: string } | { ok: false; error: string } {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const kind = BY_EXTENSION[ext] ?? BY_MIME[file.type.toLowerCase()];
  if (!kind) {
    return { ok: false, error: `«${file.name}» no es un audio válido. Usa una canción en MP3, M4A o AAC.` };
  }
  if (file.size > MAX_AUDIO_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return { ok: false, error: `«${file.name}» pesa ${mb} MB y el máximo es 15 MB.` };
  }
  if (file.size === 0) return { ok: false, error: `«${file.name}» está vacío.` };
  return { ok: true, ...kind };
}
