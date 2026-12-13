type Props = {
  text: string;
  author?: string;
  honoree?: string;
  animate?: boolean;
  placeholder?: string;
};

/** La carta sobre papel. La usan la página pública y la vista previa del panel. */
export function Letter({ text, author, honoree, animate = false, placeholder }: Props) {
  const body = text.trim() ? text : placeholder ?? "";
  return (
    <article className={`letter-paper w-full text-ink ${animate ? "anim-letter" : "-rotate-[0.4deg]"}`}>
      {honoree?.trim() ? <p className="letter-text font-semibold text-cocoa">Para {honoree.trim()}:</p> : null}
      <div className={`letter-text ${text.trim() ? "" : "text-cocoa/50 italic"}`}>{body}</div>
      {author?.trim() ? (
        <div className="letter-text mt-[var(--line)] text-right">
          <span className="block text-cocoa">Con todo mi cariño,</span>
          <span className="block text-[1.9rem] font-semibold text-rose-deep">{author.trim()}</span>
        </div>
      ) : null}
    </article>
  );
}
