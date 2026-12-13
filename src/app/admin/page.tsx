import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";
import { GREETING_COLUMNS, PHOTO_COLUMNS, type Greeting, type Photo } from "@/lib/types";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { NoPermission } from "@/components/admin/NoPermission";
import { NotConfigured } from "@/components/admin/NotConfigured";
import { AdminMessage } from "@/components/admin/AdminMessage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await getServerSupabase();
  if (!supabase) return <NotConfigured />;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: adminRow, error: adminError } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    return (
      <AdminMessage
        title="No se pudo comprobar tu cuenta"
        text="Puede que la base de datos aún no esté preparada (falta ejecutar la migración SQL) o que no haya conexión."
        detail={adminError.message}
        showSignOut
      />
    );
  }
  if (!adminRow) return <NoPermission email={user.email ?? ""} />;

  const { data: greeting, error: greetingError } = await supabase
    .from("greetings")
    .select(GREETING_COLUMNS)
    .limit(1)
    .maybeSingle<Greeting>();

  if (greetingError || !greeting) {
    return (
      <AdminMessage
        title="Falta la felicitación en la base de datos"
        text="Vuelve a ejecutar el archivo supabase/migrations/0001_init.sql en el SQL Editor de Supabase."
        detail={greetingError?.message}
        showSignOut
      />
    );
  }

  const { data: photos, error: photosError } = await supabase
    .from("photos")
    .select(PHOTO_COLUMNS)
    .eq("greeting_id", greeting.id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<Photo[]>();

  if (photosError) {
    return (
      <AdminMessage title="No se pudieron cargar las fotos" text="Recarga la página en unos segundos." detail={photosError.message} showSignOut />
    );
  }

  return <AdminPanel initialGreeting={greeting} initialPhotos={photos ?? []} email={user.email ?? ""} />;
}
