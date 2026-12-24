/**
 * All site copy lives here. Facts were gathered from the projects in
 * D:\MoneyBuildersProject — edit anything that is out of date.
 */

export const site = {
  name: "magmastormy",
  person: "Takudzwa Stanley Maguma",
  tagline: "AI master’s student · CS graduate · founder, Maridali Studio",
  /** what I'm looking for: one plain line, shown on the title card and in Contact */
  lookingFor: "Open to AI, machine learning, software engineering and full-stack roles from mid-2027. Internships, full-time or freelance, remote or on-site.",
  cv: "/Takudzwa-Stanley-Maguma-CV.pdf",
  /** the title card, beside the butterfly */
  bio: "Software engineer and AI master’s student in Nanjing. I like building things people actually use, and I sweat the small details.",
};

export const about = {
  heading: "I’m from Chinhoyi. These days I’m in Nanjing.",
  body: [
    "I grew up in Zimbabwe, did my computer science degree in Wenzhou, and I’m now doing a master’s in AI at NJUPT. My research is few-shot semantic segmentation: getting large pretrained vision models to outline a new kind of object, pixel by pixel, from only one or a few labelled examples and without retraining them.",
    "I also run Maridali Studio, where I design and build software for clients from start to finish, and I use AI tools a lot in that work. When I’m not coding, I’m usually drawing, taking photos, or outside looking for butterflies.",
  ],
  /** the research line above, for people outside the field */
  plain: "In plain words: show a computer one photo of something it has never seen, and it finds that thing in other pictures.",
  facts: [
    { k: "Based in", v: "Nanjing, China" },
    { k: "Founder of", v: "Maridali Studio" },
    { k: "Studying", v: "M.S. Artificial Intelligence, NJUPT" },
    { k: "From", v: "Zimbabwe · English, Chinese (learning)" },
  ],
};

/**
 * The pages, for the nav on every page and for the butterfly's menu. Under the
 * page you're on, the butterfly also lists that page's sections.
 */
export const nav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
];

/* ------------------------------------------------------------------ */
/* About page                                                          */
/* ------------------------------------------------------------------ */

export const story = {
  heading: "A computer scientist who never stopped being a naturalist.",
  body: [
    "I left Zimbabwe to study in China, and I’ve been on the move ever since. Four years of computer science at Wenzhou University taught me the basics properly: algorithms, data mining, software engineering. It also taught me to test things until they break.",
    "I learned a lot outside class too. I tested e-commerce sites, sold industrial valves to buyers in Africa, and during an internship I built the real-time features of a live-streaming platform, front end and back end. Now at NJUPT I research how to get large vision models to segment objects they’ve never been trained on, from just one labelled example and without retraining.",
    "Maridali Studio is my own practice. I take products from the first sketch to something running for real, and many of them use language models. I use AI coding tools every day, but I still write and review the important parts myself. Outside of all that, I’m usually somewhere with a sketchbook or a camera.",
  ],
};

export const education = [
  {
    years: "2025–2027",
    title: "M.S. Artificial Intelligence",
    where: "Nanjing University of Posts and Telecommunications · Nanjing",
    note: "Expected July 2027. Research in few-shot image segmentation with foundation models. Deep Learning, Computer Vision, Pattern Recognition, Advanced Machine Learning.",
  },
  {
    years: "2021–2025",
    title: "B.S. Computer Science",
    where: "Wenzhou University · Wenzhou",
    note: "Data Structures and Algorithms, Advanced Algorithms, Machine Learning, Advanced Data Mining, Software Engineering, Linear Algebra; C, Python and Java.",
  },
];

export const experience = [
  {
    years: "Present",
    title: "Founder",
    where: "Maridali Studio · independent",
    note: "My own design and development practice. I build custom software for clients, from the interface down to the servers.",
  },
  {
    years: "Present",
    title: "Technology lead",
    where: "CYCi, Christian Youth Club · Lesotho",
    note: "I lead the technology department and the team building CYCi’s website, member hub and back office.",
  },
  {
    years: "2025",
    title: "Software engineer intern",
    where: "Project Antioch · live-streaming platform, remote",
    note: "I was hired for the front end but ended up working across the whole stack, building features that were ready to merge into the main system. That included real-time Q&A and voting in Next.js and React, a proxy streaming setup, and tuning performance for heavy traffic.",
  },
  {
    years: "2023–2025",
    title: "Community assistant",
    where: "Wenzhou University",
    note: "I looked after student housing welfare and was the go-between for students and the university. I received an official alumni certificate for the role.",
  },
  {
    years: "2024",
    title: "Sales intern",
    where: "Wenzhou Hede Valve Co., Ltd.",
    note: "I sold valves through Alibaba International Station and cold outreach, handling every step from enquiry to signed contract. I won three long-term accounts and helped open up Kenya and South Africa within three months.",
  },
  {
    years: "2023",
    title: "Freelance software tester",
    where: "citystationers.co.za · skyrisecelebrity.com · remote",
    note: "I tested e-commerce and social platforms by hand, end to end, and suggested a batch-upload feature that made adding store items much faster.",
  },
];

