"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Images,
  Loader2,
  Music,
  QrCode,
  Save,
  UserRound,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/image";
import type { Greeting, Photo } from "@/lib/types";
import { Letter } from "@/components/greeting/Letter";
import { SignOutButton } from "./SignOutButton";
import { PhotosSection } from "./PhotosSection";
import { QrSection } from "./QrSection";
import { MusicSection } from "./MusicSection";
import { TextArea, TextInput } from "./Fields";

type Fields = Pick<Greeting, "honoree_name" | "title" | "cover_message" | "final_message" | "author_name" | "letter">;
const FIELD_KEYS: (keyof Fields)[] = ["honoree_name", "title", "cover_message", "final_message", "author_name", "letter"];

type Tab = "datos" | "fotos" | "carta" | "musica" | "qr";
const TABS: { id: Tab; label: string; Icon: typeof Images }[] = [
  { id: "datos", label: "Datos", Icon: UserRound },
  { id: "fotos", label: "Fotos", Icon: Images },
  { id: "carta", label: "Carta", Icon: FileText },
  { id: "musica", label: "Música", Icon: Music },
  { id: "qr", label: "QR", Icon: QrCode },
];

type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string };

function pickFields(g: Greeting): Fields {
  return {
    honoree_name: g.honoree_name ?? "",
    title: g.title ?? "",
    cover_message: g.cover_message ?? "",
    final_message: g.final_message ?? "",
    author_name: g.author_name ?? "",
    letter: g.letter ?? "",
  };
}

type Props = { initialGreeting: Greeting; initialPhotos: Photo[]; email: string };

