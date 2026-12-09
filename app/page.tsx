import Link from "next/link";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Collection } from "@/components/specimens/Collection";
import { Label, Perch, column } from "@/components/ui";
import { about, featured, site, specimens } from "./content";

export default function Home() {
  return (
    <main className="relative text-neutral-900">
      {/* --------------------------------------------- splash → title card */}
      <section className="relative h-svh">
        <div className="pointer-events-none absolute inset-0 z-30">
          {/* while the butterfly loads: a quiet wordmark, so the page is never blank */}
          <p
            data-loader
            aria-hidden="true"
            className="absolute inset-0 grid animate-[loader-in_1.2s_ease_0.25s_both] place-items-center text-[10px] uppercase tracking-[0.5em] text-neutral-400"
          >
            magmastormy
          </p>

          {/* still water: the horizon the butterfly settles above */}
          <span
            data-horizon
            aria-hidden="true"
            className="absolute inset-x-[6%] top-[45%] h-px origin-left bg-neutral-300 opacity-0 md:top-[74%]"
          />

          <div className="absolute inset-x-6 top-[52%] md:inset-x-auto md:left-[52%] md:right-12 md:top-1/2 md:-translate-y-[62%]">
            <p data-welcome data-reveal className="mb-5 hidden text-[10px] uppercase tracking-[0.34em] text-neutral-400 opacity-0">
              Welcome back.
            </p>
            {/* placeholder for the magmastormy wordmark (it writes itself in) */}
            <p
              data-write
              className="font-display text-5xl italic leading-none tracking-[-0.02em] text-neutral-900 [clip-path:inset(0_100%_0_0)] md:text-7xl"
            >
              {site.name}
            </p>
            <h1 data-reveal className="mt-7 text-[12px] font-medium uppercase tracking-[0.34em] text-neutral-900 opacity-0">
              {site.person}
            </h1>
            <p data-reveal className="mt-5 max-w-[42ch] text-[15px] leading-[1.75] text-neutral-600 opacity-0">
              {site.bio}
            </p>
            <p data-reveal className="mt-4 max-w-[46ch] text-[13px] leading-[1.7] text-neutral-500 opacity-0">
              {site.lookingFor}
            </p>
            <a
              data-reveal
              href={site.cv}
              download
              className="pointer-events-auto mt-6 inline-flex items-center gap-2 border-b border-neutral-900 pb-1 text-[11px] font-medium uppercase tracking-[0.26em] text-neutral-900 opacity-0 transition-opacity hover:opacity-60"
            >
              Download CV <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div
            data-reveal
            className="absolute bottom-6 right-6 flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-neutral-500 opacity-0 md:bottom-10 md:right-10"
          >
            Scroll
            <span className="relative block h-8 w-px overflow-hidden bg-neutral-200">
              <span className="absolute inset-x-0 top-0 h-3 animate-[drip_2.2s_ease-in-out_infinite] bg-neutral-700" />
            </span>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- about */}
      <section id="about" data-section data-label="About" className="pb-12 pt-24 md:pb-16 md:pt-32">
        <Reveal className={column}>
          <Perch />
          <Label n="01">About</Label>
          <h2 data-r className="font-display mt-10 max-w-[20ch] text-4xl leading-[1.08] tracking-[-0.02em] md:text-6xl">
            {about.heading}
          </h2>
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
      <section id="work" data-section data-label="Selected projects" className="relative z-10 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n="02">Selected projects</Label>
          <p data-r className="mt-8 max-w-[52ch] text-[15px] leading-[1.75] text-neutral-600">
            A few of my projects, each pinned as its own butterfly species. Open one to see the details.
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

      {/* "Drawn, photographed, made" is hidden until there are real images to show.
          The data lives in content.ts (making); restore the section from git history. */}

      {/* ------------------------------------------- contact + footer, as one */}
      <ContactFooter n="03" />
    </main>
  );
}
