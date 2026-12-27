import Link from "next/link";
import { site } from "@/app/content";

/** Small shared building blocks for every page. */

/** The name, in the same hand as on the desk. It leads back there. */
export function Brand() {
  return (
    <Link data-r href="/" className="font-display inline-block py-2 text-[26px] italic leading-none tracking-[-0.02em] text-neutral-900 transition-colors hover:text-[#d8401f]">
      {site.name}
    </Link>
  );
}

/** Where the butterfly lands for a section: the middle of the right gutter, level with the heading. */
export function Perch({ className = "top-0" }: { className?: string }) {
  return <span data-perch aria-hidden="true" className={`pointer-events-none absolute right-0 hidden h-10 w-64 md:block ${className}`} />;
}

/** Sections keep a wide right gutter on desktop: that is where the butterfly perches. */
export const column = "relative mx-auto w-full max-w-[86rem] px-6 md:px-12 md:pr-64";
