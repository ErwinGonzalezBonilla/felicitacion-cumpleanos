import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { AUDIO_BUCKET, getSupabaseEnv, photoPublicUrl, storagePublicUrl } from "@/lib/env";
import { GREETING_COLUMNS, PHOTO_COLUMNS, type Greeting, type Photo, type PhotoWithUrl } from "@/lib/types";

export type PublicGreetingResult =
  | { kind: "unavailable" }
  | { kind: "ok"; greeting: Greeting; photos: PhotoWithUrl[]; musicUrl: string | null; preview: boolean };

function hasContent(g: Greeting, photoCount: number) {
  return (
    photoCount > 0 ||
    [g.honoree_name, g.title, g.cover_message, g.letter, g.final_message].some((t) => t.trim().length > 0)
  );
}

/**
 * Carga la felicitación para la página pública.
 * RLS se encarga de la seguridad: un visitante solo recibe datos si está publicada;
 * el administrador con sesión la recibe siempre (vista previa).
 */
export async function loadPublicGreeting(): Promise<PublicGreetingResult> {
  try {
    const env = getSupabaseEnv();
    const supabase = await getServerSupabase();
    if (!env || !supabase) return { kind: "unavailable" };

    const { data: greeting, error } = await supabase
      .from("greetings")
      .select(GREETING_COLUMNS)
      .limit(1)
      .maybeSingle<Greeting>();
    if (error || !greeting) return { kind: "unavailable" };

    const { data: photos, error: photosError } = await supabase
      .from("photos")
      .select(PHOTO_COLUMNS)
      .eq("greeting_id", greeting.id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true })
      .returns<Photo[]>();
    if (photosError) return { kind: "unavailable" };

    const list = (photos ?? []).map((p) => ({ ...p, url: photoPublicUrl(env.url, p.storage_path) }));
    if (!hasContent(greeting, list.length)) return { kind: "unavailable" };

    const musicUrl = greeting.music_path ? storagePublicUrl(env.url, AUDIO_BUCKET, greeting.music_path) : null;
    return { kind: "ok", greeting, photos: list, musicUrl, preview: !greeting.is_published };
  } catch {
    return { kind: "unavailable" };
  }
}
