import type { Metadata } from "next";
import Link from "next/link";
import { Prints } from "@/components/about/Prints";
import { readPrints } from "@/components/about/readPrints";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Label, Perch, column } from "@/components/ui";
import { beyond, education, experience, site, stack, story } from "@/app/content";

export const metadata: Metadata = {
  title: "About · magmastormy",
  description: `${site.person}: education, experience and the tools I build with.`,
};

type Row = { years: string; title: string; where: string; note: string };

function Timeline({ rows }: { rows: Row[] }) {
  return (
    <ol className="mt-12 border-b border-neutral-200">
      {rows.map((r) => (
        <li
          key={r.title + r.where}
          data-r
          className="grid gap-x-8 gap-y-1 border-t border-neutral-200 py-7 md:grid-cols-[9rem_1fr]"
        >
          <span className="text-[11px] tabular-nums uppercase tracking-[0.2em] text-neutral-400">{r.years}</span>
          <div>
            <h3 className="font-display text-2xl tracking-[-0.01em]">{r.title}</h3>
            <p className="mt-1 text-[12px] uppercase tracking-[0.18em] text-neutral-500">{r.where}</p>
            <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-neutral-600">{r.note}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function About() {
  const prints = readPrints();
  // the photographs take a number only when there are some to show
  const no = (n: number) => String(n + (prints.length ? 1 : 0)).padStart(2, "0");
  return (
    <main className="relative text-neutral-900">
      {/* ------------------------------------------------------------ intro */}
      <section data-section data-label="About" className="pb-12 pt-10 md:pb-16 md:pt-10">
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
            <Label n="01">About</Label>
          </div>
          <h1 data-r className="font-display mt-10 max-w-[22ch] text-4xl leading-[1.08] tracking-[-0.02em] md:text-6xl">
            {story.heading}
          </h1>
          <div className="mt-12 grid gap-6 md:grid-cols-3 md:gap-10">
            {story.body.map((p) => (
              <p key={p} data-r className="max-w-[44ch] text-[15px] leading-[1.75] text-neutral-600">
                {p}
              </p>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------------------ photographs */}
      {prints.length > 0 && (
        <section id="photographs" data-section data-label="Photographs" className="scroll-mt-16 py-12 md:py-16">
          <Reveal className={column}>
            <Perch />
            <Label n="02">Photographs</Label>
            <Prints prints={prints} />
          </Reveal>
        </section>
      )}

      {/* -------------------------------------------------------- education */}
      <section id="education" data-section data-label="Education" className="scroll-mt-16 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n={no(2)}>Education</Label>
          <Timeline rows={education} />
        </Reveal>
      </section>

      {/* ------------------------------------------------------- experience */}
      <section id="experience" data-section data-label="Experience" className="scroll-mt-16 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n={no(3)}>Experience</Label>
          <Timeline rows={experience} />
        </Reveal>
      </section>

      {/* ------------------------------------------------------------ stack */}
      <section id="stack" data-section data-label="Tool stack" className="scroll-mt-16 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n={no(4)}>Tool stack</Label>
          <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {stack.map((g) => (
              <div key={g.group} data-r>
                <dt className="border-b border-neutral-200 pb-3 text-[10px] uppercase tracking-[0.28em] text-neutral-400">
                  {g.group}
                </dt>
                <dd className="mt-4 text-[15px] leading-[1.9] text-neutral-800">{g.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {/* ----------------------------------------------------------- beyond */}
      <section id="beyond" data-section data-label="Beyond code" className="relative z-10 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n={no(5)}>Beyond code</Label>
          <dl className="mt-12 grid grid-cols-1 border-t border-neutral-200 sm:grid-cols-3 sm:gap-x-10">
            {beyond.map((b) => (
              <div key={b.k} data-r className="border-b border-neutral-200 py-6">
                <dt className="font-display text-2xl italic">{b.k}</dt>
                <dd className="mt-2 text-[14px] leading-relaxed text-neutral-600">{b.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <ContactFooter n={no(6)} />
    </main>
  );
}
