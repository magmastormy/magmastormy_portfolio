import { contact, site } from "@/app/content";

/**
 * Everything lying on the table. It is drawn once on the server and then handed
 * to startTable(), which moves things about directly, so React never re-renders it.
 */
export const markup = `<nav class="sr-only" aria-label="Contact">
  <a href="${site.cv}">CV (PDF)</a> <a href="mailto:${contact.email}">${contact.email}</a>
</nav>
<!-- the splash: a small butterfly circles here until the real one takes over in mid-air -->
<div id="splash" aria-hidden="true"><span class="seed"><img class="l" src="/table/menu-wing.webp" alt="" fetchpriority="high" /><img class="r" src="/table/menu-wing.webp" alt="" /><img class="b" src="/table/menu-body.webp" alt="" fetchpriority="high" /></span></div>
<div id="splash-sky" aria-hidden="true"></div>
<!-- ink roughness for rubber stamps, and a torn edge for paper -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="w" />
    <feDisplacementMap in="SourceGraphic" in2="w" scale="3" result="d" />
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="n" />
    <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.35" result="m" />
    <feComposite in="d" in2="m" operator="in" />
  </filter>
  <filter id="torn"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" /><feDisplacementMap in="SourceGraphic" scale="4" /></filter>
</svg>

<div id="stage">
  <main id="scene">
    <canvas id="doodle" aria-hidden="true"></canvas>
    <canvas id="water" aria-hidden="true"></canvas>
    <div id="things">

      <!-- loose on the paper -->
      <svg class="leaf" style="--x:3%;--y:38%;--r:-32deg;--s:.8" viewBox="0 0 120 130"><use href="#ginkgo" /></svg>
      <svg class="leaf" style="--x:76.5%;--y:90%;--r:24deg;--s:.95" viewBox="0 0 120 130"><use href="#ginkgo" /></svg>
      <svg class="leaf" style="--x:79.5%;--y:14%;--r:150deg;--s:.7" viewBox="0 0 120 130"><use href="#ginkgo" /></svg>
      <svg width="0" height="0" style="position:absolute"><defs>
        <linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c33b" /><stop offset=".7" stop-color="#eeb021" /><stop offset="1" stop-color="#c9a23a" /></linearGradient>
        <g id="ginkgo"></g>
      </defs></svg>

      <!-- sketchbook -->
      <button class="obj" id="o-about" data-open="about" aria-label="About me: open the sketchbook">
        <span class="book">
          <span class="page l">
            <span class="photo"><span class="tape"></span><span class="ph"></span></span>
            <span class="hand n1">Nanjing,<br />most days</span>
          </span>
          <span class="page r">
            <img src="/table/sketch.webp" alt="" draggable="false" />
            <span class="hand n2">hence the butterfly</span>
            <svg class="arrow" viewBox="0 0 60 40"><path d="M4 34C18 30 36 24 46 8m0 0-9 4m9-4 2 10" /></svg>
          </span>
          <span class="spiral"></span>
        </span>
      </button>

      <!-- pencil -->
      <a class="obj" id="o-pencil" href="/draw" draggable="false" aria-label="Draw half a wing, and a small neural network finishes the butterfly"><span class="pencil"><i></i><b></b><em class="tip"></em></span></a>

      <!-- film -->
      <div class="obj deco" id="o-film"><span class="film"><span class="edge">MAGMA 400</span><i style="--f:url(/table/sp-fewshot.webp);--p:12% 22%"></i><i style="--f:url(/table/hero-full.webp);--p:80% 74%"></i><i style="--f:url(/table/sp-strategy.webp);--p:20% 80%"></i><i style="--f:url(/table/sp-architect.webp);--p:78% 26%"></i><i style="--f:url(/table/sp-gates.webp);--p:16% 70%"></i></span></div>

      <!-- passport -->
      <div class="obj" id="o-road" role="button" tabindex="0" data-open="road" aria-label="The road so far: open the passport">
        <span class="pass-under"><em>boarding pass</em><b>WNZ</b><b>NKG</b><i></i></span>
        <span class="passport"><span class="pp-page"></span><span class="pp-cover">
          <span class="pp-t">Passport</span><span class="passport-hint hand">open</span>
          <span class="pp-crest"></span>
          <span class="pp-n">magmastormy</span>
          <span class="pp-chip"></span>
        </span></span>
      </div>

      <!-- porcelain bowl -->
      <div class="obj" id="o-bowl" aria-label="A bowl of water. Stir it."><span class="bowl"><canvas width="300" height="300"></canvas></span></div>

      <!-- letter -->
      <button class="obj" id="o-hello" data-open="hello" aria-label="Say hello: open the letter">
        <span class="envelope"><span class="peek"><i class="hand">hello!</i></span>
          <span class="env-in">
            <span class="hand addr">To whoever<br />found the butterfly</span>
            <span class="postage"><img src="/table/hero-full.webp" alt="" draggable="false" /><b>80分</b></span>
            <svg class="postmark" viewBox="0 0 170 80"><g fill="none" stroke="#26314f" stroke-width="1.6"><circle cx="40" cy="40" r="33" /><circle cx="40" cy="40" r="22" /><path d="M76 22c14-8 24 8 38 0s24 8 38 0M78 34c14-8 24 8 38 0s24 8 38 0M78 46c14-8 24 8 38 0s24 8 38 0M76 58c14-8 24 8 38 0s24 8 38 0" /></g><text x="40" y="43" text-anchor="middle" font-size="9" fill="#26314f">11 DEC</text></svg>
          </span>
        </span>
      </button>

      <!-- specimen drawer -->
      <button class="obj" id="o-work" data-open="work" aria-label="Projects: open the specimen drawer">
        <span class="drawer"><span class="lining" id="lining"></span><span class="glass"></span><span class="knob"></span></span>
      </button>

      <!-- CV -->
      <a class="obj" id="o-cv" href="${site.cv}" target="_blank" aria-label="My CV (PDF)">
        <span class="sheet"><span class="clip"></span><b>Takudzwa Stanley Maguma</b><u style="width:54%"></u><s></s><u></u><u style="width:88%"></u><u style="width:94%"></u><s></s><u style="width:70%"></u><u></u><u style="width:84%"></u><s></s><u style="width:90%"></u><u style="width:60%"></u></span>
      </a>

      <!-- handwritten labels: the navigation -->
      <nav aria-hidden="true">
        <span class="tag hand" id="t-about">about me</span>
        <span class="tag hand" id="t-work">projects</span>
        <span class="tag hand" id="t-road">the road so far</span>
        <span class="tag hand" id="t-hello">say hello</span>
        <span class="tag hand" id="t-cv">my CV</span>
        <span class="tag hand" id="t-draw">draw half a wing</span>
        <span class="tag hand" id="t-find">show it one</span>
        <span class="tag hand" id="t-water"><b>tap the water</b></span>
      </nav>

      <svg id="trail" viewBox="0 0 390 480" aria-hidden="true"><path d="M352 432C396 372 384 286 330 262C290 246 270 292 304 300C346 308 356 232 296 206C268 194 244 196 222 204" /></svg>
      <header id="name">
        <h1 aria-label="magmastormy"><span aria-hidden="true">m</span><span aria-hidden="true">a</span><span aria-hidden="true">g</span><span aria-hidden="true">m</span><span aria-hidden="true">a</span><br /><span aria-hidden="true">s</span><span aria-hidden="true">t</span><span aria-hidden="true">o</span><span aria-hidden="true">r</span><span aria-hidden="true">m</span><span aria-hidden="true">y</span></h1>
        <p class="who">${site.person}</p>
        <p class="what">Software engineer and AI master’s student in Nanjing. <br />I like building things people actually use.</p>
      </header>
    </div>

    <canvas id="foam" aria-hidden="true"></canvas>
    <div id="night" aria-hidden="true"></div>

    <button class="obj" id="o-lamp" aria-label="Lamp: switch between day and night"><span class="arm"></span><span class="shade"></span></button>

    <!-- magnifier -->
    <div class="obj deco" id="o-loupe" role="button" tabindex="0" aria-label="Magnifying glass: show it one butterfly and it finds the rest"><span class="handle"></span><span class="lens"><span class="lens-in"></span></span><span class="rim"></span></div>

    <!-- the butterfly -->
    <div id="bf" aria-hidden="true"><img class="bf-sh" src="/table/hero-shadow.webp" alt="" /><div class="bf-in"><img class="w wl" src="/table/hero-wing.webp" alt="" /><img class="w wr" src="/table/hero-wing.webp" alt="" /><img class="bd" src="/table/hero-body.webp" alt="" /></div></div>
  </main>
</div>

<button id="drain" class="hand" hidden>pull the plug</button>
<div id="veil" hidden><div id="sheet" role="dialog" aria-modal="true"></div><button id="back" class="hand">← back to the table</button><nav id="pages" class="hand" aria-label="Pages"><button type="button" data-page="about">about me</button><button type="button" data-page="road">the road so far</button><button type="button" data-page="work">projects</button><button type="button" data-page="hello">say hello</button></nav></div>`;
