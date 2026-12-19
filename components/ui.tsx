/** Small shared building blocks for every page. */

export function Label({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p data-r className="flex items-center gap-4 text-[10px] font-medium uppercase tracking-[0.3em] text-neutral-400">
      <span className="tabular-nums">{n}</span>
      <span className="h-px w-10 bg-neutral-300" />
      <span>{children}</span>
    </p>
  );
}

/** Where the butterfly lands for a section: the middle of the right gutter, level with the label. */
export function Perch({ className = "top-0" }: { className?: string }) {
  return <span data-perch aria-hidden="true" className={`pointer-events-none absolute right-0 hidden h-10 w-64 md:block ${className}`} />;
}

/** Sections keep a wide right gutter on desktop: that is where the butterfly perches. */
export const column = "relative mx-auto w-full max-w-6xl px-6 md:px-12 md:pr-64";
