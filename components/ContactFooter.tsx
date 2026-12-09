import { contact, site } from "@/app/content";
import { Pond } from "@/components/footer/Pond";
import { LocalTime } from "@/components/LocalTime";
import { Reveal } from "@/components/Reveal";
import { Label, Perch } from "@/components/ui";

/**
 * Contact and footer in one space: a single screen of still water. Every text
 * block is a "lily pad" (data-pad): the pond keeps a calm halo around it and
 * waves bounce off it, so the words stay crisp while the water moves.
 */
export function ContactFooter({ n = "04" }: { n?: string }) {
  return (
    <section id="contact" data-section data-label="Contact" className="relative mt-4 min-h-[100svh] md:mt-8">
      {/* the water reaches up behind the previous section so ripples fade out softly */}
      <Pond className="pointer-events-none absolute inset-x-0 bottom-0 top-[-20svh] z-0 md:top-[-45svh]" />

      <Reveal className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col justify-between gap-16 px-6 py-12 md:px-12 md:pr-64 md:py-16">
        <Perch />
        <div data-pad className="self-start">
          <Label n={n}>Contact</Label>
        </div>

        <div>
          <h2 data-r data-pad className="font-display w-fit text-6xl leading-none tracking-[-0.03em] md:text-8xl">
            {contact.heading}
          </h2>
          <p data-r data-pad className="mt-6 max-w-[52ch] text-[15px] leading-[1.7] text-neutral-500">
            {site.lookingFor}
          </p>
          <div data-r className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-4">
            <a
              data-pad
              href={`mailto:${contact.email}`}
              className="inline-block border-b border-neutral-900 pb-1 text-xl transition-opacity hover:opacity-60 md:text-2xl"
            >
              {contact.email}
            </a>
            <a
              data-pad
              href={site.cv}
              download
              className="inline-flex items-center gap-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.26em] text-neutral-700 transition-colors hover:text-neutral-950"
            >
              Download CV <span aria-hidden="true">↓</span>
            </a>
          </div>
          <p data-r data-pad className="mt-6 w-fit text-[10px] uppercase tracking-[0.28em] text-neutral-400">
            {contact.journey}
          </p>
          <p data-hire-note aria-live="polite" className="mt-3 h-4 text-[10px] uppercase tracking-[0.28em] text-neutral-700 opacity-0" />
        </div>

        <div className="grid gap-10 sm:grid-cols-3">
          <div data-r data-pad className="w-fit">
            <p className="text-[10px] uppercase tracking-[0.28em] text-neutral-400">Elsewhere</p>
            <ul className="mt-4 space-y-2 text-[14px]">
              {contact.links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target={l.href.startsWith("http") ? "_blank" : undefined}
                    rel={l.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="group inline-flex items-center gap-2 transition-opacity hover:opacity-60"
                  >
                    {l.label}
                    <span aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div data-r data-pad className="w-fit">
            <p className="text-[10px] uppercase tracking-[0.28em] text-neutral-400">Based in</p>
            <p className="mt-4 text-[14px] leading-relaxed">
              Nanjing, China
              <br />
              <span className="text-neutral-500">
                Local time <LocalTime />
              </span>
            </p>
          </div>
          <div data-r data-pad className="w-fit">
            <p className="text-[10px] uppercase tracking-[0.28em] text-neutral-400">Currently</p>
            <p className="mt-4 text-[14px] leading-relaxed">
              Founder, Maridali Studio
              <br />
              M.S. Artificial Intelligence, NJUPT
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-6 text-[10px] uppercase tracking-[0.28em] text-neutral-500">
          <span data-pad>
            © {new Date().getFullYear()} {site.person}
          </span>
          <span data-pond-hint data-pad className="order-first w-full text-neutral-400 md:order-none md:w-auto">
            <span className="pointer-coarse:hidden">Move through the water</span>
            <span className="hidden pointer-coarse:inline">Tap the water</span>
          </span>
          <a data-pad href="#" className="transition-colors hover:text-neutral-900">
            Back to top ↑
          </a>
        </div>
      </Reveal>
    </section>
  );
}
