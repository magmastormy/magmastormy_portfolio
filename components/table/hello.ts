/* "Say hello": a postcard from Nanjing that you can write on. */
import { contact, site } from "@/app/content";

const TOPICS = [
  { chip: "A role", subject: "A role for you", hint: "We’re looking for someone who…" },
  { chip: "Research", subject: "About your research", hint: "I read about your segmentation work and…" },
  { chip: "A project", subject: "A project idea", hint: "I want to build something that…" },
  { chip: "Butterflies", subject: "Butterflies", hint: "The other day I saw one that…" },
];

// kept while the page is open, so turning away and back loses nothing
const draft = { topic: -1, text: "" };

const first = site.person.split(" ")[0];
const wings = (name: string, cls: string) => `<span class="hl-bfly ${cls}" style="--img:url(/table/sp-${name}.webp)" aria-hidden="true"><i></i><i></i></span>`;

export function helloCard() {
  const hint = TOPICS[draft.topic]?.hint ?? "Write me a few lines…";
  return `<div class="hl paper-ink"><div class="hl-in">
    <section class="hl-write">
      <h2>${contact.heading}</h2>
      <p class="hl-note hand">${contact.note}</p>
      <div class="hl-topics" role="group" aria-label="What is it about?">${TOPICS.map((t, i) => `<button type="button" data-topic="${i}" aria-pressed="${i === draft.topic}">${t.chip}</button>`).join("")}</div>
      <label class="hl-pad"><span class="hand">Dear ${first},</span><textarea class="hand" rows="4" maxlength="1500" placeholder="${hint}" aria-label="Your message">${draft.text.replace(/</g, "&lt;")}</textarea></label>
      <div class="hl-actions"><button type="button" class="hl-send">Send it <b>→</b></button><button type="button" class="hl-copy">or copy my address</button></div>
      <p class="hl-status" role="status"></p>
    </section>
    <section class="hl-side">
      <div class="hl-franking">
        <div class="hl-stamp"><div class="hl-sky"><span class="hl-orb"></span>${wings("gates", "hl-still")}<small>NANJING</small></div></div>
        <svg class="hl-mark" viewBox="0 0 190 110" aria-hidden="true"><circle cx="55" cy="55" r="48"/><circle cx="55" cy="55" r="36"/><text class="hl-date" x="55" y="50"></text><text class="hl-time" x="55" y="70"></text><path d="M100 34q11-8 22 0t22 0t22 0t22 0M104 50q11-8 22 0t22 0t22 0t18 0M104 66q11-8 22 0t22 0t22 0t18 0M100 82q11-8 22 0t22 0t22 0t22 0"/></svg>
      </div>
      <p class="hl-now hand"></p>
      <address class="hl-address"><span>To</span><b>${site.person}</b><a href="mailto:${contact.email}">${contact.email}</a></address>
      <p class="hl-looking">${site.lookingFor}</p>
      <nav class="hl-links" aria-label="Elsewhere">${contact.links.map((l) => `<a href="${l.href}" target="_blank" rel="noreferrer" data-to="${l.label.toLowerCase()}"><span>${l.label}</span></a>`).join("")}</nav>
    </section>
    ${wings("strategy", "hl-roam")}
  </div></div>`;
}

