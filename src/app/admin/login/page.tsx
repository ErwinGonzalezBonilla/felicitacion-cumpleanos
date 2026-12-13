import { getSupabaseEnv } from "@/lib/env";
import { LoginForm } from "@/components/admin/LoginForm";
import { NotConfigured } from "@/components/admin/NotConfigured";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  if (!getSupabaseEnv()) return <NotConfigured />;
  return <LoginForm />;
}
