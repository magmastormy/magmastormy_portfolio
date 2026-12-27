import type { Metadata } from "next";
import { ContactFooter } from "@/components/ContactFooter";
import { Work } from "@/components/projects/Work";
import { Reveal } from "@/components/Reveal";
import { Brand, Perch, column } from "@/components/ui";
import { site } from "@/app/content";

export const metadata: Metadata = {
  title: "Projects · magmastormy",
  description: `The full collection: research, AI tools, products and experiments by ${site.person}.`,
};

/** Five projects to play with, then the rest as a list. */
export default function Projects() {
  return (
    <main className="relative text-neutral-900">
      <section data-section data-label="Projects" className="pb-24 pt-10 md:pb-32">
        <Reveal className={column}>
          <Perch />
          <Brand />
          <h1 data-r className="font-display mt-24 text-balance text-[clamp(56px,9.4vw,148px)] leading-[0.92] tracking-[-0.04em] md:mt-[20svh]">
            Things I’ve made. <i>Touch&nbsp;them.</i>
          </h1>
          <p data-r className="mt-10 max-w-[46ch] text-lg leading-[1.65] text-neutral-600">
            Five rooms, each with something to play with and a look at the machinery behind it. Six more projects wait at the end.
          </p>
        </Reveal>
      </section>

      <Work />

      <ContactFooter />
    </main>
  );
}
