import { ShieldX } from "lucide-react";
import { SignOutButton } from "./SignOutButton";

export function NoPermission({ email }: { email: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-sand bg-white p-6 text-center shadow-sm">
        <ShieldX className="mx-auto h-12 w-12 text-rose-deep" aria-hidden />
        <h1 className="font-display text-2xl">Esta cuenta no tiene permisos</h1>
        <p className="text-base leading-relaxed text-cocoa">
          Has entrado como <strong className="break-all">{email || "usuario desconocido"}</strong>, pero esta cuenta no puede
          editar la felicitación. Pide que te den permiso o entra con otra cuenta.
        </p>
        <SignOutButton />
      </div>
    </main>
  );
}
