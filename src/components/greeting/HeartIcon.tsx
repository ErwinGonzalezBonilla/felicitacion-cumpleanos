type Props = { className?: string; title?: string };

/** Corazón dibujado a mano (SVG), hereda el color con currentColor. */
export function HeartIcon({ className, title }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <path
        fill="currentColor"
        d="M32 56s-21-12.8-21-28.6C11 19.4 16.9 14 23.6 14c3.9 0 6.7 1.9 8.4 4.8 1.7-2.9 4.5-4.8 8.4-4.8C47.1 14 53 19.4 53 27.4 53 43.2 32 56 32 56z"
      />
    </svg>
  );
}