export function AdminPanel({ initialGreeting, initialPhotos, email }: Props) {
  const supabase = useMemo(() => getBrowserSupabase(), []);
  const greetingId = initialGreeting.id;

  const [fields, setFields] = useState<Fields>(() => pickFields(initialGreeting));
  const [savedFields, setSavedFields] = useState<Fields>(() => pickFields(initialGreeting));
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [savedCaptions, setSavedCaptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialPhotos.map((p) => [p.id, p.caption])),
  );
  const [published, setPublished] = useState(initialGreeting.is_published);
  const [featuredId, setFeaturedId] = useState<string | null>(initialGreeting.featured_photo_id);
  const [musicPath, setMusicPath] = useState<string | null>(initialGreeting.music_path ?? null);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  const [tab, setTab] = useState<Tab>("datos");

  const changedCaptions = photos.filter((p) => (savedCaptions[p.id] ?? "") !== p.caption);
  const dirty = FIELD_KEYS.some((k) => fields[k] !== savedFields[k]) || changedCaptions.length > 0;
  const saving = saveState.status === "saving";

  // Aviso al salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const setField = (key: keyof Fields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    if (saveState.status !== "saving") setSaveState({ status: "idle" });
  };

  /** Guarda textos, pies de foto y (opcionalmente) el estado de publicación. */
  async function saveAll(extra?: { is_published: boolean }): Promise<boolean> {
    setSaveState({ status: "saving" });
    const fieldsSnapshot = { ...fields };
    const captionsSnapshot = changedCaptions.map((p) => ({ id: p.id, caption: p.caption }));
    try {
      const { data, error } = await supabase
        .from("greetings")
        .update({ ...fieldsSnapshot, ...(extra ?? {}) })
        .eq("id", greetingId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("permission");

      const results = await Promise.all(
        captionsSnapshot.map((c) => supabase.from("photos").update({ caption: c.caption }).eq("id", c.id)),
      );
      const captionError = results.find((r) => r.error)?.error;
      if (captionError) throw captionError;

      setSavedFields(fieldsSnapshot);
      setSavedCaptions((prev) => ({ ...prev, ...Object.fromEntries(captionsSnapshot.map((c) => [c.id, c.caption])) }));
      if (extra) setPublished(extra.is_published);
      setSaveState({ status: "saved" });
      return true;
    } catch (err) {
      const msg =
        err instanceof Error && err.message === "permission"
          ? "Esta cuenta no tiene permiso para guardar."
          : friendlyError(err && typeof err === "object" && "message" in err ? (err as { message: string }).message : err);
      setSaveState({ status: "error", message: msg });
      return false;
    }
  }

  async function togglePublished() {
    const next = !published;
    if (next && !fields.honoree_name.trim() && photos.length === 0 && !fields.letter.trim()) {
      if (!window.confirm("La felicitación está casi vacía. ¿Publicarla igualmente?")) return;
    }
    if (!next && !window.confirm("¿Ocultar la felicitación? Quien escanee el QR verá «La sorpresa se está preparando».")) return;
    await saveAll({ is_published: next });
  }

  const statusText =
    saveState.status === "saving"
      ? "Guardando…"
      : saveState.status === "error"
        ? saveState.message ?? "Error al guardar"
        : dirty
          ? "Tienes cambios sin guardar"
          : saveState.status === "saved"
            ? "Todo guardado ✓"
            : "Sin cambios pendientes";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
      {/* Cabecera */}
      <header className="flex items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0">
          <h1 className="font-display text-xl leading-tight">Panel de la felicitación</h1>
          <p className="truncate text-xs text-cocoa">{email}</p>
        </div>
        <SignOutButton compact />
      </header>

      {/* Estado de publicación (siempre visible arriba) */}
      <section
        className={`mx-4 mt-2 rounded-2xl border-2 p-4 ${
          published ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"
        }`}
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          {published ? (
            <Eye className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden />
          ) : (
            <EyeOff className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <p className={`text-lg font-bold ${published ? "text-emerald-800" : "text-amber-800"}`}>
              {published ? "PUBLICADA" : "OCULTA"}
            </p>
            <p className="text-sm leading-snug text-ink/80">
              {published
                ? "Cualquiera que escanee el QR puede verla."
                : "Nadie puede verla todavía. Solo tú (con la sesión iniciada)."}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            role="switch"
            aria-checked={published}
            onClick={togglePublished}
            disabled={saving}
            className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-sand bg-white px-4 font-semibold disabled:opacity-60"
          >
            <span>{published ? "Publicada" : "Oculta"}</span>
            <span
              aria-hidden
              className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition ${
                published ? "bg-emerald-500" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${
                  published ? "left-[1.4rem]" : "left-0.5"
                }`}
              />
            </span>
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-sand bg-white px-4 font-semibold text-ink"
          >
            <ExternalLink className="h-5 w-5" aria-hidden />
            Ver felicitación
          </a>
        </div>
        <p className="mt-2 text-xs text-ink/60">Al cambiar el interruptor también se guardan los cambios pendientes.</p>
      </section>

      {/* Pestañas */}
      <nav
        className="sticky top-0 z-20 mt-4 grid grid-cols-5 gap-1 border-b border-sand bg-cream/95 px-2 pt-2 backdrop-blur"
        role="tablist"
        aria-label="Secciones"
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-t-xl text-[13px] font-semibold transition ${
              tab === id ? "bg-white text-rose-deep shadow-[0_-1px_0_#e8d6bb]" : "text-cocoa"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      <div className="flex-1 bg-white px-4 py-5">
        {tab === "datos" ? (
          <div className="space-y-5">
            <SectionIntro>Estos textos aparecen en la portada y al final de la felicitación.</SectionIntro>
            <TextInput
              label="Nombre de quien cumple años"
              hint="Aparece grande en la portada."
              value={fields.honoree_name}
              onChange={setField("honoree_name")}
              maxLength={60}
            />
            <TextInput
              label="Título (opcional)"
              hint="Una frase corta encima de «Feliz cumpleaños»."
              value={fields.title}
              onChange={setField("title")}
              maxLength={80}
            />
            <TextArea
              label="Mensaje de portada"
              hint="Un saludo corto antes de empezar."
              value={fields.cover_message}
              onChange={setField("cover_message")}
              rows={3}
              maxLength={400}
            />
            <TextArea
              label="Mensaje final"
              hint="Lo último que se lee, junto a la foto destacada."
              value={fields.final_message}
              onChange={setField("final_message")}
              rows={4}
              maxLength={600}
            />
            <TextInput
              label="Nombre de quien dedica"
              hint="La firma de la carta y del final."
              value={fields.author_name}
              onChange={setField("author_name")}
              maxLength={60}
            />
          </div>
        ) : null}

        {tab === "fotos" ? (
          <PhotosSection
            supabase={supabase}
            greetingId={greetingId}
            photos={photos}
            setPhotos={setPhotos}
            featuredId={featuredId}
            setFeaturedId={setFeaturedId}
          />
        ) : null}

        {tab === "carta" ? (
          <div className="space-y-5">
            <SectionIntro>Escribe la carta. Los saltos de línea se respetan tal cual.</SectionIntro>
            <TextArea
              label="Dedicatoria"
              value={fields.letter}
              onChange={setField("letter")}
              rows={14}
              maxLength={8000}
              large
            />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-cocoa">Vista previa (así se verá):</p>
              <div className="rounded-2xl bg-paper p-3 sm:p-5">
                <Letter
                  text={fields.letter}
                  author={fields.author_name}
                  honoree={fields.honoree_name}
                  placeholder="Tu carta aparecerá aquí…"
                />
              </div>
            </div>
          </div>
        ) : null}

        {tab === "musica" ? (
          <MusicSection supabase={supabase} greetingId={greetingId} musicPath={musicPath} setMusicPath={setMusicPath} />
        ) : null}

        {tab === "qr" ? <QrSection /> : null}
      </div>

      {/* Barra inferior fija: guardar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand bg-cream/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          <p
            className={`flex items-center gap-1.5 text-sm font-medium ${
              saveState.status === "error" ? "text-red-700" : dirty ? "text-amber-700" : "text-emerald-700"
            }`}
            role="status"
            aria-live="polite"
          >
            {saveState.status === "error" ? <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> : null}
            {saveState.status === "saved" && !dirty ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
            <span className="min-w-0">{statusText}</span>
          </p>
          <button
            type="button"
            onClick={() => saveAll()}
            disabled={saving || !dirty}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-rose-deep px-5 text-lg font-semibold text-white shadow-sm transition hover:brightness-110 disabled:bg-sand disabled:text-cocoa"
          >
            {saving ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Save className="h-5 w-5" aria-hidden />}
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionIntro({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-cocoa">{children}</p>;
}
