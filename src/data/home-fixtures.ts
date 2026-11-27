/**
 * Worst-case, empty and single-item data for the Home page, read only in dev
 * through `?data=worst|empty|one` (src/pages/index.astro). It is the regression
 * fixture for /break-ui: realistic values, never filler.
 */
export type WorkCardVM = { id: string; title: string; href: string; year: string; blurb: string; tech: string; badge?: string };
export type ExperienceRowVM = { id: string; company: string; role: string; years: string; current: boolean; logo?: string };
export type PostRowVM = { title: string; href: string; date: string; lang: string };
export type HomeData = { work: WorkCardVM[]; total: number; rows: ExperienceRowVM[]; span: number; posts: PostRowVM[] };
export type FixtureName = "worst" | "empty" | "one";

const worst: HomeData = {
  work: [
    {
      id: "01-event-recognition",
      title: "Meeeetup Event Platform and Face Recognition Check-in for the Japanese Market",
      href: "/projects/01-event-recognition",
      year: "Jan 2025 — now",
      blurb: "Event platform for the Japanese market: Stripe ticketing with Connect payouts, an event studio with drag-and-drop schedules, face check-in at the door with AWS Rekognition, and a QR ticket for guests who skip it.",
      tech: "Next.js · React · Prisma · PostgreSQL · Stripe Connect · AWS Rekognition · SQS · Lambda · SES",
    },
    {
      id: "13-madebyksk",
      title: "Khin Sandar Kyaw Portfolio",
      href: "/projects/13-madebyksk",
      year: "2024",
      blurb: "An artist's portfolio with a CMS.",
      tech: "Astro",
    },
    {
      id: "14-ai-document-management",
      title: "AI Document Management",
      href: "/projects/14-ai-document-management",
      year: "Hackathon",
      blurb: "A Google-Drive-style workspace with retrieval-augmented search over your own files, on a local LLM.",
      tech: "React · NestJS · LangChain · ChromaDB",
      badge: "Hackathon winner · 1st place of 42 teams",
    },
  ],
  total: 140,
  rows: [
    { id: "01-meeeetup", company: "MeeeetUp", role: "Senior Full-stack Software Engineer, Platform and Developer Experience · remote from Yangon", years: "2025 — now", current: true, logo: "/assets/logos/meeeetup.png" },
    { id: "04-mit", company: "Myanmar Information Technology Company Limited", role: "Web Developer", years: "2022 — 2023", current: false },
    { id: "x-ab", company: "AB", role: "QA", years: "2014 — 2015", current: false },
    { id: "x-missing", company: "Kanbawza Bank Limited (KBZ Bank) — Digital Banking Division", role: "Frontend Software Engineer", years: "2023 — 2025", current: false, logo: "/assets/logos/does-not-exist.png" },
  ],
  span: 12,
  posts: [
    { title: "Linux Terminal ကို စတင်လေ့လာသူများအတွက် အခြေခံ Guide — command line အသုံးပြုနည်း၊ file system နှင့် permission များ", href: "/writing/2026-06-09-linux-terminal-guide", date: "Jun 09", lang: "MY" },
    { title: "How to deploy a .NET 8 Web API on AWS EC2 (Amazon Linux 2023) with Nginx as a reverse proxy, systemd, and Let's Encrypt", href: "/writing/2026-06-05-how-to-deploy-dotnet-api-on-aws-ec2-with-nginx-systemd", date: "Jun 05", lang: "EN" },
    { title: "Hi", href: "/writing/2026-05-15-hello-world", date: "May 15", lang: "EN" },
  ],
};

const one: HomeData = {
  work: worst.work.slice(2),
  total: 1,
  rows: worst.rows.slice(0, 1),
  span: 1,
  posts: worst.posts.slice(2),
};

const empty: HomeData = { work: [], total: 0, rows: [], span: 0, posts: [] };

export const homeFixtures: Record<FixtureName, HomeData> = { worst, empty, one };
