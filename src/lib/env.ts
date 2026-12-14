/** Variables públicas. Devuelve null si faltan, para que la web nunca falle sin configurar. */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  try {
    new URL(url);
  } catch {
    return null;
  }
  return { url: url.replace(/\/+$/, ""), anonKey };
}

/** URL pública de la web configurada (sin barra final) o null. */
export function getConfiguredSiteUrl(): string | null {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return site ? site.replace(/\/+$/, "") : null;
}

export const PHOTOS_BUCKET = "photos";
export const AUDIO_BUCKET = "audio";

/** URL pública directa de un archivo de un bucket público. */
export function storagePublicUrl(supabaseUrl: string, bucket: string, storagePath: string): string {
  const safePath = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${safePath}`;
}

/** URL pública directa de una foto del bucket. */
export function photoPublicUrl(supabaseUrl: string, storagePath: string): string {
  return storagePublicUrl(supabaseUrl, PHOTOS_BUCKET, storagePath);
}
