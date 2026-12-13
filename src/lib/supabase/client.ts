import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";

let browserClient: SupabaseClient | null = null;

/** Cliente de Supabase para el navegador (anon key + sesión en cookies). */
export function getBrowserSupabase(): SupabaseClient {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error("Falta configurar Supabase (variables de entorno).");
  }
  browserClient ??= createBrowserClient(env.url, env.anonKey);
  return browserClient;
}
