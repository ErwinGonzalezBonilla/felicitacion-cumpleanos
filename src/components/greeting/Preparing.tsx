import { HeartIcon } from "./HeartIcon";
import { Decorations } from "./Decorations";

/** Pantalla elegante cuando aún no hay felicitación publicada. */
export function Preparing() {
  return (
    <main className="safe-screen relative flex flex-col items-center justify-center text-center">
      <Decorations />
      <div className="relative z-10 flex max-w-sm flex-col items-center gap-6 animate-fade-up">
        <HeartIcon className="h-16 w-16 animate-heartbeat text-rose-deep" />
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl">
          La sorpresa se está preparando <span className="text-rose-deep">♥</span>
        </h1>
        <p className="font-hand text-2xl text-cocoa">Vuelve muy pronto…</p>
      </div>
    </main>
  );
}
