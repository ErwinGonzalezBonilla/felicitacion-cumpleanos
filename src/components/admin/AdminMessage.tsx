import { AlertTriangle } from "lucide-react";
import { SignOutButton } from "./SignOutButton";

type Props = { title: string; text: string; detail?: string; showSignOut?: boolean };

export function AdminMessage({ title, text, detail, showSignOut }: Props) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-sand bg-white p-6 shadow-sm">
        <AlertTriangle className="h-10 w-10 text-amber-600" aria-hidden />
        <h1 className="font-display text-2xl">{title}</h1>
        <p className="text-base leading-relaxed text-cocoa">{text}</p>
        {detail ? <p className="rounded-lg bg-paper p-3 font-mono text-xs break-words text-cocoa">{detail}</p> : null}
        {showSignOut ? <SignOutButton /> : null}
      </div>
    </main>
  );
}
