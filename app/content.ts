/**
 * All site copy lives here. Facts were gathered from the projects in
 * D:\MoneyBuildersProject — edit anything that is out of date.
 */

export const site = {
  name: "magmastormy",
  person: "Takudzwa Stanley Maguma",
  tagline: "AI master’s student · CS graduate · founder, Maridali Studio",
};

export const about = {
  heading: "I build software that thinks, and I slow down for the things that don’t.",
  body: [
    "I’m Takudzwa Stanley Maguma — magmastormy online. I studied computer science at Wenzhou University and I’m now doing a master’s in artificial intelligence at NJUPT in Nanjing, researching how vision models learn from only a few examples.",
    "I run Maridali Studio, an independent design and development practice, and I build with AI every day — from LLM-powered products and agent workflows to the AI tools I use to ship faster. Away from the keyboard I draw, take photographs and pay attention to nature — butterflies, mostly.",
  ],
  facts: [
    { k: "Based in", v: "Nanjing, China" },
    { k: "Founder of", v: "Maridali Studio" },
    { k: "Studying", v: "M.S. Artificial Intelligence, NJUPT" },
    { k: "From", v: "Zimbabwe · English, Chinese (learning)" },
  ],
};

/** Menu revealed by hovering the butterfly. */
export const nav = [
  { label: "Index", href: "/" },
  { label: "About", href: "/about" },
  { label: "Education", href: "/about#education" },
  { label: "Tool stack", href: "/about#stack" },
  { label: "Projects", href: "/projects" },
  { label: "Drawn & made", href: "/#making" },
  { label: "Contact", href: "#contact" },
];

/* ------------------------------------------------------------------ */
/* About page                                                          */
/* ------------------------------------------------------------------ */

export const story = {
  heading: "A computer scientist who never stopped being a naturalist.",
  body: [
    "I grew up in Zimbabwe and came to China to study. Four years of computer science at Wenzhou University taught me algorithms, data mining and software engineering; along the way I tested e-commerce platforms, sold industrial valves across Africa, and built a live-streaming front end used under heavy traffic.",
    "Now I’m a master’s student in artificial intelligence at NJUPT, researching few-shot semantic segmentation: teaching vision transformers to recognise new things — in photos, medical scans and satellite images — from only a handful of examples.",
    "Through Maridali Studio I design and build software end to end, and AI is part of how I work: I build products on top of language models, design agent workflows, and use AI coding tools daily while still writing and reviewing the critical parts by hand. The other half of me is outdoors with a sketchbook and a camera. Butterflies are the reason this site looks the way it does.",
  ],
};

