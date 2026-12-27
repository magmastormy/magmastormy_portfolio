/* eslint-disable @typescript-eslint/no-explicit-any */
import { about, contact, featured, site, specimens, story } from "@/app/content";
import { followSystem, isDark, setTheme } from "@/lib/theme";
import { runSplash } from "./splash";
import { mountBinder } from "./binder";
import { helloCard, mountHello } from "./hello";
import { makeFinder } from "./finder";
import { dressDesk } from "./theirs";
import { noteHtml, roadMapSvg, roadRows, runDot, thud, type PlaceKey } from "../passport/road";

/** Where "Maridali Studio" links to. Paste the address between the quotes and it becomes a link. */
const STUDIO_URL = "";

/** Bring the table to life. Returns a function that stops everything again. */
export function startTable(host: HTMLElement): () => void {
  const $ = (s: string, r: any = host): any => r.querySelector(s);
  const $$ = (s: string, r: any = host): any[] => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const root = host, docEl = document.documentElement;
  // in development React mounts twice; fresh nodes keep the first run's listeners from answering too
  const untouched = process.env.NODE_ENV === "development" ? host.innerHTML : "";
  const quit = new AbortController();
  let dead = false;
  // everything below stops when the page is left
  const requestAnimationFrame = (f: FrameRequestCallback) => (dead ? 0 : window.requestAnimationFrame(f));
  const addEventListener = (t: string, f: any) => window.addEventListener(t, f, { signal: quit.signal });
  root.style.setProperty("--grain", `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .2 0 0 0 .22 -.03'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")`);

  /* ------------------------------------------------------------- the stage */
  let K = 1, W = 1440, H = 900;
  function fit() {
    const vw = docEl.clientWidth, vh = innerHeight, phone = vw <= 560;
    K = phone ? vw / 390 : Math.min(vw / 1440, vh / 860);
    W = vw / K; H = phone ? 2510 : vh / K;
    const s = $("#scene").style; s.setProperty("--k", K); s.setProperty("--w", W + "px"); s.setProperty("--h", H + "px");
    $("#stage").style.setProperty("--k", K); $("#stage").style.setProperty("--h", H + "px");
  }
  fit();

  /* ginkgo leaves */
  {
    let veins = "";
    for (let i = 0; i <= 22; i++) { const a = (-158 + i * 6.2) * Math.PI / 180; veins += `M60 92Q${60 + Math.cos(a) * 30} ${92 + Math.sin(a) * 36} ${60 + Math.cos(a) * 56} ${92 + Math.sin(a) * 78}`; }
    $("#ginkgo").innerHTML = `<path d="M60 92C40 84 16 72 5 58C2 48 14 30 26 22C34 14 46 12 52 14C55 20 57 30 59 40C62 28 64 20 68 13C78 11 92 16 100 26C110 36 119 48 115 58C104 72 80 84 60 92Z" fill="url(#gk)"/><path d="${veins}" clip-path="path('M60 92C40 84 16 72 5 58C2 48 14 30 26 22C34 14 46 12 52 14C55 20 57 30 59 40C62 28 64 20 68 13C78 11 92 16 100 26C110 36 119 48 115 58C104 72 80 84 60 92Z')" stroke="#b9820f" stroke-opacity=".4" stroke-width=".8" fill="none"/><path d="M60 91C61 104 58 116 52 128" stroke="#b98f2c" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    $$(".leaf").forEach((l) => l.addEventListener("pointerenter", () => { l.style.translate = `${(Math.random() - .5) * 70}px ${(Math.random() - .5) * 50}px`; l.style.rotate = `${Math.random() * 360}deg`; }));
  }

  /* ------------------------------------------------------------- content */
  const ids: Record<string, string> = { "Few-Shot Image Segmentation with Foundation Models": "fewshot", "Architect Pro": "architect", "MultiStrategy EA": "strategy", Gates: "gates" };
  const work = featured.filter((p) => ids[p.title]).map((p) => ({ id: ids[p.title], title: p.title, short: p.short ?? p.title, latin: p.latin, lead: p.summary, notes: p.notes.slice(0, 3), st: p.stack.join(", "), href: p.href ?? p.repo, go: p.href ? "See it" : "See the code" }));
  $("#lining").innerHTML = work.map((w) => `<span class="cell"><img src="/table/sp-${w.id}.webp" alt="" draggable="false"/><span>${w.short}</span></span>`).join("");

  const votes = Array.from({ length: 18 }, (_, i) => { const a = Math.PI + (i / 17) * Math.PI, yes = i % 6 !== 4; return `<path d="M${320 + Math.cos(a) * 250} ${330 + Math.sin(a) * 230}Q${320 + Math.cos(a) * 90} ${330 + Math.sin(a) * 60} 320 330" fill="none" stroke="${yes ? "#c9e265" : "#ffffff30"}" stroke-width="${yes ? 1 + (i % 4) : 1}"/><circle cx="${320 + Math.cos(a) * 250}" cy="${330 + Math.sin(a) * 230}" r="${5 + (i % 4) * 2}" fill="${yes ? "#c9e265" : "none"}" stroke="#c9e265"/>`; }).join("");
  const art = {
    fewshot: `<div class="art seg"><div class="col"><div class="tile"><img src="/table/sp-gates.webp" alt=""/><small>one example</small></div><div class="tile m"><div class="mask" style="--m:url(/table/sp-gates.webp);background:#fff"></div><small style="color:#9aa3b5">its mask</small></div></div><div class="tile" style="background:linear-gradient(200deg,#e7c9a0,#b98558 60%,#7d5a40)"><img src="/table/sp-strategy.webp" alt="" style="rotate:24deg"/><div class="mask" style="--m:url(/table/sp-strategy.webp);rotate:24deg;opacity:.55"></div><small>found in a new photo</small></div></div>`,
    architect: `<div class="art arch"><svg viewBox="0 0 640 400"><rect width="640" height="400" fill="#eef1fb"/><g fill="none" stroke="#4a5bd4" stroke-width="2"><path d="M190 200h60m0 0V92h70m-70 108v108h70M440 92h50v108h40M440 308h50V200"/><path d="M320 200h-70" /></g><g font-family="Inter" font-size="15" font-weight="500"><rect x="40" y="160" width="150" height="80" rx="4" fill="#fff" stroke="#c9d0f2"/><text x="58" y="194" font-family="Ink Free" font-size="17" fill="#1b1917">“draw my</text><text x="58" y="218" font-family="Ink Free" font-size="17" fill="#1b1917">login flow”</text><rect x="320" y="66" width="120" height="52" rx="26" fill="#4a5bd4"/><text x="380" y="97" text-anchor="middle" fill="#fff">Sign in</text><rect x="320" y="174" width="120" height="52" fill="#8b5fd6"/><text x="380" y="205" text-anchor="middle" fill="#fff">Check</text><rect x="320" y="282" width="120" height="52" rx="26" fill="#3aa3c9"/><text x="380" y="313" text-anchor="middle" fill="#fff">Sign up</text><path d="M570 148l58 52-58 52-58-52z" fill="#f4b63f"/><text x="570" y="205" text-anchor="middle" fill="#3b2a05">Home</text></g></svg></div>`,
    strategy: `<div class="art vote"><svg viewBox="0 0 640 400"><rect width="640" height="400" fill="#17261f"/>${votes}<circle cx="320" cy="330" r="30" fill="#c9e265"/><text x="320" y="335" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="#17261f">trade</text></svg></div>`,
    gates: `<div class="art gates"></div>`,
  };
  const panels: any = {
    work: (i = 0) => { const w = work[i], n = work.length; return `<div class="work"><div class="wk-l"><div class="print"><img src="/table/sp-${w.id}.webp" alt=""/>${art[w.id]}</div><div class="wk-t"><h2>${w.title}</h2><p class="latin">${w.latin}</p></div></div><div class="wk-r"><p class="lead">${w.lead}</p><ul>${w.notes.map((n) => `<li>${n}</li>`).join("")}</ul><p class="st">${w.st}</p>${w.href ? `<a class="go" href="${w.href}" target="_blank" rel="noreferrer">${w.go}</a>` : ""}</div></div><nav class="pager" aria-label="Projects"><button data-work="${(i + n - 1) % n}" aria-label="Previous project">←</button><span class="dots">${work.map((x, j) => `<button data-work="${j}" class="${j === i ? "on" : ""}" aria-label="${x.title}" aria-current="${j === i}"></button>`).join("")}</span><button data-work="${(i + 1) % n}" aria-label="Next project">→</button><a class="all" href="/projects">${i + 1} of ${n} · all ${specimens.length} projects</a></nav>`; },
    about: () => {
      const quote = story.body[2]?.match(/Outside of all that[^.]*\./)?.[0] ?? "";
      const studio = (t: string) => (STUDIO_URL ? t.replace("Maridali Studio", `<a href="${STUDIO_URL}" target="_blank" rel="noreferrer">Maridali Studio</a>`) : t);
      const facts = about.facts.filter((f) => f.k === "Studying" || f.k === "Founder of");
      return `<div class="cbook paper-ink"><span class="cb-tag hand">about me</span><svg class="cb-svg" aria-hidden="true" data-along="${about.heading}"></svg><div class="cb-text"><h2 data-b data-a="26" style="--ml:19%">${story.heading}</h2><p data-b class="body" style="--ml:25%">${studio(about.body[0])}<span class="cb-plain">${about.plain}</span></p>${quote ? `<blockquote data-b data-a="22" class="cb-quote" style="--ml:33%">${quote}</blockquote>` : ""}<div data-b class="cb-facts" style="--ml:42%"><dl>${facts.map((f) => `<div><dt>${f.k}</dt><dd>${studio(f.v)}</dd></div>`).join("")}</dl><a class="more" href="/about">The full story</a></div></div><div class="cb-photo"><div class="bigphoto"><span class="tape"></span><span class="ph"></span></div><img class="sk" src="/table/sketch.webp" alt=""/></div></div>`;
    },
    road: () => `<div class="ppspread"><div class="pp-left"><h2 style="font-size:36px">The road so far</h2><ol>${roadRows.map((x) => `<li><span>${x.years}</span><div><b>${x.title}</b><span>${x.where}</span></div></li>`).join("")}</ol><p style="margin-top:20px;font-size:14px"><a class="more" href="/about#experience">All of it, in detail</a></p></div><div class="pp-right"><div class="pp-map">${roadMapSvg("play")}</div><aside class="stamp-note" data-stamp-note aria-live="polite">${noteHtml("chinhoyi")}</aside></div></div>`,
    hello: () => helloCard(),
  };

  /* ------------------------------------------------------------- open / close */
  const veil = $("#veil"), sheet = $("#sheet");
  let opener: any = null, unbind: () => void = () => {};
  // the four sheets are bound together: tabs, arrow keys and a swipe turn between them
  const ORDER = ["about", "road", "work", "hello"];
  let page = "about", lastWork = 0;
  function open(id: string, from?: any, arg?: any) {
    opener = from || opener;
    page = id;
    if (id === "work") arg = lastWork = arg ?? lastWork;
    $$("#pages [data-page]").forEach((tab: any) => tab.setAttribute("aria-current", tab.dataset.page === id ? "page" : "false"));
    if (from) { const r = from.getBoundingClientRect(); sheet.style.setProperty("--ox", `${r.left + r.width / 2 - docEl.clientWidth / 2 + sheet.offsetWidth / 2}px`); sheet.style.transformOrigin = `calc(50% + ${r.left + r.width / 2 - docEl.clientWidth / 2}px) calc(50% + ${r.top + r.height / 2 - innerHeight / 2}px)`; }
    unbind(); sheet.innerHTML = panels[id](arg); if (id === "about") unbind = mountBinder(sheet.querySelector(".cbook")); if (id === "road") runDot(sheet.querySelector(".rm")); if (id === "hello") unbind = mountHello(sheet.querySelector(".hl"));
    sheet.style.animation = from ? "" : "none";
    veil.hidden = false; root.classList.add("away"); if (from) $("#back").focus({ preventScroll: true });
  }
  function close() { unbind(); veil.hidden = true; root.classList.remove("away"); opener?.focus?.({ preventScroll: true }); }
  function turn(id: string, dir = ORDER.indexOf(id) - ORDER.indexOf(page)) {
    if (id === page) return;
    open(id);
    veil.scrollTop = 0;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) sheet.animate([{ transform: `translateX(${Math.sign(dir) * 70}px) rotate(${Math.sign(dir) * 0.7}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
  }
  const step = (d: number) => turn(ORDER[(ORDER.indexOf(page) + d + ORDER.length) % ORDER.length], d);
  let swipe: { x: number; y: number } | null = null;
  veil.addEventListener("touchstart", (e: any) => { swipe = e.touches.length === 1 && !e.target.closest?.("textarea") ?{ x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  veil.addEventListener("touchend", (e: any) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  veil.addEventListener("click", (e: any) => { const tab = e.target.closest("[data-page]"); if (tab) return turn(tab.dataset.page); const stamp = e.target.closest("[data-stamp]");if (stamp) { sheet.querySelector("[data-stamp-note]").innerHTML = noteHtml(stamp.dataset.stamp as PlaceKey); thud(stamp); sheet.querySelectorAll("[data-stamp]").forEach((item: any) => item.setAttribute("aria-pressed", String(item === stamp))); return; } const b = e.target.closest("[data-work]"); if (b) return open("work", null, +b.dataset.work); if (e.target === veil || e.target.closest("#back")) close(); });
  addEventListener("keydown", (e: any) => {
    // while someone is writing, keys belong to the text: Escape only leaves the box
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.key === "Escape") e.target.blur(); return; }
    if (e.key === "Escape") close();
    if (!veil.hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); }
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.stamp && e.target.closest?.("#sheet")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.open && e.target.tagName !== "BUTTON") { e.preventDefault(); open(e.target.dataset.open, e.target); }
  });

  /* ------------------------------------------------------------- the pencil draws on the table */
  let pen: any = null;
  const doodle = $("#doodle"), dctx = doodle.getContext("2d");
  function sizeDoodle() { doodle.width = W; doodle.height = H; }
  function scribble() {
    const r = $(".pencil .tip").getBoundingClientRect(), b = $("#scene").getBoundingClientRect(), x = (r.left - b.left) / K, y = (r.top - b.top) / K;
    if (pen) { dctx.lineCap = "round"; for (let i = 0; i < 2; i++) { const j = () => (Math.random() - .5) * 1.3; dctx.strokeStyle = `rgba(62,57,54,${.3 + Math.random() * .25})`; dctx.lineWidth = 1.3 + Math.random() * 1.5; dctx.beginPath(); dctx.moveTo(pen.x + j(), pen.y + j()); dctx.lineTo(x + j(), y + j()); dctx.stroke(); } }
    pen = { x, y };
  }
  sizeDoodle();

  /* ------------------------------------------------------------- pick things up and move them */
  const phone = () => docEl.clientWidth <= 560;
  $$(".obj").forEach((o) => {
    let st: any = null, dx = 0, dy = 0, moved = false;
    o.addEventListener("pointerdown", (e: any) => { if (e.button || o.id === "o-bowl" || o.id === "o-lamp" || (phone() && o.id !== "o-loupe")) return; if (o.id === "o-loupe" && !lensMounted) cloneForLens(); if (o.id === "o-loupe") { stopped = finder.on || showing; finder.end(); glide++; } moved = false; dx = parseFloat(o.style.getPropertyValue("--dx")) || 0; dy = parseFloat(o.style.getPropertyValue("--dy")) || 0; st = { x: e.clientX, y: e.clientY, dx, dy }; o.setPointerCapture(e.pointerId); });
    o.addEventListener("pointermove", (e: any) => {
      if (!st) return; const mx = e.clientX - st.x, my = e.clientY - st.y; if (!moved && Math.hypot(mx, my) < 6) return;
      moved = true; o.classList.add("drag"); dx = st.dx + mx / K; dy = st.dy + my / K;
      o.style.setProperty("--dx", dx + "px"); o.style.setProperty("--dy", dy + "px"); if (o.id === "o-loupe") lens(); if (o.id === "o-pencil") scribble();
    });
    const up = () => { st = null; pen = null; o.classList.remove("drag"); if (moved && o.id !== "o-loupe" && lensMounted) cloneForLens(); };
    o.addEventListener("pointerup", up); o.addEventListener("pointercancel", up);
    o.addEventListener("click", (e: any) => { if (moved) { e.preventDefault(); moved = false; return; } if (o.dataset.open) open(o.dataset.open, o, 0); if (o.id === "o-loupe" && !stopped) void showOne(); });
    if (phone() && o.id !== "o-loupe" && o.id !== "o-bowl") o.style.touchAction = "auto";
  });
  $("#o-lamp").addEventListener("click", () => { setTheme(!isDark()); if (lensMounted) cloneForLens(); });
  const unfollow = followSystem();

  /* ------------------------------------------------------------- the loupe really magnifies */
  const ZOOM = 2.1;
  const bf0 = () => $("#bf");
  let lensMounted = false;
  function cloneForLens() {
    lensMounted = true;
    const c = $("#things").cloneNode(true); c.removeAttribute("id"); c.style.cssText = "position:absolute;inset:0;pointer-events:none";
    $$("canvas", c).forEach((n) => { const i = new Image(); i.src = $("#o-bowl canvas").toDataURL(); i.style.cssText = "width:100%;height:100%;border-radius:50%;display:block"; n.replaceWith(i); });
    $$("a,button,[tabindex]", c).forEach((n) => n.setAttribute("tabindex", "-1"));
    const l = $(".lens-in"); l.setAttribute("aria-hidden", "true"); l.style.width = W + "px"; l.style.height = H + "px"; const twin = bf0().cloneNode(true); twin.removeAttribute("id"); twin.className = "bf-twin"; l.replaceChildren(c, twin); lens();
  }
  function glass() {
    const o = $("#o-loupe"), dx = parseFloat(o.style.getPropertyValue("--dx")) || 0, dy = parseFloat(o.style.getPropertyValue("--dy")) || 0;
    return { o, dx, dy, x: o.offsetLeft + dx + o.offsetWidth / 2, y: o.offsetTop + dy + o.offsetHeight / 2 };
  }
  function lens() {
    const { o, x: cx, y: cy } = glass();
    $(".lens-in").style.transform = `translate(${o.offsetWidth / 2 - cx * ZOOM}px, ${o.offsetHeight / 2 - cy * ZOOM}px) scale(${ZOOM})`;
  }

  /* ------------------------------------------------------------- show it one butterfly, and it finds the rest */
  let glide = 0, turnNo = 0, showing = false, stopped = false;
  const finder = makeFinder({
    root, scene: $("#scene"), lens: $(".lens-in"),
    size: () => ({ K, W, H }),
    butterfly: () => p,
    research: () => open("work", $("#o-work"), 0),
  });
  /** Move the glass by itself. Resolves false if someone took hold of it first. */
  function slide(dx: number, dy: number, ms: number) {
    const mine = ++glide, a = glass(), t0 = performance.now();
    return new Promise<boolean>((done) => {
      const go = (now: number) => {
        if (dead || mine !== glide) return done(false);
        const t = still ? 1 : clamp((now - t0) / ms, 0, 1), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        a.o.style.setProperty("--dx", a.dx + (dx - a.dx) * e + "px"); a.o.style.setProperty("--dy", a.dy + (dy - a.dy) * e + "px"); lens();
        if (t < 1) requestAnimationFrame(go); else done(true);
      };
      requestAnimationFrame(go);
    });
  }
  /** Lift the glass off the example, back to its own spot, so the mask can be seen. */
  const aside = () => void slide(0, 0, 900);
  const ready = () => !finder.on && !root.classList.contains("splashing") && !moving && veil.hidden && (!water || water.phase === "still");
  const look = () => { const g = glass(); return ready() && finder.start(g.x, g.y); };
  // Only a plain click on the glass starts this. Carrying it about just magnifies:
  // the table is full of butterflies, so starting on a pause or a drop meant it
  // went off all the time. It uses the butterfly under the glass, or picks one.
  async function showOne() {
    if (finder.on) return finder.end();
    if (showing || !ready()) return;
    showing = true;
    try {
      if (!lensMounted) cloneForLens();
      const all = finder.survey().filter((t) => !t.live && !t.crop && (!phone() || Math.abs(t.cy - glass().y) < 420)), g = glass();
      if (!finder.under(g.x, g.y)) {
        const t = all[turnNo++ % all.length];
        if (!t || !(await slide(g.dx + t.cx - g.x, g.dy + t.cy - g.y, 1000))) return;
      }
      if (!look()) return;
      // goes home even if it was ended early, unless someone has picked it up
      const mine = glide; setTimeout(() => { if (mine === glide) aside(); }, 650);
    } finally { showing = false; }
  }
  addEventListener("keydown", (e: any) => {
    if (e.key === "Escape") finder.end();
    if ((e.key === "Enter" || e.key === " ") && e.target.id === "o-loupe") { e.preventDefault(); void showOne(); }
  });

  /* ------------------------------------------------------------- blue-and-white bowl, with real water */
  (async () => {
    const N = 300, cv = $("#o-bowl canvas"), ctx = cv.getContext("2d");
    const b = document.createElement("canvas"); b.width = b.height = N; const x = b.getContext("2d");
    const C = N / 2, blue = "#1f3f9a";
    const g = x.createRadialGradient(C + 26, C - 34, 20, C, C, C); g.addColorStop(0, "#f4f8fb"); g.addColorStop(.62, "#dfe9f1"); g.addColorStop(.86, "#c2d2e0"); g.addColorStop(1, "#eef3f7"); x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.strokeStyle = x.fillStyle = blue; x.lineCap = "round";
    const ring = (r: number, w: number) => { x.lineWidth = w; x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); };
    ring(145, 3); ring(138, 1.2); ring(106, 1.2); ring(101, 2.4); ring(66, 1);
    for (let i = 0; i < 24; i++) { x.save(); x.translate(C, C); x.rotate((i / 24) * Math.PI * 2); x.globalAlpha = .85; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-13, -108); x.quadraticCurveTo(-13, -134, 0, -134); x.quadraticCurveTo(13, -134, 13, -108); x.stroke(); x.beginPath(); x.ellipse(0, -117, 3.2, 7.5, 0, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < 12; i++) { x.save(); x.translate(C, C); x.rotate((i / 12) * Math.PI * 2); x.globalAlpha = .6; x.beginPath(); x.ellipse(0, -84, 4, 11, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(9, -78, 2, 6, .7, 0, 7); x.ellipse(-9, -78, 2, 6, -.7, 0, 7); x.fill(); x.restore(); }
    x.globalAlpha = 1;
    const im = new Image(); im.src = "/table/sketch.webp"; await im.decode();
    const t = document.createElement("canvas"); t.width = t.height = 130; const tx = t.getContext("2d"); tx.drawImage(im, 0, 0, 130, 130); tx.drawImage(im, 0, 0, 130, 130); tx.globalCompositeOperation = "source-in"; tx.fillStyle = blue; tx.fillRect(0, 0, 130, 130); x.drawImage(t, C - 65, C - 68);
    const src = x.getImageData(0, 0, N, N).data, out = ctx.createImageData(N, N), od = out.data;
    const M = 150; let A = new Float32Array(M * M), B = new Float32Array(M * M), energy = 0, run = false;
    const inside = new Uint8Array(M * M); for (let y = 0; y < M; y++) for (let i = 0; i < M; i++) inside[y * M + i] = Math.hypot(i - 74.5, y - 74.5) < 69 ? 1 : 0;
    const draw = () => {
      for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) {
        const mi = (y >> 1) * M + (i >> 1), o = (y * N + i) * 4; let sx = i, sy = y, sp = 0;
        if (inside[mi]) { const gx = A[mi + 1] - A[mi - 1], gy = A[mi + M] - A[mi - M]; sx = clamp(i + gx * 9, 0, N - 1) | 0; sy = clamp(y + gy * 9, 0, N - 1) | 0; sp = clamp((gx - gy) * 46, -34, 90); }
        const s = (sy * N + sx) * 4, wet = inside[mi]; od[o] = src[s] * (wet ? .93 : 1) + sp; od[o + 1] = src[s + 1] * (wet ? .98 : 1) + sp; od[o + 2] = src[s + 2] + sp; od[o + 3] = 255;
      } ctx.putImageData(out, 0, 0);
    };
    const step = () => {
      energy = 0;
      for (let y = 1; y < M - 1; y++) for (let i = 1; i < M - 1; i++) { const k = y * M + i; if (!inside[k]) { B[k] = 0; continue; } const v = ((A[k - 1] + A[k + 1] + A[k - M] + A[k + M]) / 2 - B[k]) * .982; B[k] = v; energy += v * v; }
      [A, B] = [B, A]; draw(); if (energy > .4) requestAnimationFrame(step); else run = false;
    };
    const poke = (e: any, f: number) => { const r = cv.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * M | 0, py = ((e.clientY - r.top) / r.height) * M | 0; for (let y = -4; y <= 4; y++) for (let i = -4; i <= 4; i++) { const k = (py + y) * M + px + i; if (inside[k]) A[k] -= f * Math.max(0, 1 - Math.hypot(i, y) / 4.5); } if (!run) { run = true; requestAnimationFrame(step); } };
    cv.addEventListener("pointermove", (e: any) => poke(e, .9)); cv.addEventListener("pointerdown", (e: any) => poke(e, 5));
    draw();
  })();

  /* ------------------------------------------------------------- the butterfly goes to whatever you point at */
  const bf = $("#bf"), wl = $(".wl"), wr = $(".wr"), shd = $(".bf-sh"), inn = $(".bf-in");
  const home = () => phone() ? { x: 150, y: 138, s: .6, r: -24 } : { x: W / 2 - 10, y: H * .455 - 152, s: .92, r: -7 };
  const perch: any = { "o-about": { x: .78, y: .86, s: .3, r: 22 }, "o-work": { x: .18, y: .02, s: .34, r: -24 }, "o-road": { x: .7, y: .1, s: .32, r: 16 }, "o-hello": { x: .16, y: .06, s: .34, r: -18 }, "o-cv": { x: .78, y: .1, s: .28, r: 18 }, "o-bowl": { x: .88, y: .12, s: .26, r: 40 }, "o-lamp": { x: .3, y: .74, s: .3, r: -30 }, "o-pencil": { x: .72, y: -9.5, s: .28, r: 14 } };
  const p: any = { ...home(), vx: 0, vy: 0, vs: 0, air: 0, ph: 0 };
  let water: any;
  let target: any = null, backAt = 0, lastT = performance.now();
  const base: Record<string, { l: number; t: number; w: number; h: number }> = {};
  const captureBase = () => { for (const id of Object.keys(perch)) { const o = document.getElementById(id); if (o) base[id] = { l: o.offsetLeft, t: o.offsetTop, w: o.offsetWidth, h: o.offsetHeight }; } };
  captureBase();
  const tagFor: any = { "o-about": "t-about", "o-work": "t-work", "o-road": "t-road", "o-hello": "t-hello", "o-cv": "t-cv", "o-loupe": "t-find", "o-pencil": "t-draw" };
  $("#o-loupe").addEventListener("pointerenter", () => $("#t-find").classList.add("on")); $("#o-loupe").addEventListener("pointerleave", () => $("#t-find").classList.remove("on"));
  Object.keys(perch).forEach((id) => {
    const o = document.getElementById(id);
    o.addEventListener("pointerenter", () => { target = id; backAt = 0; if (tagFor[id]) $("#" + tagFor[id]).classList.add("on"); });
    o.addEventListener("pointerleave", () => { backAt = performance.now() + 1800; if (tagFor[id]) $("#" + tagFor[id]).classList.remove("on"); });
    o.addEventListener("focus", () => { target = id; backAt = performance.now() + 4000; });
  });
  function frame(now) {
    if (dead) return;
    requestAnimationFrame(frame);
    const dt = Math.min(.033, (now - lastT) / 1000); lastT = now;
    if (finder.on || (backAt && now > backAt)) { target = null; backAt = 0; }
    let g = home();
    const scared = water && water.phase !== "still" && water.phase !== "pool";
    if (scared) { const a = now / 620; g = { x: W / 2 + Math.cos(a) * 250, y: H * .4 + Math.sin(a * 1.7) * 120, s: 1.12, r: 0 }; }
    else if (water?.phase === "pool" && !target) { const a = now / 2100; g = { x: W / 2 + Math.sin(a) * 120, y: H * .455 - 190 + Math.cos(a * 1.4) * 40, s: .82, r: 0 }; }
    if (target && !scared) { const b = base[target], q = perch[target]; const o = document.getElementById(target); const dx = parseFloat(o?.style.getPropertyValue("--dx") || "0") || 0, dy = parseFloat(o?.style.getPropertyValue("--dy") || "0") || 0; g = b ? { x: b.l + dx + b.w * q.x, y: b.t + dy + b.h * q.y, s: q.s, r: q.r } : g; }
    if (flyers.length) flyOn(now, dt);
    const dist = Math.hypot(g.x - p.x, g.y - p.y);
    const wob = Math.min(1, dist / 160), wx = Math.sin(now / 170) * 46 * wob, wy = Math.cos(now / 230) * 60 * wob - dist * .12;
    p.vx += ((g.x + wx - p.x) * 13 - p.vx * 5.4) * dt; p.vy += ((g.y + wy - p.y) * 13 - p.vy * 5.4) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.s += (g.s - p.s) * (1 - Math.exp(-dt * 4.2));
    const sp = Math.hypot(p.vx, p.vy); p.air += (clamp(sp / 240 + dist / 220, 0, 1) - p.air) * (1 - Math.exp(-dt * 6));
    p.ph += dt * (1.5 + p.air * 30);
    const lean = clamp(p.vx / 24, -34, 34); p.r += ((p.air > .15 ? lean : g.r) - p.r) * (1 - Math.exp(-dt * 5));
    const rest = 8 + 13 * (.5 + .5 * Math.sin(now / 1150)), beat = 34 + 34 * Math.sin(p.ph), a = rest * (1 - p.air) + beat * p.air;
    // The WebGL butterfly takes over after landing. Keep this physics loop as
    // its source of truth, but stop writing invisible fallback DOM each frame.
    if (!root.classList.contains("real")) {
      bf.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s}) rotate(${p.r}deg)`;
      wl.style.transform = `rotateY(${a}deg)`; wr.style.transform = `scaleX(-1) rotateY(${a}deg)`;
      const lift = 10 + p.air * 60 / Math.max(.3, p.s); shd.style.transform = `rotate(${-p.r}deg) translate(${-lift * .8}px,${lift}px) rotate(${p.r}deg) scale(${Math.cos(a * Math.PI / 180) * .3 + .7},1)`; shd.style.opacity = .36 - p.air * .18;
      if (lensMounted) { const tw = $(".bf-twin"); if (tw && !(water && water.phase !== "still")) { tw.style.transform = bf.style.transform; $(".wl", tw).style.transform = wl.style.transform; $(".wr", tw).style.transform = wr.style.transform; $(".bf-sh", tw).style.cssText = shd.style.cssText; } }
    }
  }
  if (still) { const h = home(); bf.style.transform = `translate(${h.x}px,${h.y}px) scale(${h.s}) rotate(${h.r}deg)`; wr.style.transform = "scaleX(-1)"; } else requestAnimationFrame(frame);

  /* ------------------------------------------------------------- the big pool, and the tsunami */
  const bodiesEls: any[] = [...$$("#things > .obj, #things .tag, #things > .leaf, #things h1 span, #things #name p"), $("#o-loupe"), $("#o-lamp")].map((el, i) => ({ el, i, x: 0, y: 0, r: 0, s: 0, vx: 0, vy: 0, vr: 0, vs: 0, light: el.matches("h1 span, .tag, .leaf, p") ? 1.35 : 1, text: el.matches(".tag, p"), fixed: el.id === "o-lamp" }));
  function locate() { const b = $("#scene").getBoundingClientRect(); for (const o of bodiesEls) { const t = o.el.style.transform; o.el.style.transform = ""; const r = o.el.getBoundingClientRect(); o.hx = (r.left + r.width / 2 - b.left) / K; o.hy = (r.top + r.height / 2 - b.top) / K; o.el.style.transform = t; } }
  let moving = false;
  function tossBodies({ phase, dt, now, c, R, swells }: any) {
    if (phase === "still" && !moving && !swells.length) return;
    const cx = c[0] / K, cy = c[1] / K, r = R / K; let busy = false;
    for (const o of bodiesEls) {
      if (o.fixed) continue;
      const dx = o.hx + o.x - cx, dy = o.hy + o.y - cy, d = Math.hypot(dx, dy) || 1;
      const hit = (far: number, amp: number) => { const p = 780 * amp * o.light; o.vx += dx / far * p; o.vy += dy / far * p; o.vr += (Math.random() - .5) * 300 * amp * (o.text ? .25 : 1); o.vs += 2.6 * amp; };
      if (phase === "rush" && !o.hit && r > d) { o.hit = true; hit(d, 1); }
      if (phase === "pool" || phase === "still") for (const s of swells) { const sx = o.hx + o.x - s.x / K, sy = o.hy + o.y - s.y / K, sd = Math.hypot(sx, sy) || 1; s.seen ??= new Set(); if (!s.seen.has(o) && s.R / K > sd) { s.seen.add(o); const p = (phase === "pool" ? 520 : 560) * s.amp * o.light; o.vx += sx / sd * p; o.vy += sy / sd * p; o.vr += (Math.random() - .5) * 160 * (o.text ? .25 : 1); o.vs += 1.4; } }
      const afloat = o.hit && (phase === "rush" || phase === "pool"), spun = o.hit && phase === "drain", k = afloat ? 5.5 : spun ? 9 : 62, f = afloat ? 1.9 : spun ? 3 : 10.5;
      let ax = -o.x * k - o.vx * f, ay = -o.y * k - o.vy * f;
      if (afloat) { ax += Math.sin(now / 900 + o.i * 1.7) * 62; ay += Math.cos(now / 1150 + o.i * 2.3) * 62; }
      if (phase === "drain" && o.hit) { if (r < d + 30) { o.hit = false; } else { const g = 5200 / (d + 130); ax += (-dy / d * g - dx / d * g * .55) * 60 / 10; ay += (dx / d * g - dy / d * g * .55) * 60 / 10; o.vr += (o.text ? 60 : 260) * dt; } }
      if (phase === "still") o.hit = false;
      const ar = -o.r * (afloat ? 4 : 30) - o.vr * (afloat ? 1.6 : 7) + (afloat ? Math.sin(now / 1300 + o.i) * 14 * (o.text ? .4 : 1) : 0), as = -o.s * 60 - o.vs * 6;
      o.vx += ax * dt; o.vy += ay * dt; o.vr += ar * dt; o.vs += as * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt; o.s += o.vs * dt;
      const m = Math.hypot(o.x, o.y), max = spun ? 150 : o.text ? 34 : o.el.matches("h1 span") ? 22 + (o.i * 17) % 34 : 84; if (m > max) { o.x *= max / m; o.y *= max / m; }
      const done = !o.hit && Math.abs(o.x) + Math.abs(o.y) < .3 && Math.abs(o.vx) + Math.abs(o.vy) < 2 && Math.abs(o.r) < .1;
      if (done) { Object.assign(o, { x: 0, y: 0, r: 0, s: 0, vx: 0, vy: 0, vr: 0, vs: 0 }); o.el.style.transform = ""; } else { busy = true; o.el.style.transform = `translate(${o.x.toFixed(2)}px,${o.y.toFixed(2)}px) rotate(${o.r.toFixed(2)}deg) scale(${(1 + o.s * .5).toFixed(4)})`; }
    }
    moving = busy || phase !== "still"; if (!moving) root.classList.remove("afloat");
    // the name turns white as the water reaches it, and back as it leaves
    const nd = Math.hypot(W / 2 - cx, H * .5 - cy); root.classList.toggle("flood", r > nd + 60 && phase !== "still");
  }

  /* the pinned specimens come alive and escape */
  let flyers: any[] = [];
  function escape() {
    if (flyers.length) return; const b = $("#scene").getBoundingClientRect();
    flyers = $$("#things .cell img").map((src, i) => { const r = src.getBoundingClientRect(), el = new Image(); el.src = src.src; el.alt = ""; el.className = "flyer"; $("#scene").append(el); src.classList.add("gone"); const x = (r.left + r.width / 2 - b.left) / K, y = (r.top + r.height / 2 - b.top) / K; return { el, src, i, x, y, hx: x, hy: y, vx: 0, vy: 0, a: 0, t: performance.now() }; });
  }
  function flyOn(now, dt) {
    const back = !water || water.phase === "still" || water.phase === "drain";
    flyers = flyers.filter((f) => {
      const a = now / 1500 + f.i * 1.57, rx = W * .33, ry = H * .3; const gx = back ? f.hx : W / 2 + Math.cos(a) * rx + Math.sin(now / 420 + f.i) * 40, gy = back ? f.hy : H * .45 + Math.sin(a * 1.3) * ry + Math.cos(now / 350 + f.i) * 30;
      const pull = back ? 26 : 7, drag = back ? 8 : 3.6; f.vx += ((gx - f.x) * pull - f.vx * drag) * dt; f.vy += ((gy - f.y) * pull - f.vy * drag) * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      const home = back && Math.hypot(f.hx - f.x, f.hy - f.y) < 7; if (home) { f.el.remove(); f.src.classList.remove("gone"); return false; }
      f.el.style.transform = `translate(${f.x}px,${f.y}px) rotate(${clamp(f.vx / 9, -50, 50)}deg) scale(${back ? 1 : 1.12}) scaleX(${.4 + .6 * Math.abs(Math.cos(now / 95 + f.i))})`; return true;
    });
  }

  async function paintDeep(w, h) {
    const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const x = c.getContext("2d");
    const g = x.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .5, Math.max(w, h) * .72); g.addColorStop(0, "#177f97"); g.addColorStop(.42, "#0d5675"); g.addColorStop(1, "#06263f"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const im = new Image(); im.src = "/table/hero-full.webp"; await im.decode(); const s = Math.max(w * .62, h * .95);
    x.save(); x.translate(w * .5, h * .52); x.rotate(-.16); x.globalAlpha = .5; x.globalCompositeOperation = "luminosity"; x.drawImage(im, -s / 2, -s / 2, s, s); x.globalCompositeOperation = "source-over"; x.globalAlpha = .34; x.drawImage(im, -s / 2, -s / 2, s, s); x.restore();
    const v = x.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, Math.max(w, h) * .7); v.addColorStop(0, "rgba(6,52,76,.30)"); v.addColorStop(1, "rgba(3,22,40,.82)"); x.fillStyle = v; x.fillRect(0, 0, w, h); return c;
  }
  const docW = () => W * K;
  let shake = 0;
  function quake() { const st = $("#stage"); if (shake < .3) { st.style.transform = ""; return; } st.style.transform = `scale(1.025) translate(${(Math.random() - .5) * shake}px,${(Math.random() - .5) * shake}px)`; shake *= .955; requestAnimationFrame(quake); }
  const drainBtn = $("#drain");
  // WebGL water is the heaviest part of the desk. Let the butterfly land and
  // the name appear first; then load the pool in the background. It is always
  // ready before a visitor can naturally reach the water interaction, while
  // removing its shaders and setup work from the critical bundle.
  let waterLoading: Promise<void> | null = null;
  const bootWater = () => {
    if (water || waterLoading) return waterLoading;
    waterLoading = import("./water").then(({ makeWater }) => {
      if (dead) return;
      water = makeWater({
        under: $("#water"), over: $("#foam"), deep: paintDeep, bodies: tossBodies,
        hole: () => [docW() / 2, phone() ? scrollY + innerHeight * .5 : H * K * .5],
        size: () => ({ w: W * K, h: Math.min(H * K, 2600) }),
        onPhase(p: string) {
          if (p === "swell") { locate(); root.classList.add("afloat"); $("#t-water b").textContent = "uh oh"; setTimeout(() => { shake = 5; quake(); }, 700); }
          if (p === "rush") { shake = 20; quake(); doodle.style.opacity = 0; setTimeout(() => { dctx.clearRect(0, 0, W, H); }, 1700); setTimeout(escape, 360); }
          if (p === "pool") { drainBtn.hidden = false; $("#t-water b").textContent = "do it again"; }
          if (p === "drain") drainBtn.hidden = true;
          if (p === "still") { moving = true; doodle.style.opacity = 1; $("#t-water b").textContent = "tap the water"; cloneForLens(); }
        },
      });
    }).catch((err) => {
      waterLoading = null;
      console.error("[water] could not start", err);
    });
    return waterLoading;
  };
  drainBtn.addEventListener("click", () => water?.drain());
  addEventListener("keydown", (e: any) => { if (e.key === "Escape" && veil.hidden) water?.drain(); });
  const at = (e: any) => { const b = $("#stage").getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  let press: any = null;
  $("#scene").addEventListener("pointerdown", (e: any) => { press = e.target.closest(".obj") ? null : { x: e.clientX, y: e.clientY }; });
  // one tap: a huge ripple right across the table. Two taps: the tsunami.
  let tap = { t: 0, x: 0, y: 0 };
  $("#scene").addEventListener("click", (e: any) => {
    if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8 || e.target.closest(".obj")) return;
    if (!water) { void bootWater(); return; }
    const now = performance.now(), twice = now - tap.t < 420 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 60, [x, y] = at(e);
    tap = { t: twice ? 0 : now, x: e.clientX, y: e.clientY };
    if (twice || water.phase === "pool") return water.strike(x, y);
    if (water.phase !== "still") return;
    if (!moving) locate();
    root.classList.add("afloat");
    water.wave(x, y);
    $("#t-water b").textContent = "now tap twice";
  });
  let lm = { x: 0, y: 0 };
  $("#scene").addEventListener("pointermove", (e: any) => { // a fingertip's worth of ripple follows the pointer
    if (!water || e.pointerType === "touch") return; const d = Math.hypot(e.clientX - lm.x, e.clientY - lm.y), pool = water.phase === "pool"; if (d < (pool ? 10 : 26)) return; lm = { x: e.clientX, y: e.clientY };
    if (pool) water.quietly(); if (!pool && e.target.closest(".obj")) return; const [x, y] = at(e); water.drop(x, y, pool ? 13 : 8, pool ? .24 : .12);
  });

  addEventListener("resize", () => { finder.end(); fit(); sizeDoodle(); cloneForLens(); water?.resize(); captureBase(); });
  // typing "hire" anywhere (see EasterEggs) opens the letter
  addEventListener("hire", () => open("hello", $("#o-hello")));

  // the splash covers all of this, then sets its butterfly down where ours waits
  void dressDesk(host);
  const endSplash = runSplash(
    host,
    () => ({ x: p.x * K, y: p.y * K - window.scrollY, s: (p.s * K * 400) / 1200, r: p.r, air: p.air }),
    (real) => { root.classList.remove("splashing"); root.classList.toggle("real", real); void bootWater(); setTimeout(() => { if (!dead && !lensMounted) cloneForLens(); }, 900); },
    // rings under every wingbeat, strongest while it is resting above the water
    (x, y, span, air) => { if (!water || water.phase === "rush" || water.phase === "drain") return; water.drop(x, y + window.scrollY, clamp(span * .075, 9, 30), air > .25 ? .2 + .22 * air : .5); },
  );

  return () => { dead = true; finder.stop(); endSplash(); quit.abort(); unfollow(); water?.stop(); if (untouched) host.innerHTML = untouched; };
}
