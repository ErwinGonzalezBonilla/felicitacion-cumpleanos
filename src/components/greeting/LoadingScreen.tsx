import { HeartIcon } from "./HeartIcon";

/** Pantalla de carga: corazón latiendo sobre papel. */
export function LoadingScreen({ visible = true }: { visible?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={`paper-bg fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 transition-opacity duration-700 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <HeartIcon className="h-14 w-14 animate-heartbeat text-rose-deep" />
      <p className="font-hand text-2xl text-cocoa">Preparando algo bonito…</p>
    </div>
  );
}