export const education = [
  {
    years: "2025 — 2027",
    title: "M.S. Artificial Intelligence",
    where: "Nanjing University of Posts and Telecommunications · Nanjing",
    note: "Expected July 2027. Research in few-shot semantic segmentation, domain generalisation and frequency-domain image analysis. Deep Learning, Computer Vision, Pattern Recognition, Advanced Machine Learning.",
  },
  {
    years: "2021 — 2025",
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
    note: "An independent design and development practice building custom digital products for clients, from interface to infrastructure.",
  },
  {
    years: "Present",
    title: "Technology lead",
    where: "CYCi — Christian Youth Club · Lesotho",
    note: "Leading the technology department and the team building CYCi’s web system: public site, member resource hub and back office.",
  },
  {
    years: "2025",
    title: "Software engineer intern",
    where: "Project Antioch · live-streaming platform, remote",
    note: "Hired for the front end, worked as a full-stack engineer: built features end to end, from the interface to the backend, ready to merge into the main system — real-time Q&A and voting in Next.js and React, a proxy streaming setup, and performance tuning for heavy concurrent traffic.",
  },
  {
    years: "2023 — 2025",
    title: "Community assistant",
    where: "Wenzhou University",
    note: "Looked after student housing welfare and was the link between students and the school administration. Awarded an official alumni certificate for the role.",
  },
  {
    years: "2024",
    title: "Sales intern",
    where: "Wenzhou Hede Valve Co., Ltd.",
    note: "Ran the full sales cycle on Alibaba International Station and cold outreach; won three long-term accounts and helped open Kenya and South Africa within three months.",
  },
  {
    years: "2023",
    title: "Freelance software tester",
    where: "citystationers.co.za · skyrisecelebrity.com · remote",
    note: "End-to-end manual testing of e-commerce and social platforms; proposed a batch-upload feature that cut the time to add store items.",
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
  { k: "Photography", v: "Nature up close — wings, leaves, light." },
  { k: "Butterflies", v: "The reason for the butterfly." },
];

import type { Look } from "@/components/specimens/species";

/**
 * Featured projects are pinned as specimens: each gets its own generated
 * butterfly (`look` re-tints and re-seeds the wing art) and a Latin name.
 */
export type Specimen = {
  title: string;
  latin: string;
  kind: string;
  year: string;
  summary: string;
  role: string;
  stack: string[];
  notes: string[];
  look: Look;
  href?: string;
  /** shown on the home page; the full collection lives on /projects */
  featured?: boolean;
};

export const specimens: Specimen[] = [
  {
    title: "Few-Shot Segmentation",
    featured: true,
    latin: "Paucis exemplis",
    kind: "Research · NJUPT",
    year: "2025 — ongoing",
    summary: "Master’s research: teaching a vision transformer to segment new things from only one or five examples.",
    role: "Master’s research",
    stack: ["PyTorch", "Vision Transformers", "LoRA", "Frequency-domain normalisation"],
    notes: [
      "Fine-tuning a ViT with LoRA and frequency-domain normalisation so it generalises across very different imagery.",
      "Cross-domain evaluation on natural photos (PASCAL VOC), medical scans (ISIC 2018) and satellite images (DeepGlobe).",
      "Current baseline on PASCAL-5i: 46.50% mean 1-shot and 52.87% mean 5-shot mIoU — and climbing.",
    ],
    look: { warm: { h: 160, s: 0.85 }, cool: { h: -30, s: 1.2 }, base: { h: 190, s: 0.6 }, seed: 23, stretch: 1.08 },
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
      "Real camera photos and GAN or diffusion outputs leave different traces there — the model learns to see them.",
      "A full pipeline from extraction to classification.",
    ],
    look: { warm: { h: 220, s: 0.55, l: 0.04 }, cool: { h: 40, s: 0.6 }, base: { h: 230, s: 0.35, l: -0.02 }, seed: 26, stretch: 1.12 },
  },
  {
    title: "Mutapa",
    latin: "Mutapa pecunia",
    kind: "Fintech",
    year: "2026",
    summary: "A mobile payment platform for Zimbabwe — a local answer to Alipay and WeChat Pay.",
    role: "Founder, Maridali Studio",
    stack: ["Flutter", "Node.js", "Signed ledger"],
    notes: [
      "A multi-currency wallet that holds US dollars and ZiG side by side.",
      "Merchant payments, with a merchant directory operators can add, activate and suspend.",
      "Every payment lands in a signed, auditable ledger, so a receipt stays proof.",
      "Next on the roadmap: bills, airtime top-up and cash-out rails.",
    ],
    look: { warm: { h: 16, s: 1.05, l: 0.03 }, cool: { h: -72, s: 0.9 }, base: { h: 8 }, seed: 3, stretch: 1.04 },
  },
  {
    title: "Architect Pro",
    featured: true,
    latin: "Architectus clarus",
    kind: "AI tooling",
    year: "2025 — ongoing",
    summary: "An AI diagram-authoring studio: plain language, long essays or raw code in, editable system diagrams out.",
    role: "Solo design & engineering",
    stack: ["React", "LLM APIs", "Mermaid", "Kroki", "D3", "Clerk"],
    notes: [
      "Streams tokens in real time for short prompts, and runs concept extraction on long-form text.",
      "An auto-repair loop validates generated Mermaid code and retries up to five times.",
      "A quality optimiser scores every diagram and fixes it automatically when the score drops.",
      "A visual canvas editor on top. Still in active development — my testbed for LLM-integration patterns.",
    ],
    look: { warm: { h: 245, s: 0.75 }, cool: { h: -12, s: 1.15 }, base: { h: 205, s: 0.55, l: 0.02 }, seed: 5, stretch: 1.1 },
  },
  {
    title: "Forge",
    latin: "Fabrica ignea",
    kind: "Developer SaaS",
    year: "2026",
    summary: "A developer-ecosystem product from Maridali Studio: one home for a team’s tools, with AI in the workflow.",
    role: "Founder, Maridali Studio",
    stack: ["Next.js", "Turborepo", "Clerk", "Claude API", "Docker"],
    notes: [
      "A monorepo of apps and shared packages, built to grow one module at a time.",
      "Authentication and teams through Clerk; AI features through the Claude API.",
      "Containerised for local development and deployment.",
    ],
    look: { warm: { h: -16, s: 1.15, l: -0.02 }, cool: { s: 0.12, l: 0.04 }, base: { h: -8, l: -0.03 }, seed: 8, stretch: 0.96 },
  },
  {
    title: "Gates",
    featured: true,
    latin: "Custos silentii",
    kind: "Desktop app",
    year: "2024 — ongoing",
    summary: "A desktop productivity engine built around focus: blocking, sessions and schedules that hold.",
    role: "Design & engineering",
    stack: ["Tauri", "Rust", "React", "TypeScript", "Windows APIs"],
    notes: [
      "Focus enforcement with website and app blocking, and session management.",
      "Scheduling, Pomodoro automation and analytics.",
      "Real-time UI sync across multiple windows, over Rust–TypeScript IPC.",
      "System-level reliability through the Windows APIs.",
    ],
    look: { warm: { s: 0.1, l: 0.06 }, cool: { h: 6, s: 1.25 }, base: { h: 195, s: 0.5 }, seed: 11, stretch: 1.0 },
  },
  {
    title: "MultiStrategy EA",
    featured: true,
    latin: "Mercator consensus",
    kind: "Quant · machine learning",
    year: "2025 — 2026",
    summary: "An autonomous trading system where 15+ strategies must agree before a single trade is placed.",
    role: "Personal project",
    stack: ["MetaTrader 5", "Python", "CatBoost", "XGBoost", "LightGBM", "ZeroMQ"],
    notes: [
      "Three tiers of strategy modules (institutional, structure, indicator) vote by weighted consensus — no single strategy can open a trade alone.",
      "A layered pre-trade risk gate: correlation, exposure, drawdown, spread, session and market regime.",
      "Tuned per asset class across forex, metals, indices and 18 synthetic-index families, with a Python ML bridge to per-class model ensembles.",
      "Profitable across sustained testing.",
    ],
    look: { warm: { h: 22, s: 1.1, l: 0.02 }, cool: { h: -90, s: 1.0 }, base: { h: 120, s: 0.45, l: -0.02 }, seed: 29, stretch: 0.95 },
  },
  {
    title: "CYCi Web System",
    latin: "Communitas iuvenum",
    kind: "Platform · Lesotho",
    year: "2026",
    summary: "The public website, member resource hub and back office for CYCi — Christian Youth Club, in Lesotho.",
    role: "Technology lead, CYCi",
    stack: ["Next.js", "Payload CMS", "PostgreSQL", "Google Cloud", "Firebase Auth", "Vercel"],
    notes: [
      "Three surfaces in one app: the public site, an authenticated resource hub and the Payload back office.",
      "Hosted close to its people: functions in Cape Town, the database in Google Cloud’s Johannesburg region.",
      "One shared sign-in with the CYCi youth app through Firebase Auth.",
      "Delivered by a small team working in parallel, card by card, with written architecture maps.",
    ],
    look: { warm: { h: 78, s: 0.9 }, cool: { h: -28, s: 1.05 }, base: { h: 40, s: 0.7 }, seed: 14, stretch: 1.02 },
  },
  {
    title: "WalletFrame",
    latin: "Crumena frugalis",
    kind: "Full-stack",
    year: "2024 — 2025",
    summary: "A personal budgeting and savings app — my senior project at Wenzhou University.",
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
    title: "AfriConnect Professionals",
    latin: "Cor africanum",
    kind: "Product",
    year: "2026",
    summary: "A curated dating platform for African professionals.",
    role: "Design & engineering, Maridali Studio",
    stack: ["TypeScript", "Turborepo", "Docker"],
    notes: [
      "A curated, invitation-minded experience rather than an endless swipe.",
      "Built as a monorepo of apps and shared packages, ready to grow past the MVP.",
      "Brand, documents and product designed alongside the code.",
    ],
    look: { warm: { h: -34, s: 1.1, l: 0.02 }, cool: { h: 120, s: 0.8 }, base: { h: -14, l: -0.02 }, seed: 17, stretch: 1.06 },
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
      "Security hardened end to end: validated environment, no hard-coded secrets.",
    ],
    look: { warm: { h: 14, s: 0.95, l: 0.04 }, cool: { h: 22, s: 0.7, l: -0.06 }, base: { h: 210, s: 0.45 }, seed: 20, stretch: 0.98 },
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
  note: "Projects, research, collaborations — or butterflies.",
  /** Chinhoyi → Alberton → Wenzhou → Nanjing, great-circle: ≈ 13,074 km */
  journey: "≈ 13,000 km flown so far · next stop?",
  email: "takustanleymagma@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/magmastormy" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/Takudzwa-stanley-maguma" },
  ],
};

export const featured = specimens.filter((s) => s.featured);
