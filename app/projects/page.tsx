import type { Metadata } from "next";
import Link from "next/link";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Collection } from "@/components/specimens/Collection";
import { Label, Perch, column } from "@/components/ui";
import { site, specimens } from "../content";

export const metadata: Metadata = {
  title: "Projects — magmastormy",
  description: `The full collection: research, AI tools, products and experiments by ${site.person}.`,
};

/**
 * The full collection. Placeholder layout (the home page's specimen grid) until
 * the dedicated projects design arrives.
 */
export default function Projects() {
  return (
    <main className="relative text-neutral-900">
      <section data-section data-label="Projects" className="relative z-10 pb-12 pt-10 md:pb-16 md:pt-10">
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
            Research, AI tools, products and experiments — each pinned as its own species. Open one to read its notes.
          </p>
          <Collection items={specimens} />
        </Reveal>
      </section>

      <ContactFooter n="02" />
    </main>
  );
}
