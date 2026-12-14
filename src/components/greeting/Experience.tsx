"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw, EyeOff, Volume2, VolumeX } from "lucide-react";
import type { Greeting, PhotoWithUrl } from "@/lib/types";
import { HeartIcon } from "./HeartIcon";
import { Decorations } from "./Decorations";
import { Letter } from "./Letter";
import { HeartRain } from "./HeartRain";
import { LoadingScreen } from "./LoadingScreen";
import { useBackgroundMusic } from "./useBackgroundMusic";

type Step = "cover" | "gallery" | "letter" | "final";

type Props = { greeting: Greeting; photos: PhotoWithUrl[]; musicUrl?: string | null; preview: boolean };

const primaryBtn =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-rose-deep px-9 py-3 font-display text-lg text-white shadow-[0_10px_24px_-10px_rgba(185,86,106,0.9)] transition hover:brightness-110 active:scale-[0.97] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-rose-deep";

export function Experience({ greeting, photos, musicUrl = null, preview }: Props) {
  const steps = useMemo<Step[]>(() => {
    const list: Step[] = ["cover"];
    if (photos.length > 0) list.push("gallery");
    if (greeting.letter.trim()) list.push("letter");
    list.push("final");
    return list;
  }, [photos.length, greeting.letter]);

  const [step, setStep] = useState<Step>("cover");
  const [round, setRound] = useState(0); // para reiniciar la galería al "Ver de nuevo"
  const [ready, setReady] = useState(false);
  const music = useBackgroundMusic(musicUrl);
  const showMusicButton = music.status === "playing" || music.status === "blocked";

  // Pantalla de carga: espera a las fuentes (máx. 1,8 s) con un mínimo elegante.
  useEffect(() => {
    let cancelled = false;
    const fonts = typeof document !== "undefined" && document.fonts ? document.fonts.ready : Promise.resolve();
    const minDelay = new Promise((r) => setTimeout(r, 700));
    const maxWait = new Promise((r) => setTimeout(r, 1800));
    Promise.all([Promise.race([fonts, maxWait]), minDelay]).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const goTo = useCallback((next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const next = useCallback(() => {
    const i = steps.indexOf(step);
    goTo(steps[Math.min(i + 1, steps.length - 1)]);
  }, [steps, step, goTo]);

  // La música arranca dentro del toque en "Comenzar" (iOS no permite autoplay).
  const begin = useCallback(() => {
    music.start();
    next();
  }, [music, next]);

  const restart = useCallback(() => {
    setRound((r) => r + 1);
    goTo("cover");
  }, [goTo]);

  // Foto destacada; si no se marcó ninguna, la primera de la galería.
  const featured = photos.find((p) => p.id === greeting.featured_photo_id) ?? photos[0] ?? null;
  const stepIndex = steps.indexOf(step);

  return (
    <>
      <LoadingScreen visible={!ready} />
      {step !== "final" ? <Decorations /> : null}
      {step === "final" ? <HeartRain /> : null}

      {preview ? (
        <div className="fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-full bg-ink/90 px-4 py-2 text-sm text-cream shadow-lg backdrop-blur"
          >
            <EyeOff className="h-4 w-4" aria-hidden />
            Vista previa · la felicitación está OCULTA
          </Link>
        </div>
      ) : null}

      <main className={`safe-screen relative z-10 flex flex-col ${preview ? "pt-16" : ""} ${showMusicButton ? "pb-24" : ""}`}>
        {/* Progreso */}
        <nav aria-label="Progreso" className="mx-auto mb-2 flex gap-2">
          {steps.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === stepIndex ? "w-8 bg-rose-deep" : i < stepIndex ? "w-3 bg-rose" : "w-3 bg-sand"
              }`}
            />
          ))}
        </nav>

        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col">
          {step === "cover" ? <Cover greeting={greeting} onStart={begin} /> : null}
          {step === "gallery" ? (
            <Gallery
              key={round}
              photos={photos}
              onDone={next}
              doneLabel={steps.includes("letter") ? "Leer la carta" : "Continuar"}
            />
          ) : null}
          {step === "letter" ? <LetterStage greeting={greeting} onNext={next} /> : null}
          {step === "final" ? <Final greeting={greeting} photo={featured} onRestart={restart} /> : null}
        </div>
      </main>

      {showMusicButton ? (
        <button
          type="button"
          onClick={music.toggleMute}
          aria-pressed={music.muted || music.status === "blocked"}
          aria-label={music.muted || music.status === "blocked" ? "Activar música" : "Silenciar música"}
          className="animate-fade-in fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex h-14 w-14 items-center justify-center rounded-full border border-sand bg-cream/90 text-rose-deep shadow-[0_8px_20px_-8px_rgba(61,43,33,0.5)] backdrop-blur transition active:scale-95"
        >
          {music.muted || music.status === "blocked" ? (
            <VolumeX className="h-6 w-6" aria-hidden />
          ) : (
            <Volume2 className="h-6 w-6" aria-hidden />
          )}
        </button>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */

function Cover({ greeting, onStart }: { greeting: Greeting; onStart: () => void }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 py-6 text-center">
      {greeting.title.trim() ? (
        <p className="animate-fade-up font-body text-sm uppercase tracking-[0.25em] text-cocoa">{greeting.title}</p>
      ) : null}

      <HeartIcon className="anim-delay-1 h-20 w-20 animate-heartbeat text-rose-deep drop-shadow-[0_6px_10px_rgba(185,86,106,0.35)]" />

      <h1 className="anim-delay-1 animate-fade-up font-display text-5xl leading-[1.05] font-semibold text-ink sm:text-6xl">
        Feliz
        <br />
        <span className="italic">cumpleaños</span>
      </h1>

      {greeting.honoree_name.trim() ? (
        <p className="anim-delay-2 animate-fade-up font-hand text-6xl leading-none text-rose-deep sm:text-7xl">
          {greeting.honoree_name}
        </p>
      ) : null}

      {greeting.cover_message.trim() ? (
        <p className="anim-delay-3 animate-fade-up max-w-md whitespace-pre-line text-lg leading-relaxed text-cocoa">
          {greeting.cover_message}
        </p>
      ) : null}

      <div className="anim-delay-4 animate-fade-up pt-2">
        <button type="button" onClick={onStart} className={primaryBtn}>
          Comenzar
          <HeartIcon className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const ROTATIONS = [-2.6, 1.9, -1.3, 2.5, -2, 1.2];

function Gallery({ photos, onDone, doneLabel }: { photos: PhotoWithUrl[]; onDone: () => void; doneLabel: string }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const touch = useRef<{ x: number; y: number } | null>(null);

  const total = photos.length;
  const photo = photos[index];
  const isLast = index === total - 1;

  const go = useCallback(
    (delta: 1 | -1) => {
      const n = index + delta;
      if (n < 0 || n >= total) return;
      setDir(delta);
      setIndex(n);
    },
    [index, total],
  );

  // Precarga de las siguientes imágenes.
  useEffect(() => {
    [index + 1, index + 2, index - 1].forEach((k) => {
      const p = photos[k];
      if (!p) return;
      const img = new Image();
      img.decoding = "async";
      img.src = p.url;
    });
  }, [index, photos]);

  // Flechas del teclado.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  };

  if (!photo) return null;
  const rot = ROTATIONS[index % ROTATIONS.length];

  return (
    <section className="flex flex-1 flex-col items-center gap-5 py-4" aria-roledescription="carrusel" aria-label="Galería de recuerdos">
      <h2 className="animate-fade-up text-center font-display text-3xl text-ink">
        Nuestros <span className="italic text-rose-deep">recuerdos</span>
      </h2>

      <div
        className="relative flex w-full flex-1 touch-pan-y items-center justify-center select-none"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <figure
          key={photo.id}
          className={`polaroid max-w-[88vw] sm:max-w-md ${dir > 0 ? "anim-photo-next" : "anim-photo-prev"}`}
          style={{ ["--rot" as string]: `${rot}deg` }}
        >
          <div
            className={`relative flex items-center justify-center ${
              loaded[photo.id] ? "" : "shimmer min-h-[40dvh] min-w-[60vw] sm:min-w-[20rem]"
            }`}
          >
            <img
              src={photo.url}
              alt={photo.caption || `Recuerdo ${index + 1} de ${total}`}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              draggable={false}
              onLoad={() => setLoaded((l) => ({ ...l, [photo.id]: true }))}
              className={`block max-h-[52dvh] w-auto max-w-full object-contain transition-opacity duration-500 ${
                loaded[photo.id] ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
          <figcaption className="absolute inset-x-3 bottom-2 truncate text-center font-hand text-2xl leading-10 text-cocoa">
            {photo.caption}
          </figcaption>
        </figure>
      </div>

      <div className="flex w-full items-center justify-between gap-4 px-2">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label="Foto anterior"
          className="flex h-14 w-14 items-center justify-center rounded-full border border-sand bg-cream/80 text-cocoa shadow-sm transition active:scale-95 disabled:opacity-30"
        >
          <ChevronLeft className="h-7 w-7" aria-hidden />
        </button>
        <p className="font-display text-lg text-cocoa tabular-nums" aria-live="polite">
          {index + 1} / {total}
        </p>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={isLast}
          aria-label="Foto siguiente"
          className="flex h-14 w-14 items-center justify-center rounded-full border border-sand bg-cream/80 text-cocoa shadow-sm transition active:scale-95 disabled:opacity-30"
        >
          <ChevronRight className="h-7 w-7" aria-hidden />
        </button>
      </div>

      {total > 1 && !isLast ? (
        <p className="text-center text-sm text-cocoa/70">Desliza o usa las flechas</p>
      ) : null}

      <button
        type="button"
        onClick={onDone}
        className={
          isLast
            ? `${primaryBtn} animate-fade-up`
            : "min-h-12 rounded-full px-6 font-display text-cocoa underline decoration-rose underline-offset-4"
        }
      >
        {isLast ? doneLabel : "Saltar"}
      </button>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function LetterStage({ greeting, onNext }: { greeting: Greeting; onNext: () => void }) {
  return (
    <section className="flex flex-1 flex-col items-center gap-8 py-6">
      <h2 className="animate-fade-up text-center font-display text-3xl text-ink">
        Unas palabras <span className="italic text-rose-deep">para ti</span>
      </h2>
      <Letter text={greeting.letter} author={greeting.author_name} honoree={greeting.honoree_name} animate />
      <div className="anim-delay-5 animate-fade-up">
        <button type="button" onClick={onNext} className={primaryBtn}>
          Continuar
          <HeartIcon className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Final({
  greeting,
  photo,
  onRestart,
}: {
  greeting: Greeting;
  photo: PhotoWithUrl | null;
  onRestart: () => void;
}) {
  return (
    <section className="relative flex flex-1 flex-col items-center justify-center gap-7 py-8 text-center">
      {photo ? (
        <div className="animate-fade-up">
        <figure className="polaroid max-w-[78vw] sm:max-w-sm" style={{ ["--rot" as string]: "-2deg" }}>
          <img
            src={photo.url}
            alt={photo.caption || "Foto destacada"}
            decoding="async"
            className="block max-h-[42dvh] w-auto max-w-full object-contain"
          />
          <figcaption className="absolute inset-x-3 bottom-2 truncate font-hand text-2xl leading-10 text-cocoa">
            {photo.caption}
          </figcaption>
        </figure>
        </div>
      ) : (
        <HeartIcon className="h-20 w-20 animate-heartbeat text-rose-deep" />
      )}

      <h2 className="anim-delay-1 animate-fade-up font-display text-4xl leading-tight text-ink">
        ¡Feliz cumpleaños
        {greeting.honoree_name.trim() ? (
          <>
            ,<br />
            <span className="font-hand text-5xl text-rose-deep">{greeting.honoree_name}</span>
          </>
        ) : null}
        !
      </h2>

      {greeting.final_message.trim() ? (
        <p className="anim-delay-2 animate-fade-up max-w-md whitespace-pre-line text-lg leading-relaxed text-cocoa">
          {greeting.final_message}
        </p>
      ) : null}

      {greeting.author_name.trim() ? (
        <p className="anim-delay-3 animate-fade-up font-hand text-3xl text-rose-deep">— {greeting.author_name}</p>
      ) : null}

      <div className="anim-delay-4 animate-fade-up">
        <button type="button" onClick={onRestart} className={primaryBtn}>
          <RotateCcw className="h-5 w-5" aria-hidden />
          Ver de nuevo
        </button>
      </div>
    </section>
  );
}
