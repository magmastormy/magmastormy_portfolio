import type { Metadata } from "next";
import Link from "next/link";
import { ContactFooter } from "@/components/ContactFooter";
import { Work } from "@/components/projects/Work";
import { Reveal } from "@/components/Reveal";
import { Label, Perch, column } from "@/components/ui";
import { site, specimens } from "@/app/content";

export const metadata: Metadata = {
  title: "Projects · magmastormy",
  description: `The full collection: research, AI tools, products and experiments by ${site.person}.`,
};

/** Five projects to play with, then the rest as a list. */
export default function Projects() {
  return (
    <main className="relative text-neutral-900">
      <section data-section data-label="Projects" className="pb-4 pt-10 md:pb-6 md:pt-10">
        <Reveal className={column}>
          <Perch />
          <Link
            data-r
            href="/"
            className="text-[11px] font-medium uppercase tracking-[0.34em] text-neutral-900 transition-opacity hover:opacity-60"
          >
            {site.name}
          </Link>
          <div className="mt-14 md:mt-16">
            <Label n="01">Projects</Label>
          </div>
          <h1 data-r className="font-display mt-10 max-w-[20ch] text-balance text-4xl leading-[1.08] tracking-[-0.02em] md:text-6xl">
            Things I’ve made. Touch them.
          </h1>
          <p data-r className="mt-8 max-w-[52ch] text-[15px] leading-[1.75] text-neutral-600">
            Each of these five comes with a small toy that shows the idea behind it. The other six are listed underneath.
          </p>
        </Reveal>
      </section>

      <Work />

      <ContactFooter n={String(specimens.filter((s) => s.toy).length + 3).padStart(2, "0")} />
    </main>
  );
}
