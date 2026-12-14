"use client";

import { useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowDown, ArrowUp, Camera, Check, Loader2, Star, Trash2, AlertTriangle, X } from "lucide-react";
import { compressImage, friendlyError, randomId, uploadWithProgress, validateImageFile } from "@/lib/image";
import { getSupabaseEnv, photoPublicUrl, PHOTOS_BUCKET } from "@/lib/env";
import { PHOTO_COLUMNS, type Photo } from "@/lib/types";

type Upload = {
  id: string;
  name: string;
  preview: string | null;
  stage: "waiting" | "compressing" | "uploading" | "saving" | "done" | "error";
  progress: number;
  error?: string;
};

type Props = {
  supabase: SupabaseClient;
  greetingId: string;
  photos: Photo[];
  setPhotos: React.Dispatch<React.SetStateAction<Photo[]>>;
  featuredId: string | null;
  setFeaturedId: (id: string | null) => void;
};

type Notice = { kind: "ok" | "error"; text: string } | null;

export function PhotosSection({ supabase, greetingId, photos, setPhotos, featuredId, setFeaturedId }: Props) {
  const env = getSupabaseEnv();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const uploading = uploads.some((u) => ["waiting", "compressing", "uploading", "saving"].includes(u.stage));

  // Liberar miniaturas al desmontar.
  const previewsRef = useRef<string[]>([]);
  useEffect(() => {
    const list = previewsRef.current;
    return () => list.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  // Aviso si se intenta salir mientras se suben fotos.
  useEffect(() => {
    if (!uploading) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [uploading]);

  const patchUpload = (id: string, patch: Partial<Upload>) =>
    setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !env) return;
    setNotice(null);
    const files = Array.from(fileList);

    const queued: (Upload & { file: File })[] = files.map((file) => {
      const error = validateImageFile(file);
      let preview: string | null = null;
      if (!error) {
        preview = URL.createObjectURL(file);
        previewsRef.current.push(preview);
      }
      return {
        id: randomId(),
        name: file.name,
        file,
        preview,
        stage: error ? "error" : "waiting",
        progress: 0,
        error: error ?? undefined,
      };
    });
    const visible: Upload[] = queued.map((q) => ({ id: q.id, name: q.name, preview: q.preview, stage: q.stage, progress: q.progress, error: q.error }));
    setUploads((list) => [...visible, ...list.filter((u) => u.stage !== "done")]);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      queued.forEach((q) => q.stage !== "error" && patchUpload(q.id, { stage: "error", error: "La sesión ha caducado. Vuelve a entrar." }));
      return;
    }

    let nextPosition = photos.reduce((max, p) => Math.max(max, p.position), -1) + 1;
    let okCount = 0;

    // Una a una: así el móvil no se queda sin memoria.
    for (const item of queued) {
      if (item.stage === "error") continue;
      const path = `${randomId()}.jpg`;
      try {
        patchUpload(item.id, { stage: "compressing" });
        const blob = await compressImage(item.file);

        patchUpload(item.id, { stage: "uploading", progress: 0 });
        await uploadWithProgress({
          supabaseUrl: env.url,
          anonKey: env.anonKey,
          accessToken: token,
          bucket: PHOTOS_BUCKET,
          path,
          blob,
          onProgress: (p) => patchUpload(item.id, { progress: p }),
          tooLargeMessage: "La foto es demasiado grande (máx. 10 MB).",
        });

        patchUpload(item.id, { stage: "saving" });
        const { data, error } = await supabase
          .from("photos")
          .insert({ greeting_id: greetingId, storage_path: path, caption: "", position: nextPosition })
          .select(PHOTO_COLUMNS)
          .single<Photo>();
        if (error || !data) {
          await supabase.storage.from(PHOTOS_BUCKET).remove([path]);
          throw new Error(error?.message ?? "No se pudo guardar la foto.");
        }
        nextPosition += 1;
        okCount += 1;
        setPhotos((list) => [...list, data]);
        patchUpload(item.id, { stage: "done", progress: 1 });
      } catch (err) {
        const message = err instanceof Error && /^(No se|«|La |Sin |Ese |Tu )/.test(err.message) ? err.message : friendlyError(err);
        patchUpload(item.id, { stage: "error", error: message });
      }
    }

    if (okCount > 0) {
      setNotice({ kind: "ok", text: okCount === 1 ? "Foto subida y guardada." : `${okCount} fotos subidas y guardadas.` });
    }
  }

  async function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= photos.length) return;
    const reordered = [...photos];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const withPositions = reordered.map((p, i) => ({ ...p, position: i }));
    const changed = withPositions.filter((p, i) => photos.find((o) => o.id === p.id)?.position !== i);

    const previous = photos;
    setPhotos(withPositions);
    setBusyId(photos[index].id);
    setNotice(null);
    try {
      const results = await Promise.all(changed.map((p) => supabase.from("photos").update({ position: p.position }).eq("id", p.id)));
      const error = results.find((r) => r.error)?.error;
      if (error) throw error;
    } catch (err) {
      setPhotos(previous);
      setNotice({ kind: "error", text: `No se pudo cambiar el orden. ${friendlyError(err instanceof Error ? err : (err as { message?: string })?.message)}` });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(photo: Photo) {
    const next = featuredId === photo.id ? null : photo.id;
    setBusyId(photo.id);
    setNotice(null);
    try {
      const { data, error } = await supabase
        .from("greetings")
        .update({ featured_photo_id: next })
        .eq("id", greetingId)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Esta cuenta no tiene permiso para hacer cambios.");
      setFeaturedId(next);
      setNotice({ kind: "ok", text: next ? "Foto destacada guardada: saldrá en el mensaje final." : "Ya no hay foto destacada." });
    } catch (err) {
      setNotice({ kind: "error", text: friendlyError((err as { message?: string })?.message ?? err) });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(photo: Photo) {
    if (!window.confirm("¿Eliminar esta foto? No se puede deshacer.")) return;
    setBusyId(photo.id);
    setNotice(null);
    try {
      const { error } = await supabase.from("photos").delete().eq("id", photo.id);
      if (error) throw error;
      setPhotos((list) => list.filter((p) => p.id !== photo.id));
      if (featuredId === photo.id) setFeaturedId(null);
      const { error: storageError } = await supabase.storage.from(PHOTOS_BUCKET).remove([photo.storage_path]);
      setNotice(
        storageError
          ? { kind: "ok", text: "Foto quitada de la felicitación (el archivo no se pudo borrar del almacenamiento)." }
          : { kind: "ok", text: "Foto eliminada." },
      );
    } catch (err) {
      setNotice({ kind: "error", text: `No se pudo eliminar. ${friendlyError((err as { message?: string })?.message ?? err)}` });
    } finally {
      setBusyId(null);
    }
  }

  const updateCaption = (id: string, caption: string) =>
    setPhotos((list) => list.map((p) => (p.id === id ? { ...p, caption } : p)));

  if (!env) return null;

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-cocoa">
        Las fotos, el orden y la estrella se guardan <strong>al momento</strong>. Los pies de foto se guardan con el botón
        «Guardar cambios».
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        id="photo-input"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <label
        htmlFor="photo-input"
        className="flex min-h-16 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-rose bg-blush/40 px-5 text-lg font-semibold text-rose-deep transition active:scale-[0.99]"
      >
        <Camera className="h-6 w-6" aria-hidden />
        Añadir fotos
      </label>
      <p className="-mt-3 text-center text-xs text-cocoa">Puedes elegir varias a la vez o hacer una foto. Máx. 15 MB cada una.</p>

      {notice ? (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl p-3 text-sm font-medium ${
            notice.kind === "error" ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {notice.kind === "error" ? <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden /> : <Check className="h-5 w-5 shrink-0" aria-hidden />}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso" className="-m-1 p-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ) : null}

      {/* Subidas en curso */}
      {uploads.filter((u) => u.stage !== "done").length > 0 ? (
        <ul className="space-y-2" aria-label="Fotos subiendo">
          {uploads
            .filter((u) => u.stage !== "done")
            .map((u) => (
              <li key={u.id} className="flex items-center gap-3 rounded-xl border border-sand bg-cream p-2">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-paper">
                  {u.preview ? <img src={u.preview} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  {u.stage === "error" ? (
                    <p className="text-sm text-red-700">{u.error}</p>
                  ) : (
                    <>
                      <p className="text-xs text-cocoa">
                        {u.stage === "waiting" && "En cola…"}
                        {u.stage === "compressing" && "Preparando la foto…"}
                        {u.stage === "uploading" && `Subiendo… ${Math.round(u.progress * 100)}%`}
                        {u.stage === "saving" && "Guardando…"}
                      </p>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.progress * 100)}>
                        <div
                          className="h-full rounded-full bg-rose-deep transition-[width] duration-200"
                          style={{ width: `${u.stage === "saving" ? 100 : Math.max(4, Math.round(u.progress * 100))}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
                {u.stage === "error" ? (
                  <button
                    type="button"
                    onClick={() => setUploads((l) => l.filter((x) => x.id !== u.id))}
                    aria-label="Quitar de la lista"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-cocoa"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                ) : (
                  <Loader2 className="mx-3 h-5 w-5 shrink-0 animate-spin text-rose-deep" aria-hidden />
                )}
              </li>
            ))}
        </ul>
      ) : null}

      {/* Galería */}
      {photos.length === 0 ? (
        <p className="py-8 text-center text-cocoa">Todavía no hay fotos.</p>
      ) : (
        <ol className="space-y-4">
          {photos.map((photo, index) => {
            const busy = busyId === photo.id;
            const isFeatured = featuredId === photo.id;
            return (
              <li key={photo.id} className={`rounded-2xl border p-3 ${isFeatured ? "border-amber-400 bg-amber-50/60" : "border-sand bg-cream"}`}>
                <div className="flex gap-3">
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-paper">
                    <img
                      src={photoPublicUrl(env.url, photo.storage_path)}
                      alt={photo.caption || `Foto ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1 left-1 rounded-md bg-ink/75 px-1.5 text-xs font-bold text-white">{index + 1}</span>
                    {busy ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-white/60">
                        <Loader2 className="h-6 w-6 animate-spin text-rose-deep" aria-label="Guardando" />
                      </span>
                    ) : null}
                  </div>
                  <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                    <IconButton label="Subir" onClick={() => move(index, -1)} disabled={index === 0 || Boolean(busyId)}>
                      <ArrowUp className="h-5 w-5" aria-hidden />
                    </IconButton>
                    <IconButton label="Bajar" onClick={() => move(index, 1)} disabled={index === photos.length - 1 || Boolean(busyId)}>
                      <ArrowDown className="h-5 w-5" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={isFeatured ? "Destacada" : "Destacar"}
                      onClick={() => toggleFeatured(photo)}
                      disabled={Boolean(busyId)}
                      active={isFeatured}
                    >
                      <Star className={`h-5 w-5 ${isFeatured ? "fill-amber-400 text-amber-500" : ""}`} aria-hidden />
                    </IconButton>
                    <IconButton label="Eliminar" onClick={() => remove(photo)} disabled={Boolean(busyId)} danger>
                      <Trash2 className="h-5 w-5" aria-hidden />
                    </IconButton>
                  </div>
                </div>
                <label className="mt-3 block">
                  <span className="mb-1 block text-sm font-semibold text-cocoa">Pie de foto (opcional)</span>
                  <input
                    type="text"
                    value={photo.caption}
                    maxLength={120}
                    onChange={(e) => updateCaption(photo.id, e.target.value)}
                    placeholder="Ej.: Verano en la playa"
                    className="block min-h-12 w-full rounded-xl border border-sand bg-white px-4 text-base outline-none focus:border-rose-deep focus:ring-2 focus:ring-rose/40"
                  />
                </label>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold transition active:scale-95 disabled:opacity-35 ${
        danger
          ? "border-red-200 bg-white text-red-700"
          : active
            ? "border-amber-400 bg-amber-100 text-amber-900"
            : "border-sand bg-white text-ink"
      }`}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}
