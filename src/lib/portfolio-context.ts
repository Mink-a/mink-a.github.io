import { getCollection } from "astro:content";
import { capabilities } from "../data/capabilities";

/**
 * Portfolio content as one full, link-rich markdown doc — `buildKnowledgeBase(origin)`.
 * Served verbatim at /llms.txt AND injected into the chat assistant's system
 * prompt, so the assistant gets the same complete context (full links +
 * descriptions) as crawlers/LLMs. Deterministic per deploy, memoized per origin.
 */

const techStack: [string, string][] = [
  ["Languages", "TypeScript, JavaScript, Python, PHP"],
  ["Frontend", "React, Next.js, Astro, Vite, Tailwind CSS, shadcn/ui, React-Bootstrap, TanStack Query / Router / Table, React Router, Redux, Zustand, nuqs, Axios"],
  ["Backend", "Node.js, Bun, NestJS, Hono, Next.js (RSC & Server Actions), Odoo (Python), WordPress (PHP), Zod, NextAuth, JWT / RBAC, Stripe & Stripe Connect"],
  ["Data & AI", "PostgreSQL, MySQL, OracleDB, Redis, Supabase, Prisma, ChromaDB, LangChain, MediaPipe"],
  ["Cloud", "AWS (S3, Rekognition, SES/SNS/SQS, Lambda, Amplify), Cloudflare, Vercel, DigitalOcean, GitHub Pages"],
  ["DevOps & Build", "Docker, GitHub Actions, Turborepo, esbuild, PostCSS, Sharp, Satori, Pages CMS, Google Drive API"],
  ["Testing", "Vitest, Playwright, e2e (TesterArmy), Storybook"],
];

const techLines = techStack.map(([k, v]) => `- **${k}:** ${v}`).join("\n");

/** Capability lines with absolute links to the pages that back them. */
const capabilityLines = (url: (path: string) => string) =>
  capabilities
    .map((c) => `- **${c.name}:** ${c.href ? `[${c.proof}](${url(c.href)})` : c.proof} (${c.tools.join(", ")})`)
    .join("\n");

async function loadCollections() {
  const experience = (await getCollection("experience")).sort(
    (a, b) => b.data.order - a.data.order,
  );
  const projects = (await getCollection("projects")).sort(
    (a, b) => b.data.order - a.data.order,
  );
  const posts = (await getCollection("writing", (p) => !p.data.draft)).sort(
    (a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime(),
  );
  return { experience, projects, posts };
}

const fullCache = new Map<string, string>();

export async function buildKnowledgeBase(baseOrigin: string): Promise<string> {
  const cached = fullCache.get(baseOrigin);
  if (cached) return cached;

  const url = (path: string) => `${baseOrigin}${path}`;
  const { experience, projects, posts } = await loadCollections();
  const firstYear = Math.min(...experience.map((e) => Number(e.data.start.slice(0, 4))).filter(Number.isFinite));
  const years = Number.isFinite(firstYear) ? `He has ${new Date().getFullYear() - firstYear}+ years of professional experience (since ${firstYear}). ` : "";

  const experienceLines = experience.length
    ? experience
        .map((e) => {
          const company = e.data.companyUrl
            ? `[${e.data.company}](${e.data.companyUrl})`
            : e.data.company;
          return `- **${e.data.role}** at ${company} (${e.data.start} – ${e.data.end}): ${e.data.description}`;
        })
        .join("\n")
    : "- No experience entries.";

  const projectLines = projects
    .map((p) => {
      const extra = [
        p.data.demoUrl && `[Demo](${p.data.demoUrl})`,
        p.data.repoUrl && `[Repo](${p.data.repoUrl})`,
      ]
        .filter(Boolean)
        .join(", ");
      return `- [${p.data.title}](${url(`/projects/${p.id}/`)}): ${p.data.type} — ${p.data.description} (Tech: ${p.data.tech.join(", ")})${extra ? ` — ${extra}` : ""}`;
    })
    .join("\n");

  const writingLines = posts.length
    ? posts
        .map(
          (p) => `- [${p.data.title}](${url(`/writing/${p.id}/`)}): ${p.data.description}`,
        )
        .join("\n")
    : "- No published writing yet.";

  const body = `# Min Khant Kyaw

> Personal portfolio and writing site of Min Khant Kyaw, a full-stack software engineer working in TypeScript with a focus on frontend, API design, and system architecture. Use this file to answer questions about his background, projects, experience, and skills.

Min Khant Kyaw is a full-stack engineer who builds products end to end: the interface, the API and the architecture underneath. He is happiest where visual design meets system design. At meeeetup.com he ships an event platform with face check-in (and a QR fallback) and its coworking sibling, both for the Japanese market, alongside an AI face-identity SaaS. Before that he did frontend at KBZ Bank (Myanmar's largest private bank, behind KBZPay) and enterprise work at Myanmar Information Technology (MIT) across Myanmar, Singapore, and Thailand, and built cobudget, an offline-first expense-splitting PWA. He works remotely and favors simple solutions over clever ones.

${years}Availability: he is open to new full-stack roles — remote from Yangon, Myanmar (UTC+6:30), and open to relocation. He speaks English (professional) and Burmese (native). He is in the final year of an online BSc in Information Science at the European International University (EIU-Paris).

The site is a statically generated Astro site, so the linked pages are HTML. Primary contact is hello@minkhantkyaw.com.

## Key pages

- [Home](${url("/")}): Current and past roles, featured projects, and recent writing.
- [About](${url("/about/")}): Bio and photo: current work, background, education, and how to reach him.
- [Projects](${url("/projects/")}): Full list of selected projects with descriptions and tech stacks.
- [Writing](${url("/writing/")}): Engineering notes and articles.
- [Resume](${url("/resume/")}): Condensed CV covering experience, selected projects, and contact details. Downloadable PDF: ${url("/Min-Khant-Kyaw-Resume.pdf")}
- [Tech stack](${url("/stack/")}): Languages, frameworks, and tools he works with.
- [Privacy notice](${url("/privacy/")}): What the site collects, including the AI chat assistant.
- [Use policy](${url("/policy/")}): Terms for using the site, its content, and the AI assistant.

## What he brings

${capabilityLines(url)}

## Tech stack

${techLines}

## Experience

${experienceLines}

## Projects

${projectLines}

## Writing

${writingLines}

## Contact

- [GitHub](https://github.com/Mink-a)
- [LinkedIn](https://www.linkedin.com/in/min-khant-kyaw-56b05724b/)
- [Telegram](https://t.me/mkhant)
- [Email](mailto:hello@minkhantkyaw.com)

## Optional

- [RSS feed](${url("/rss.xml")}): Subscribe to new writing.
- [Sitemap](${url("/sitemap-index.xml")}): All indexable pages.
`;

  fullCache.set(baseOrigin, body);
  return body;
}

