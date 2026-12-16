/**
 * "What I bring" on Home: what Min is good at, each with one line of proof
 * and, where there is one, the page that shows it. A capability without a
 * proof line doesn't belong here. The tools line is a short pick; the full
 * list is src/data/stack.ts (/stack). Also fed to the assistant and /llms.txt
 * (src/lib/portfolio-context.ts).
 */
export interface Capability {
  name: string;
  proof: string;
  /** Site path that backs the proof. */
  href?: string;
  tools: string[];
}

export const aiAssistedCoding: Capability = {
  name: "AI-assisted coding",
  proof: "About 80% of my code is AI-written, inside a strong harness of agent rules, custom skills and review. The decisions and the taste stay mine.",
  tools: ["Claude Code", "Codex", "Cursor", "Copilot", "omp"],
};

export const capabilities: Capability[] = [
  {
    name: "Frontend",
    proof: "An Excel-upload payroll review at KBZ Bank: a Zod-validated, editable, virtualized table.",
    href: "/projects/07-kbz-payroll-h2h/",
    tools: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    name: "Backend & APIs",
    proof: "Two production products on one multi-tenant engine at Meeeetup, split by configuration, not forks.",
    href: "/projects/01-event-recognition/",
    tools: ["Node.js", "NestJS", "Next.js server actions", "Zod"],
  },
  {
    name: "Data",
    proof: "Immutable invoice snapshots preserve billing history after organizer deletion; payment webhooks and invoice jobs are safe to retry.",
    href: "/projects/01-event-recognition/#billing-consistency",
    tools: ["PostgreSQL", "Prisma", "OracleDB", "Supabase"],
  },
  {
    name: "Cloud & DevOps",
    proof: "Email off the request path through SQS, Lambda and SES; face matching on Rekognition behind a browser-side gate.",
    href: "/projects/02-coworking-platform/",
    tools: ["AWS", "Cloudflare", "Docker", "GitHub Actions"],
  },
  {
    name: "AI & LLMs",
    proof: "A hackathon-winning RAG document manager on a local LLM, and Ask Min, the assistant on this site.",
    href: "/projects/14-ai-document-management/",
    tools: ["LangChain", "ChromaDB", "MediaPipe", "AI SDK"],
  },
  aiAssistedCoding,
  {
    name: "Product & design",
    proof: "I design before I build: this site's tokens, components and Burmese type rules came first.",
    tools: ["Design tokens", "Component systems", "Doop"],
  },
  {
    name: "Delivery & leadership",
    proof: "I plan sprints, estimate and break down work, lead projects and scope features with clients. At KBZ I took over the cash system mid-build from a senior engineer.",
    href: "/projects/03-kbz-cash-management/",
    tools: ["Jira", "GitHub Projects", "Notion", "Obsidian"],
  },
  {
    name: "Communication",
    proof: "I turn technical trade-offs into decisions clients can make easily, and I write guides in English and Burmese.",
    href: "/writing/",
    tools: ["English (professional)", "Burmese (native)"],
  },
];
