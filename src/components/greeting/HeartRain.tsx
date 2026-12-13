import { HeartIcon } from "./HeartIcon";

const COUNT = 26;

/** Lluvia de corazones (solo CSS, posiciones deterministas). */
export function HeartRain() {
  return (
    <div aria-hidden className="heart-rain">
      {Array.from({ length: COUNT }, (_, i) => {
        const size = 12 + ((i * 11) % 20);
        return (
          <span
            key={i}
            style={{
              left: `${(i * 37 + 7) % 100}%`,
              width: size,
              height: size,
              animationDuration: `${7 + ((i * 7) % 6)}s`,
              animationDelay: `${((i * 0.83) % 7).toFixed(2)}s`,
              ["--sway" as string]: `${i % 2 ? "" : "-"}${14 + ((i * 5) % 30)}px`,
              ["--o" as string]: `${0.45 + ((i * 13) % 45) / 100}`,
              color: i % 3 === 0 ? "var(--color-rose-deep)" : i % 3 === 1 ? "var(--color-rose)" : "#efc3c0",
            }}
          >
            <HeartIcon className="block h-full w-full" />
          </span>
        );
      })}
    </div>
  );
}
