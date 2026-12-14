"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AlertTriangle, Check, Loader2, Music, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { checkAudioFile } from "@/lib/audio";
import { friendlyError, randomId, uploadWithProgress } from "@/lib/image";
import { AUDIO_BUCKET, getSupabaseEnv, storagePublicUrl } from "@/lib/env";

type Props = {
  supabase: SupabaseClient;
  greetingId: string;
  musicPath: string | null;
  setMusicPath: (path: string | null) => void;
};

type Status =
  | { kind: "idle" }
  | { kind: "uploading"; name: string; progress: number }
  | { kind: "saving"; name: string }
  | { kind: "deleting" };

type Notice = { kind: "ok" | "error"; text: string } | null;

export function MusicSection({ supabase, greetingId, musicPath, setMusicPath }: Props) {
  const env = getSupabaseEnv();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [notice, setNotice] = useState<Notice>(null);
  const busy = status.kind !== "idle";

  // Aviso si se intenta salir mientras se sube la canción.
  useEffect(() => {
    if (status.kind !== "uploading" && status.kind !== "saving") return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [status.kind]);

  async function handleFile(file: File | undefined) {
    if (!file || !env) return;
    setNotice(null);
    const check = checkAudioFile(file);
    if (!check.ok) {
      setNotice({ kind: "error", text: check.error });
      return;
    }

    const path = `${randomId()}.${check.ext}`;
    const previousPath = musicPath;
    let uploaded = false;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("La sesión ha caducado. Vuelve a entrar.");

      setStatus({ kind: "uploading", name: file.name, progress: 0 });
      await uploadWithProgress({
        supabaseUrl: env.url,
        anonKey: env.anonKey,
        accessToken: token,
        bucket: AUDIO_BUCKET,
        path,
        blob: new Blob([file], { type: check.mime }),
        onProgress: (p) => setStatus({ kind: "uploading", name: file.name, progress: p }),
        tooLargeMessage: "La canción es demasiado grande (máx. 15 MB).",
      });
      uploaded = true;

      setStatus({ kind: "saving", name: file.name });
      const { data, error } = await supabase
        .from("greetings")
        .update({ music_path: path })
        .eq("id", greetingId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Esta cuenta no tiene permiso para hacer cambios.");

      setMusicPath(path);
      // Si se reemplaza, se borra el archivo anterior (si falla, no afecta a la felicitación).
      if (previousPath) await supabase.storage.from(AUDIO_BUCKET).remove([previousPath]);
      setNotice({ kind: "ok", text: previousPath ? "Música reemplazada y guardada." : "Música subida y guardada." });
    } catch (err) {
      if (uploaded) await supabase.storage.from(AUDIO_BUCKET).remove([path]);
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "";
      setNotice({
        kind: "error",
        text: /^(No se|«|La |Sin |Ese |Esta |El archivo|No tienes)/.test(msg) ? msg : friendlyError(msg),
      });
    } finally {
      setStatus({ kind: "idle" });
    }
  }

  async function remove() {
    if (!musicPath) return;
    if (!window.confirm("¿Eliminar la música? La felicitación quedará sin música de fondo.")) return;
    setNotice(null);
    setStatus({ kind: "deleting" });
    try {
      const { data, error } = await supabase
        .from("greetings")
        .update({ music_path: null })
        .eq("id", greetingId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Esta cuenta no tiene permiso para hacer cambios.");
      const oldPath = musicPath;
      setMusicPath(null);
      const { error: storageError } = await supabase.storage.from(AUDIO_BUCKET).remove([oldPath]);
      setNotice(
        storageError
          ? { kind: "ok", text: "Música quitada (el archivo no se pudo borrar del almacenamiento)." }
          : { kind: "ok", text: "Música eliminada." },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "";
      setNotice({ kind: "error", text: `No se pudo eliminar. ${friendlyError(msg)}` });
    } finally {
      setStatus({ kind: "idle" });
    }
  }

  if (!env) return null;
  const musicUrl = musicPath ? storagePublicUrl(env.url, AUDIO_BUCKET, musicPath) : null;

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-cocoa">
        Música de fondo opcional. Empieza a sonar cuando se pulsa <strong>«Comenzar»</strong> y se repite en bucle.
        Se guarda <strong>al momento</strong>. MP3, M4A o AAC, máximo 15 MB.
      </p>

      <input
        type="file"
        accept="audio/*,.mp3,.m4a,.aac"
        className="sr-only"
        id="music-input"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleFile(file);
        }}
      />

      {musicUrl ? (
        <div className="space-y-3 rounded-2xl border border-sand bg-cream p-4">
          <p className="flex items-center gap-2 font-semibold">
            <Music className="h-5 w-5 text-rose-deep" aria-hidden />
            Música actual
          </p>
          {/* key: recarga el reproductor al reemplazar la canción */}
          <audio key={musicUrl} controls preload="metadata" src={musicUrl} className="w-full">
            Tu navegador no puede reproducir este audio.
          </audio>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label
              htmlFor="music-input"
              aria-disabled={busy}
              className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-sand bg-white px-4 font-semibold text-ink ${
                busy ? "pointer-events-none opacity-50" : ""
              }`}
            >
              <RefreshCw className="h-5 w-5" aria-hidden />
              Reemplazar
            </label>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 font-semibold text-red-700 disabled:opacity-50"
            >
              {status.kind === "deleting" ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="h-5 w-5" aria-hidden />
              )}
              Eliminar
            </button>
          </div>
        </div>
      ) : (
        <>
          <label
            htmlFor="music-input"
            aria-disabled={busy}
            className={`flex min-h-16 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-rose bg-blush/40 px-5 text-lg font-semibold text-rose-deep ${
              busy ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <Upload className="h-6 w-6" aria-hidden />
            Subir canción
          </label>
          {status.kind === "idle" ? <p className="text-center text-cocoa">Ahora mismo no hay música.</p> : null}
        </>
      )}

      {status.kind === "uploading" || status.kind === "saving" ? (
        <div className="rounded-xl border border-sand bg-cream p-3" aria-live="polite">
          <p className="truncate text-sm font-medium">{status.name}</p>
          <p className="text-xs text-cocoa">
            {status.kind === "uploading" ? `Subiendo… ${Math.round(status.progress * 100)}%` : "Guardando…"}
          </p>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-sand"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={status.kind === "uploading" ? Math.round(status.progress * 100) : 100}
          >
            <div
              className="h-full rounded-full bg-rose-deep transition-[width] duration-200"
              style={{
                width: `${status.kind === "uploading" ? Math.max(4, Math.round(status.progress * 100)) : 100}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      {notice ? (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl p-3 text-sm font-medium ${
            notice.kind === "error" ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.kind === "error" ? (
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          ) : (
            <Check className="h-5 w-5 shrink-0" aria-hidden />
          )}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso" className="-m-1 p-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </div>
  );
}
