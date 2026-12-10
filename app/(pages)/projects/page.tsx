import type { Metadata } from "next";
import Link from "next/link";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Collection } from "@/components/specimens/Collection";
import { Label, Perch, column } from "@/components/ui";
import { shelves, site } from "@/app/content";

export const metadata: Metadata = {
  title: "Projects · magmastormy",
  description: `The full collection: research, AI tools, products and experiments by ${site.person}.`,
};

/**
 * The full collection. Placeholder layout (the home page's specimen grid) until
 * the dedicated projects design arrives.
 */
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
          <h1 data-r className="font-display mt-10 max-w-[20ch] text-4xl leading-[1.08] tracking-[-0.02em] md:text-6xl">
            The full collection.
          </h1>
          <p data-r className="mt-8 max-w-[52ch] text-[15px] leading-[1.75] text-neutral-600">
            Research, AI tools, products and side projects. Each one is pinned as its own species, so open one to read more.
          </p>
        </Reveal>
      </section>

      {/* two shelves: AI first, then software engineering */}
      {shelves.map((shelf, i) => (
        <section
          key={shelf.key}
          id={shelf.key}
          data-section
          data-label={shelf.title}
          className={`py-12 md:py-16 ${i === shelves.length - 1 ? "relative z-10" : ""}`}
        >
          <Reveal className={column}>
            <Perch />
            <Label n={String(i + 2).padStart(2, "0")}>{shelf.title}</Label>
            <Collection items={[...shelf.items]} />
          </Reveal>
        </section>
      ))}

      <ContactFooter n={String(shelves.length + 2).padStart(2, "0")} />
    </main>
  );
}
