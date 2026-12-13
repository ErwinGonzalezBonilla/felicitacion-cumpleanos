import { Settings } from "lucide-react";

export function NotConfigured() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-sand bg-white p-6 shadow-sm">
        <Settings className="h-10 w-10 text-cocoa" aria-hidden />
        <h1 className="font-display text-2xl">Falta configurar Supabase</h1>
        <p className="leading-relaxed text-cocoa">
          Añade las variables <code className="rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
          <code className="rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (en Vercel: Settings → Environment
          Variables) y vuelve a desplegar. Las instrucciones están en el README.
        </p>
      </div>
    </main>
  );
}
