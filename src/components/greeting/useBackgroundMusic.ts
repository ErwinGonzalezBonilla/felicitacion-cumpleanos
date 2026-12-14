"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const FADE_SECONDS = 3;

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };
type NavigatorWithAudioSession = Navigator & { audioSession?: { type: string } };

export type MusicStatus = "none" | "ready" | "playing" | "blocked" | "error";

/**
 * Música de fondo:
 * - No suena al cargar: `start()` debe llamarse dentro de un toque (botón "Comenzar"), como exige iOS.
 * - En bucle y con fundido de entrada. El fundido usa Web Audio (iOS ignora `audio.volume`);
 *   si no está disponible, se sube el volumen poco a poco.
 * - Se pausa si la pestaña/app pasa a segundo plano y se reanuda al volver.
 */
export function useBackgroundMusic(url: string | null) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const startedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const [status, setStatus] = useState<MusicStatus>(url ? "ready" : "none");
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);

  // Prepara el elemento de audio (sin reproducir) para que vaya cargando.
  useEffect(() => {
    if (!url) {
      setStatus("none");
      return;
    }
    const audio = new Audio();
    audio.crossOrigin = "anonymous"; // necesario para pasar por Web Audio (Storage permite CORS)
    audio.loop = true;
    audio.preload = "auto";
    audio.setAttribute("playsinline", "");
    audio.src = url;
    audioRef.current = audio;
    setStatus("ready");

    const onError = () => setStatus("error");
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
      startedRef.current = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      void ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
      gainRef.current = null;
    };
  }, [url]);

  const fadeIn = useCallback(() => {
    const audio = audioRef.current;
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(mutedRef.current ? 0 : 1, now + FADE_SECONDS);
      return;
    }
    if (!audio) return;
    const startTime = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - startTime) / (FADE_SECONDS * 1000));
      audio.volume = k;
      if (k < 1) rafRef.current = requestAnimationFrame(step);
    };
    audio.volume = 0;
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    void ctxRef.current?.resume().catch(() => undefined);
    audio
      .play()
      .then(() => {
        setStatus("playing");
        fadeIn();
      })
      .catch((err: unknown) => {
        // NotAllowedError: el navegador la bloqueó; se podrá activar con el botón flotante.
        const name = err instanceof DOMException ? err.name : "";
        setStatus(name === "NotAllowedError" ? "blocked" : "error");
      });
  }, [fadeIn]);

  /** Llamar SIEMPRE dentro del manejador del toque en "Comenzar". */
  const start = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || startedRef.current) return;
    startedRef.current = true;

    try {
      const nav = navigator as NavigatorWithAudioSession;
      if (nav.audioSession) nav.audioSession.type = "playback"; // iOS 16.4+: que suene aunque esté en silencio
    } catch {
      // no soportado
    }

    try {
      const Ctx = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        const source = ctx.createMediaElementSource(audio);
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(ctx.destination);
        ctxRef.current = ctx;
        gainRef.current = gain;
      }
    } catch {
      ctxRef.current = null;
      gainRef.current = null;
    }
    if (!gainRef.current) audio.volume = 0;
    play();
  }, [play]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (status === "blocked") {
      play(); // reintento dentro de un toque
      return;
    }
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(next ? 0 : 1, now, 0.12);
    } else {
      audio.muted = next;
    }
  }, [status, play]);

  // Pausar en segundo plano y reanudar al volver.
  useEffect(() => {
    const onVisibility = () => {
      const audio = audioRef.current;
      if (!audio || !startedRef.current) return;
      if (document.hidden) {
        audio.pause();
      } else if (status === "playing") {
        void ctxRef.current?.resume().catch(() => undefined);
        audio.play().catch(() => setStatus("blocked"));
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [status]);

  return { status, muted, start, toggleMute };
}
