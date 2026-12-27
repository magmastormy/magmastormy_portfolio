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
    { k: "From", v: "Zimbabwe · English, Chinese (HSK 4)" },
  ],
};

/**
 * The pages, for the butterfly's menu. Under the page you're on it also lists
 * that page's sections.
 */
export const nav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Draw a wing", href: "/draw" },
];

/* ------------------------------------------------------------------ */
/* About page                                                          */
/* ------------------------------------------------------------------ */

export const story = {
  heading: "A computer scientist who never stopped being a naturalist.",
  body: [
    "I left Zimbabwe to study in China, and I’ve been on the move ever since. Four years of computer science at Wenzhou University taught me the basics properly: algorithms, data mining, software engineering. It also taught me to test things until they break.",
    "I learned a lot outside class too. I tested e-commerce sites, sold industrial valves to buyers in Africa, and volunteered as a software engineer on an eight-person team, building a Q&A system and the screens that run its live streams. Now at NJUPT I research how to get large vision models to segment objects they’ve never been trained on, from just one labelled example and without retraining.",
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
    years: "2026–now",
    title: "Tech department leader",
    where: "CYCi, Christian Youth Club International · volunteer, remote",
    note: "I lead a four-person technology team for a youth non-profit with chapters in 17 countries. I took over its website, christianyouthclub.org, and now lead its development in Next.js and TypeScript. We’re also building a country management system with role-based access. Its pilot starts in Lesotho in 2027, with more than 50 members.",
  },
  {
    years: "2025",
    title: "Software engineer",
    where: "Project Antioch · platform for fellowships and ministries in China · volunteer, remote",
    note: "On an eight-person team, I delivered a Q&A system and the interface that manages the streaming proxy: a live dashboard, stream setup, bandwidth monitoring, analytics and admin pages. The proxy interface was merged into the main application. I built both in Next.js and React by directing AI coding tools and reviewing their output.",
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
    note: "I sold valves through Alibaba International Station and cold outreach, handling every step from enquiry to signed contract. I opened business in Kenya and South Africa, closed my first deals in about three months and won three long-term accounts.",
  },
  {
    years: "2023",
    title: "Freelance software tester",
    where: "citystationers.co.za · skyrisecelebrity.com · remote",
    note: "I tested e-commerce and social platforms by hand, end to end, and suggested a batch-upload feature that made adding store items much faster.",
  },
];

export const stack = [
  { group: "Languages", items: ["Python", "TypeScript", "JavaScript", "Java", "C / C++", "MQL5", "Rust", "Dart", "SQL"] },
  { group: "AI & machine learning", items: ["PyTorch", "TensorFlow", "scikit-learn", "Vision Transformers", "LoRA", "Few-shot learning", "XGBoost · LightGBM · CatBoost", "ONNX"] },
  { group: "Building with AI", items: ["Claude API", "OpenAI API", "Zhipu GLM", "Agent workflows", "Prompt engineering", "Claude Code", "Codex"] },
  { group: "Interface", items: ["React", "Next.js", "Vite", "Zustand", "Tailwind CSS", "three.js", "anime.js"] },
  { group: "Backend & data", items: ["Node.js", "Express", "REST APIs", "PostgreSQL", "MongoDB", "Redis", "Prisma", "Supabase"] },
  { group: "Platform & tools", items: ["Docker", "Git", "GitHub Actions", "Linux", "Vercel", "Vitest", "Playwright", "Tauri", "Flutter", "Mermaid.js"] },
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
  /** what happens inside, in order: one thing followed from one end to the other */
  path?: { title: string; stops: Stop[]; /** it can go back from one stop to an earlier one */ back?: { from: number; to: number; note: string } };
};
export type Stop = { name: string; note: string; kind?: "frozen" | "learned" | "gate" | "store" };

