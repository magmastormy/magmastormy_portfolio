import Link from "next/link";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Collection } from "@/components/specimens/Collection";
import { Label, Perch, column } from "@/components/ui";
import { about, featured, making, site, specimens } from "./content";

export default function Home() {
  return (
    <main className="relative text-neutral-900">
      {/* ---------------------------------------------------------- splash */}
      <section className="relative h-svh">
        <div className="pointer-events-none absolute inset-0 z-30">
          <p
            data-reveal
            className="absolute left-6 top-6 text-[11px] font-medium uppercase tracking-[0.34em] opacity-0 md:left-10 md:top-10"
          >
            {site.name}
          </p>
          {/* one bottom row: the tagline wraps inside its own space, Scroll keeps its own */}
          <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-8 md:inset-x-10 md:bottom-10">
            <p
              data-reveal
              className="max-w-[34ch] text-[10px] uppercase leading-[1.9] tracking-[0.28em] text-neutral-600 opacity-0 [text-shadow:0_0_10px_#fff,0_0_3px_#fff] md:max-w-none"
            >
              {site.tagline}
            </p>
            <div
              data-reveal
              className="flex shrink-0 items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-neutral-500 opacity-0"
            >
              Scroll
              <span className="relative block h-8 w-px overflow-hidden bg-neutral-200">
                <span className="absolute inset-x-0 top-0 h-3 animate-[drip_2.2s_ease-in-out_infinite] bg-neutral-700" />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- about */}
      <section id="about" data-section data-label="About" className="pb-12 pt-24 md:pb-16 md:pt-32">
        <Reveal className={column}>
          <Perch />
          <Label n="01">About</Label>
          <h1 data-r className="font-display mt-10 max-w-[20ch] text-4xl leading-[1.08] tracking-[-0.02em] md:text-6xl">
            {about.heading}
          </h1>
          <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-12">
            {about.body.map((p) => (
              <p key={p} data-r className="max-w-[46ch] text-[15px] leading-[1.75] text-neutral-600">
                {p}
              </p>
            ))}
          </div>
          <dl className="mt-16 grid grid-cols-1 gap-x-12 border-t border-neutral-200 sm:grid-cols-2">
            {about.facts.map((f) => (
              <div key={f.k} data-r className="flex items-baseline justify-between gap-6 border-b border-neutral-200 py-5">
                <dt className="text-[10px] uppercase tracking-[0.26em] text-neutral-400">{f.k}</dt>
                <dd className="text-right text-[14px] text-neutral-800">{f.v}</dd>
              </div>
            ))}
          </dl>
          <Link
            data-r
            href="/about"
            className="group mt-10 inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-neutral-700 transition-colors hover:text-neutral-950"
          >
            Education, experience & tools
            <span aria-hidden="true" className="transition-transform duration-500 group-hover:translate-x-1.5">
              →
            </span>
          </Link>
        </Reveal>
      </section>

      {/* ------------------------------------------------------ collection */}
      <section id="work" data-section data-label="Selected projects" className="py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n="02">Selected projects</Label>
          <p data-r className="mt-8 max-w-[52ch] text-[15px] leading-[1.75] text-neutral-600">
            A few from the collection, each pinned as its own species. Open one to read its notes.
          </p>
          <Collection items={featured} />
          <Link
            data-r
            href="/projects"
            className="group mt-16 inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-neutral-700 transition-colors hover:text-neutral-950"
          >
            See the full collection · {specimens.length} projects
            <span aria-hidden="true" className="transition-transform duration-500 group-hover:translate-x-1.5">
              →
            </span>
          </Link>

        </Reveal>
      </section>

      {/* ---------------------------------------------------------- making */}
      <section id="making" data-section data-label="Drawn & made" className="relative z-10 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n="03">Drawn, photographed, made</Label>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {making.map((m) => (
              <figure key={m.kind} data-r>
                <div className="relative aspect-[4/5] overflow-hidden border border-neutral-200">
                  {m.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.src} alt={m.caption} className="h-full w-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-[10px] uppercase tracking-[0.28em] text-neutral-300">
                      {m.kind}
                    </span>
                  )}
                </div>
                <figcaption className="mt-4 flex items-baseline justify-between gap-4">
                  <span className="text-[10px] uppercase tracking-[0.24em] text-neutral-400">{m.kind}</span>
                  <span className="text-[13px] text-neutral-600">{m.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------- contact + footer, as one */}
      <ContactFooter />
    </main>
  );
}