export const stack = [
  { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Java", "C / C++", "Rust", "Dart", "SQL"] },
  { group: "AI & machine learning", items: ["PyTorch", "TensorFlow", "scikit-learn", "Vision Transformers", "LoRA", "Few-shot learning", "XGBoost · LightGBM · CatBoost"] },
  { group: "Building with AI", items: ["Claude API", "OpenAI API", "Zhipu GLM", "Agent workflows", "Prompt engineering", "Claude Code", "Codex"] },
  { group: "Interface", items: ["React", "Next.js", "Vite", "Zustand", "Tailwind CSS", "three.js", "anime.js"] },
  { group: "Backend & data", items: ["Node.js", "Express", "REST APIs", "PostgreSQL", "MongoDB", "Redis", "Prisma", "Supabase"] },
  { group: "Platform & tools", items: ["Docker", "Git", "Linux", "Vercel", "Tauri", "Flutter", "Mermaid.js"] },
];

export const beyond = [
  { k: "Drawing", v: "Pencil and ink, mostly from life." },
  { k: "Photography", v: "Nature up close: wings, leaves, light." },
  { k: "Butterflies", v: "Hence the butterfly." },
];

import type { Look } from "@/components/specimens/species";

/**
 * Featured projects are pinned as specimens: each gets its own generated
 * butterfly (`look` re-tints and re-seeds the wing art) and a Latin name.
 */
export type Specimen = {
  title: string;
  /** for menus and labels, when the title is long */
  short?: string;
  latin: string;
  kind: string;
  year: string;
  summary: string;
  role: string;
  stack: string[];
  notes: string[];
  look: Look;
  /** a live site or product page */
  href?: string;
  /** source code */
  repo?: string;
  /** shown on the home page; the full collection lives on /projects */
  featured?: boolean;
  /** a main project on /projects: the small thing to play with that shows its idea */
  toy?: "segment" | "diagram" | "votes" | "focus" | "ledger";
};

export const specimens: Specimen[] = [
  {
    title: "Few-Shot Image Segmentation with Foundation Models",
    short: "Few-Shot Segmentation",
    toy: "segment",
    featured: true,
    latin: "Paucis exemplis",
    kind: "Research · NJUPT",
    year: "Since 2025",
    summary: "Getting large vision models to segment objects they’ve never been trained on, from just one labelled example and without retraining.",
    role: "Master’s research",
    stack: ["Computer Vision", "Few-Shot Learning", "Semantic Segmentation", "Foundation Models", "DINOv2", "Segment Anything (SAM)", "PyTorch", "Experimental Design"],
    notes: [
      "My MSc research at Nanjing University of Posts and Telecommunications looks at few-shot semantic segmentation: outlining a new kind of object in an image when the model has seen only one or a few labelled examples of it.",
      "I build pipelines on top of large pretrained vision models (DINOv2 and Meta’s Segment Anything Model) and keep those models frozen, so nothing large is retrained.",
      "The work does three things. It explains why a common shortcut, compressing these models into smaller trained students, loses accuracy on new classes. It makes the frozen pipeline more accurate at almost no extra cost. And it adds a lightweight learned step that improves the final output.",
      "Every experiment had its success criteria fixed before it ran, and comparisons against published methods were run on identical test data. A journal paper is in preparation.",
    ],
    look: { warm: { h: 160, s: 0.85 }, cool: { h: -30, s: 1.2 }, base: { h: 190, s: 0.6 }, seed: 23, stretch: 1.08 },
  },
  {
    title: "Architect Pro",
    toy: "diagram",
    featured: true,
    latin: "Architectus clarus",
    kind: "AI tooling",
    year: "Since 2025",
    summary: "A diagram studio that uses AI to turn plain language, long essays or diagram code into editable system diagrams.",
    role: "Solo design & engineering",
    stack: ["React", "LLM APIs", "Mermaid", "Kroki", "D3", "Clerk"],
    notes: [
      "Streams tokens in real time for short prompts, and runs concept extraction on long-form text.",
      "An auto-repair loop validates generated Mermaid code and retries up to five times.",
      "A quality optimiser scores every diagram and fixes it automatically when the score drops.",
      "There’s a visual canvas editor on top. It’s still in development, and it’s where I try out new ways of working with LLMs.",
    ],
    look: { warm: { h: 245, s: 0.75 }, cool: { h: -12, s: 1.15 }, base: { h: 205, s: 0.55, l: 0.02 }, seed: 5, stretch: 1.1 },
  },
  {
    title: "MultiStrategy EA",
    toy: "votes",
    repo: "https://github.com/magmastormy/metatrader-multistrategy-ea",
    featured: true,
    latin: "Mercator consensus",
    kind: "Quant · machine learning",
    year: "2025–2026",
    summary: "An automated trading system where more than 15 strategies have to agree before it places a trade.",
    role: "Personal project",
    stack: ["MetaTrader 5", "Python", "CatBoost", "XGBoost", "LightGBM", "ZeroMQ"],
    notes: [
      "Strategy modules in three tiers (institutional, structure, indicator) vote with weights, so no single strategy can open a trade on its own.",
      "A layered pre-trade risk gate: correlation, exposure, drawdown, spread, session and market regime.",
      "Tuned per asset class across forex, metals, indices and 18 synthetic-index families, with a Python ML bridge to per-class model ensembles.",
      "It has been profitable over long stretches of testing.",
    ],
    look: { warm: { h: 22, s: 1.1, l: 0.02 }, cool: { h: -90, s: 1.0 }, base: { h: 120, s: 0.45, l: -0.02 }, seed: 29, stretch: 0.95 },
  },
  {
    title: "AI-Image Detection",
    latin: "Spectrum veritatis",
    kind: "Computer vision",
    year: "2026",
    summary: "Telling real photographs from AI-generated images by the traces they leave in the frequency domain.",
    role: "Course project, NJUPT",
    stack: ["Python", "TensorFlow", "FFT"],
    notes: [
      "Extracts frequency-spectrum (FFT) signatures from each image.",
      "Real photos and images from GANs or diffusion models leave different traces in the spectrum, and the model learns to tell them apart.",
      "The whole pipeline, from feature extraction to classification.",
    ],
    look: { warm: { h: 220, s: 0.55, l: 0.04 }, cool: { h: 40, s: 0.6 }, base: { h: 230, s: 0.35, l: -0.02 }, seed: 26, stretch: 1.12 },
  },
  {
    title: "Gates",
    toy: "focus",
    href: "https://axiom-engineering-studio.vercel.app/work/gates-focus-enforcement",
    featured: true,
    latin: "Custos silentii",
    kind: "Desktop app",
    year: "Since 2024",
    summary: "A desktop app that helps you focus by blocking distractions and keeping your sessions and schedule on track.",
    role: "Design & engineering",
    stack: ["Tauri", "Rust", "React", "TypeScript", "Windows APIs"],
    notes: [
      "Focus enforcement with website and app blocking, and session management.",
      "Scheduling, Pomodoro automation and analytics.",
      "Real-time UI sync across multiple windows, over Rust–TypeScript IPC.",
      "Uses the Windows APIs for the system-level parts, so the blocking actually holds.",
    ],
    look: { warm: { s: 0.1, l: 0.06 }, cool: { h: 6, s: 1.25 }, base: { h: 195, s: 0.5 }, seed: 11, stretch: 1.0 },
  },
  {
    title: "Mutapa",
    toy: "ledger",
    latin: "Mutapa pecunia",
    kind: "Fintech",
    year: "2026",
    summary: "A mobile payment platform for Zimbabwe, built along the lines of Alipay and WeChat Pay.",
    role: "Founder, Maridali Studio",
    stack: ["Flutter", "Node.js", "Signed ledger"],
    notes: [
      "A multi-currency wallet that holds US dollars and ZiG side by side.",
      "Merchant payments, with a merchant directory operators can add, activate and suspend.",
      "Every payment goes into a signed ledger that can be audited, so a receipt always counts as proof.",
      "Next on the roadmap: bills, airtime top-up and cash-out rails.",
    ],
    look: { warm: { h: 16, s: 1.05, l: 0.03 }, cool: { h: -72, s: 0.9 }, base: { h: 8 }, seed: 3, stretch: 1.04 },
  },
  {
    title: "CYCi Web System",
    latin: "Communitas iuvenum",
    kind: "Platform · Lesotho",
    year: "2026",
    summary: "The website, member hub and back office for CYCi, the Christian Youth Club in Lesotho.",
    role: "Technology lead, CYCi",
    stack: ["Next.js", "Payload CMS", "PostgreSQL", "Google Cloud", "Firebase Auth", "Vercel"],
    notes: [
      "Three surfaces in one app: the public site, an authenticated resource hub and the Payload back office.",
      "Hosted close to its users, with functions in Cape Town and the database in Google Cloud’s Johannesburg region.",
      "One shared sign-in with the CYCi youth app through Firebase Auth.",
      "Built by a small team working in parallel from written architecture plans.",
    ],
    look: { warm: { h: 78, s: 0.9 }, cool: { h: -28, s: 1.05 }, base: { h: 40, s: 0.7 }, seed: 14, stretch: 1.02 },
  },
  {
    title: "Forge",
    latin: "Fabrica ignea",
    kind: "Developer SaaS",
    year: "2026",
    summary: "A product for developer teams that puts their tools in one place, with AI built in.",
    role: "Founder, Maridali Studio",
    stack: ["Next.js", "Turborepo", "Clerk", "Claude API", "Docker"],
    notes: [
      "A monorepo of apps and shared packages, so new modules can be added one at a time.",
      "Authentication and teams through Clerk; AI features through the Claude API.",
      "Containerised for local development and deployment.",
    ],
    look: { warm: { h: -16, s: 1.15, l: -0.02 }, cool: { s: 0.12, l: 0.04 }, base: { h: -8, l: -0.03 }, seed: 8, stretch: 0.96 },
  },
  {
    title: "WalletFrame",
    latin: "Crumena frugalis",
    kind: "Full-stack",
    year: "2024–2025",
    summary: "A budgeting and savings app I built as my senior project at Wenzhou University.",
    role: "Senior project",
    stack: ["React", "Vite", "Node.js", "MongoDB"],
    notes: [
      "Savings accounts with balances, deposits, withdrawals, transfers and automation.",
      "Budgets tracked against income and expenses.",
      "Goal-based savings automation, with light and dark themes.",
    ],
    look: { warm: { h: 8, s: 0.95, l: 0.05 }, cool: { h: -150, s: 0.7 }, base: { h: 20, s: 0.8 }, seed: 32, stretch: 1.0 },
  },
  {
    title: "BCF Scholars",
    latin: "Scholaris aurea",
    kind: "Education",
    year: "2026",
    summary: "A scholarships portal: find funding and universities, apply online, read scholar stories.",
    role: "Design & engineering",
    stack: ["Next.js", "Prisma", "Zod"],
    notes: [
      "Scholarship and university directories, online applications, news and scholar stories.",
      "An admin console to run it all.",
      "Security was tightened throughout: validated environment settings and no hard-coded secrets.",
    ],
    look: { warm: { h: 14, s: 0.95, l: 0.04 }, cool: { h: 22, s: 0.7, l: -0.06 }, base: { h: 210, s: 0.45 }, seed: 20, stretch: 0.98 },
  },
  {
    title: "AfriConnect Professionals",
    latin: "Cor africanum",
    kind: "Product",
    year: "2026",
    summary: "A curated dating platform for African professionals.",
    role: "Design & engineering, Maridali Studio",
    stack: ["TypeScript", "Turborepo", "Docker"],
    notes: [
      "Curated and invitation-based, not endless swiping.",
      "Built as a monorepo of apps and shared packages, ready to grow past the MVP.",
      "I designed the brand and documents alongside the product.",
    ],
    look: { warm: { h: -34, s: 1.1, l: 0.02 }, cool: { h: 120, s: 0.8 }, base: { h: -14, l: -0.02 }, seed: 17, stretch: 1.06 },
  },
];

export type Made = { kind: string; caption: string; src?: string };

export const making: Made[] = [
  { kind: "Drawing", caption: "Add a drawing" },
  { kind: "Photograph", caption: "Add a photograph" },
  { kind: "Object", caption: "Add something you made" },
];

export const contact = {
  heading: "Say hello.",
  note: "Projects, research, collaborations, or just to talk about butterflies.",
  /** Chinhoyi → Alberton → Wenzhou → Nanjing, great-circle: ≈ 13,074 km */
  journey: "Roughly 13,000 km so far. Next stop?",
  email: "takustanleymagma@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/magmastormy" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/Takudzwa-stanley-maguma" },
    { label: "Instagram", href: "https://www.instagram.com/magmastormy" },
  ],
};

export const featured = specimens.filter((s) => s.featured);