export const specimens: Specimen[] = [
  {
    title: "Few-Shot Image Segmentation with Foundation Models",
    short: "Few-Shot Segmentation",
    toy: "segment",
    path: {
      title: "One photo, from pixels to outline",
      stops: [
        { name: "One example", note: "a photo and its outline" },
        { name: "DINOv2", note: "frozen: describes both photos", kind: "frozen" },
        { name: "Segment Anything", note: "frozen: proposes the shape", kind: "frozen" },
        { name: "A small learned step", note: "the only part that trains", kind: "learned" },
        { name: "The outline", note: "of something it never trained on" },
      ],
    },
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
      "Every experiment had its success criteria fixed before it ran, and comparisons against published methods were run on identical test data. The public benchmarks include PASCAL-5i and COCO-20i. A journal paper is in preparation.",
    ],
    look: { warm: { h: 160, s: 0.85 }, cool: { h: -30, s: 1.2 }, base: { h: 190, s: 0.6 }, seed: 23, stretch: 1.08 },
  },
  {
    title: "Architect Pro",
    toy: "diagram",
    path: {
      title: "One sentence, from words to diagram",
      stops: [
        { name: "Plain words", note: "a line, or a long essay" },
        { name: "The model writes", note: "Mermaid code, token by token", kind: "learned" },
        { name: "Does it run?", note: "every draft is validated", kind: "gate" },
        { name: "Is it good?", note: "scored, and fixed if it drops", kind: "gate" },
        { name: "The canvas", note: "yours to edit by hand" },
      ],
      back: { from: 2, to: 1, note: "repairs itself, up to five times" },
    },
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
    path: {
      title: "One trade, from price to order",
      stops: [
        { name: "Price", note: "comes in from MetaTrader" },
        { name: "15+ strategies", note: "in three tiers, each with a view" },
        { name: "Trained models", note: "over ZeroMQ, or ONNX inside", kind: "learned" },
        { name: "The vote", note: "weighted; nobody trades alone", kind: "gate" },
        { name: "The risk gate", note: "exposure, correlation, drawdown, margin", kind: "gate" },
        { name: "An order", note: "only if all of that agrees" },
      ],
    },
    repo: "https://github.com/magmastormy/metatrader-multistrategy-ea",
    featured: true,
    latin: "Mercator consensus",
    kind: "Quant · machine learning",
    year: "Since 2025",
    summary: "An automated trading system where more than 15 strategies vote before it places a trade.",
    role: "Personal project",
    stack: ["MQL5", "Python", "CatBoost", "XGBoost", "LightGBM", "ONNX", "ZeroMQ"],
    notes: [
      "Strategy modules in three tiers (institutional, structure, indicator) vote with weights, so no single strategy can open a trade on its own.",
      "A risk gate checks exposure, correlation, drawdown and margin limits before every order is sent.",
      "Models trained in Python reach the trading engine over a ZeroMQ/HTTP bridge, or run inside MetaTrader through ONNX. Purged cross-validation and 350+ automated tests guard the training against data leakage.",
      "Identical backtests used to differ by about 10 percentage points. I traced it to a system-clock dependency and got the gap to zero.",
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
    path: {
      title: "One session, from start to finish",
      stops: [
        { name: "You press start", note: "in the React interface" },
        { name: "The Rust core", note: "checks every input", kind: "gate" },
        { name: "Apps", note: "blocked in one of three modes" },
        { name: "Websites", note: "hosts file, DNS policy, firewall" },
        { name: "SQLite", note: "remembers the session", kind: "store" },
        { name: "All put back", note: "even if the app crashes" },
      ],
    },
    href: "https://axiom-gates.vercel.app",
    featured: true,
    latin: "Custos silentii",
    kind: "Windows app",
    year: "Since May 2026",
    summary: "A Windows app that helps you focus by blocking distracting apps and websites.",
    role: "Design & engineering",
    stack: ["Tauri 2", "Rust", "React", "TypeScript", "SQLite", "Claude Code"],
    notes: [
      "Out now as a v0.7 pre-release. I designed it and used AI coding agents to develop the Rust back end and the React interface.",
      "Three app-blocking modes, plus website blocking through the hosts file, DNS policy and firewall.",
      "Crash recovery that restores an active session or reverses the app’s changes to your system.",
      "570 automated tests (480 Rust, 90 JavaScript), with input validation, rate limiting and audit logs.",
    ],
    look: { warm: { s: 0.1, l: 0.06 }, cool: { h: 6, s: 1.25 }, base: { h: 195, s: 0.5 }, seed: 11, stretch: 1.0 },
  },
  {
    title: "Mutapa",
    toy: "ledger",
    path: {
      title: "One payment, from phone to proof",
      stops: [
        { name: "The app", note: "Flutter, on the customer’s phone" },
        { name: "The wallet", note: "US dollars and ZiG, side by side" },
        { name: "The merchant", note: "found in the directory" },
        { name: "The ledger", note: "every payment is signed", kind: "store" },
        { name: "The receipt", note: "always counts as proof" },
      ],
    },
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
    kind: "Platform · non-profit",
    year: "2026",
    summary: "The website, member hub and back office for CYCi, Christian Youth Club International.",
    role: "Tech department leader, CYCi",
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
