"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, Eye, EyeOff } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { HeartIcon } from "@/components/greeting/HeartIcon";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Escribe tu correo y tu contraseña.");
      return;
    }
    setBusy(true);
    try {
      const { error: authError } = await getBrowserSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        if (/invalid login credentials/i.test(authError.message)) setError("Correo o contraseña incorrectos.");
        else if (/email not confirmed/i.test(authError.message))
          setError("Esta cuenta aún no está confirmada. Hay que confirmarla en Supabase.");
        else setError(`No se pudo entrar: ${authError.message}`);
        setBusy(false);
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Sin conexión. Comprueba internet y vuelve a intentarlo.");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-sand bg-white p-6 shadow-sm"
        noValidate
      >
        <div className="space-y-2 text-center">
          <HeartIcon className="mx-auto h-10 w-10 text-rose-deep" />
          <h1 className="font-display text-2xl">Panel de la felicitación</h1>
          <p className="text-sm text-cocoa">Entra con tu correo y contraseña.</p>
        </div>

        <label className="block space-y-1.5">
          <span className="font-semibold">Correo</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="block min-h-12 w-full rounded-xl border border-sand bg-cream px-4 text-base outline-none focus:border-rose-deep focus:ring-2 focus:ring-rose/40"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-semibold">Contraseña</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block min-h-12 w-full rounded-xl border border-sand bg-cream py-2 pr-14 pl-4 text-base outline-none focus:border-rose-deep focus:ring-2 focus:ring-rose/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-cocoa"
            >
              {showPassword ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </label>

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-rose-deep px-5 text-lg font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <LogIn className="h-5 w-5" aria-hidden />}
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
