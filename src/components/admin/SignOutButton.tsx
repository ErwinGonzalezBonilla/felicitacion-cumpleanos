"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await getBrowserSupabase().auth.signOut();
    } catch {
      // aunque falle la red, salimos igualmente
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className={
        compact
          ? "inline-flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-medium text-cocoa hover:bg-paper"
          : "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-sand bg-white px-5 font-semibold text-ink hover:bg-paper"
      }
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <LogOut className="h-5 w-5" aria-hidden />}
      Cerrar sesión
    </button>
  );
}