/** Bring the card to life. Returns a function that stops everything again. */
export function mountHello(card: HTMLElement): () => void {
  const $ = <T extends Element = HTMLElement>(s: string) => card.querySelector(s) as unknown as T;
  const inner = $(".hl-in"), pad = $<HTMLTextAreaElement>("textarea"), send = $<HTMLButtonElement>(".hl-send"), status = $(".hl-status"), roam = $(".hl-roam");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const quit = new AbortController();
  const on = (el: Element, type: string, f: (e: any) => void) => el.addEventListener(type, f, { signal: quit.signal });
  let later = 0, frame = 0, leaving = 0;

  /* ---- the time where the card comes from ---- */
  function tick() {
    const now = new Date();
    const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", ...o }).format(now);
    const time = part({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const hour = +time.slice(0, 2);
    const sky = hour < 5 || hour >= 20 ? "night" : hour < 7 ? "dawn" : hour < 17 ? "day" : "dusk";
    const gap = 8 + now.getTimezoneOffset() / 60;
    const where = gap === 0 ? "Same clock as yours." : `You’re ${Math.abs(gap)} h ${gap > 0 ? "behind" : "ahead of"} me.`;
    const what = hour < 7 ? "I’m probably asleep." : hour < 12 ? "Morning here." : hour < 18 ? "Afternoon here." : "Evening here.";
    $(".hl-date").textContent = part({ day: "2-digit", month: "short" }).toUpperCase();
    $(".hl-time").textContent = time;
    $(".hl-sky").dataset.sky = sky;
    $(".hl-now").textContent = `It’s ${time} in Nanjing. ${what} ${where}`;
  }
  tick();
  const clock = window.setInterval(tick, 10000);

  /* ---- writing ---- */
  on(pad, "input", () => { draft.text = pad.value; });
  card.querySelectorAll<HTMLButtonElement>("[data-topic]").forEach((b) => on(b, "click", () => {
    draft.topic = draft.topic === +b.dataset.topic! ? -1 : +b.dataset.topic!;
    card.querySelectorAll("[data-topic]").forEach((x, i) => x.setAttribute("aria-pressed", String(i === draft.topic)));
    pad.placeholder = TOPICS[draft.topic]?.hint ?? "Write me a few lines…";
    pad.focus({ preventScroll: true });
  }));
  on($(".hl-copy"), "click", () => {
    navigator.clipboard.writeText(contact.email).then(
      () => { status.textContent = "Address copied."; },
      () => { status.textContent = `Write to ${contact.email}`; },
    );
  });

  /* ---- posting: the postmark lands, the card lifts, then the visitor's mail app takes over ---- */
  on(send, "click", () => {
    window.clearTimeout(later);
    const subject = TOPICS[draft.topic]?.subject ?? "Hello from your portfolio";
    const body = `Dear ${first},\n\n${pad.value.trim()}\n`;
    if (!still) {
      $(".hl-mark").animate([{ transform: "scale(2.2) rotate(-30deg)", opacity: 0 }, { transform: "scale(.92) rotate(-8deg)", opacity: 1, offset: 0.7 }, { transform: "scale(1) rotate(-10deg)", opacity: 0.85 }], { duration: 420, easing: "cubic-bezier(.3,0,.2,1)" });
      card.animate([{ transform: "none" }, { transform: "translateY(5px)", offset: 0.2 }, { transform: "translateY(-14px) rotate(-.8deg)", offset: 0.6 }, { transform: "none" }], { duration: 900, delay: 260, easing: "ease-in-out" });
      leaving = performance.now() + 2600;
    }
    later = window.setTimeout(() => {
      const a = document.createElement("a");
      a.href = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      card.appendChild(a);
      a.click();
      a.remove();
      status.textContent = "Over to your mail app: press send there. Nothing opened? Copy my address.";
    }, still ? 0 : 700);
  });

  /* ---- the butterfly: wanders, shies away from the pointer, settles by "send" once you've written ---- */
  let x = inner.clientWidth * 0.62, y = -40, vx = 0, vy = 0, turn = 0, mx = -999, my = -999, goal = { x: inner.clientWidth * 0.5, y: 80 }, until = 0, last = performance.now();
  const perch = () => ({ x: send.offsetLeft + send.offsetWidth + 2, y: send.offsetTop - 4 });
  on(inner, "pointermove", (e: PointerEvent) => { const r = inner.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  on(inner, "pointerleave", () => { mx = my = -999; });
  function fly(now: number) {
    const dt = Math.min(2.5, (now - last) / 16.7);
    last = now;
    const away = Math.hypot(x - mx, y - my), going = now < leaving, settle = pad.value.trim().length > 0 && !going && away > 110;
    if (going) goal = { x: inner.clientWidth + 120, y: -120 };
    else if (settle) goal = perch();
    else if (now > until || Math.hypot(goal.x - x, goal.y - y) < 30) {
      goal = { x: 40 + Math.random() * (inner.clientWidth - 80), y: 30 + Math.random() * (inner.clientHeight - 60) };
      until = now + 2200 + Math.random() * 2600;
    }
    const dx = goal.x - x, dy = goal.y - y, d = Math.hypot(dx, dy) || 1;
    const resting = settle && d < 4;
    if (resting) { vx = vy = 0; x = goal.x; y = goal.y; }
    else {
      const speed = going ? 9 : Math.min(2.4, d / 30 + 0.35);
      vx += ((dx / d) * speed - vx) * 0.05 * dt;
      vy += ((dy / d) * speed - vy) * 0.05 * dt;
      if (away < 110 && !going) { vx += ((x - mx) / (away || 1)) * 0.6 * dt; vy += ((y - my) / (away || 1)) * 0.6 * dt; }
      x += vx * dt;
      y += (vy + Math.sin(now / 130) * (d > 30 ? 0.8 : 0)) * dt;
    }
    const heading = resting ? -24 : (Math.atan2(vy, vx) * 180) / Math.PI + 90;
    turn += ((((heading - turn) % 360) + 540) % 360 - 180) * 0.08 * dt;
    roam.classList.toggle("hl-rest", resting);
    roam.style.transform = `translate(${x - 32}px, ${y - 32}px) rotate(${turn}deg)`;
    frame = requestAnimationFrame(fly);
  }
  if (still) { const p = perch(); roam.style.transform = `translate(${p.x - 32}px, ${p.y - 32}px) rotate(-24deg)`; }
  else frame = requestAnimationFrame(fly);

  return () => { quit.abort(); window.clearInterval(clock); window.clearTimeout(later); cancelAnimationFrame(frame); };
}
