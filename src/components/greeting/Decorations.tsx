import { HeartIcon } from "./HeartIcon";

// Posiciones fijas (sin aleatoriedad) para que servidor y navegador coincidan.
const SPOTS = [
  { top: "7%", left: "6%", size: 18, r: -14, o: 0.35 },
  { top: "14%", left: "88%", size: 14, r: 12, o: 0.3 },
  { top: "38%", left: "3%", size: 12, r: 8, o: 0.25 },
  { top: "62%", left: "92%", size: 20, r: -8, o: 0.28 },
  { top: "82%", left: "8%", size: 16, r: 18, o: 0.3 },
  { top: "90%", left: "78%", size: 12, r: -20, o: 0.25 },
];

/** Corazoncitos decorativos flotando en el fondo. */
export function Decorations() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {SPOTS.map((s, i) => (
        <span
          key={i}
          className="anim-float absolute text-rose"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            opacity: s.o,
            animationDelay: `${i * 0.7}s`,
            ["--r" as string]: `${s.r}deg`,
          }}
        >
          <HeartIcon className="block h-full w-full" />
        </span>
      ))}
    </div>
  );
}
