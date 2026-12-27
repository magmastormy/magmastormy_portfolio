import type { Metadata } from "next";
import Link from "next/link";
import { Prints } from "@/components/about/Prints";
import { readPrints } from "@/components/about/readPrints";
import { ContactFooter } from "@/components/ContactFooter";
import { Reveal } from "@/components/Reveal";
import { Brand, Perch, column } from "@/components/ui";
import { beyond, education, experience, site, stack, story } from "@/app/content";

export const metadata: Metadata = {
  title: "About · magmastormy",
  description: `${site.person}: education, experience and the tools I build with.`,
};

type Row = { years: string; title: string; where: string; note: string };

const h2 = "font-display text-balance text-[clamp(44px,6.2vw,92px)] leading-[0.98] tracking-[-0.035em]";
const section = "relative z-10 scroll-mt-16 pt-24 md:pt-40";

function Timeline({ rows }: { rows: Row[] }) {
  return (
    <ol className="mt-12 md:mt-16">
      {rows.map((r) => (
        <li key={r.title + r.where} data-r className="grid gap-x-10 gap-y-2 border-t border-neutral-200 py-8 md:grid-cols-[13rem_1fr] md:py-10">
          <span className="font-display text-2xl italic leading-tight text-neutral-500 tabular-nums md:text-[28px]">{r.years}</span>
          <div>
            <h3 className="font-display text-[28px] leading-tight tracking-[-0.015em] md:text-4xl">{r.title}</h3>
            <p className="mt-2 text-[15px] text-neutral-500">{r.where}</p>
            <p className="mt-4 max-w-[62ch] text-base leading-[1.7] text-neutral-600">{r.note}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function About() {
  const prints = readPrints();
  const [first, ...more] = story.body;
  return (
    <main className="relative text-neutral-900">
      <section data-section data-label="About" className="pt-10">
        <Reveal className={column}>
          <Perch />
          <Brand />
          <h1 data-r className="font-display mt-24 max-w-[14ch] text-[clamp(50px,8.2vw,128px)] leading-[0.94] tracking-[-0.04em] md:mt-[18svh]">
            A computer scientist who never stopped being a <i>naturalist.</i>
          </h1>
          <div className="mt-16 grid items-start gap-x-14 gap-y-10 md:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-r src="/table/sketch.webp" alt="A pencil drawing of the butterfly that lives on this site" className="w-full max-w-[420px] -rotate-6 dark:opacity-80 dark:invert max-lg:max-w-[260px]" />
            <div>
              <p data-r className="font-display max-w-[34ch] text-[clamp(24px,2.3vw,34px)] leading-[1.32] tracking-[-0.01em]">{first}</p>
              {more.map((p) => (
                <p key={p} data-r className="mt-7 max-w-[62ch] text-[17px] leading-[1.75] text-neutral-600">{p}</p>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {prints.length > 0 && (
        <section id="photographs" data-section data-label="Photographs" className={section}>
          <Reveal className={column}>
            <Perch />
            <h2 data-r className={h2}>Things I stopped for.</h2>
            <Prints prints={prints} />
          </Reveal>
        </section>
      )}

      <section id="experience" data-section data-label="Experience" className={section}>
        <Reveal className={column}>
          <Perch />
          <h2 data-r className={h2}>Work, paid and unpaid.</h2>
          <Timeline rows={experience} />
        </Reveal>
      </section>

      <section id="education" data-section data-label="Education" className={section}>
        <Reveal className={column}>
          <Perch />
          <h2 data-r className={h2}>Two degrees, two cities.</h2>
          <Timeline rows={education} />
        </Reveal>
      </section>

      <section id="stack" data-section data-label="Tool stack" className={section}>
        <Reveal className={column}>
          <Perch />
          <h2 data-r className={h2}>What’s in the bag.</h2>
          <dl className="mt-12 md:mt-16">
            {stack.map((g) => (
              <div key={g.group} data-r className="grid gap-x-10 gap-y-2 border-t border-neutral-200 py-6 md:grid-cols-[13rem_1fr]">
                <dt className="pt-1.5 text-[15px] text-neutral-500">{g.group}</dt>
                <dd className="font-display max-w-[46ch] text-[clamp(20px,1.9vw,27px)] leading-[1.45]">{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <section id="beyond" data-section data-label="Beyond code" className={section}>
        <Reveal className={column}>
          <Perch />
          <h2 data-r className={h2}>Away from the screen.</h2>
          <ul className="mt-10 text-[17px] leading-[1.7] text-neutral-600">
            {beyond.map((b) => (
              <li key={b.k} data-r className="mt-5">
                <span className="font-display mr-3 text-[26px] italic text-neutral-900">{b.k}</span> {b.v}
              </li>
            ))}
          </ul>
          <p data-r className="mt-10 text-[17px]">
            <Link href="/draw" className="border-b-[1.5px] border-[#d8401f] pb-1 transition-colors hover:text-[#d8401f]">Your turn: draw half a wing</Link>
          </p>
        </Reveal>
      </section>

      <ContactFooter />
    </main>
  );
}
