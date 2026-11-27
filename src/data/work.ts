/**
 * The Home "Selected work" slider, in order. Each id is a projects-collection
 * entry (title and link come from there) with a bespoke demo in
 * components/demos and a diagram in data/architecture.ts. The card copy lives
 * here rather than in frontmatter so `/projects` and llms.txt keep the
 * collection's own descriptions.
 */
export type WorkItem = {
  id: string;
  year: string;
  blurb: string;
  tech: string;
  /** Corner badge on the demo stage. */
  badge?: string;
};

export const work: WorkItem[] = [
  {
    id: "01-event-recognition",
    year: "2025 — now",
    blurb: "Event platform for the Japanese market: Stripe ticketing, an event studio and face check-in at the door, with QR for guests who skip it.",
    tech: "Next.js · Prisma · Stripe · AWS Rekognition",
  },
  {
    id: "02-coworking-platform",
    year: "2025 — now",
    blurb: "Room booking with touchless facial check-in at the gate, built on the same engine as Meeeetup.",
    tech: "Next.js · MediaPipe · AWS Rekognition · Stripe",
  },
  {
    id: "04-cobudget",
    year: "Side project",
    blurb: "An offline-first PWA for splitting group bills, with a close-based ledger. Works in English and Burmese.",
    tech: "React · Supabase · TanStack Query · PWA",
  },
  {
    id: "14-ai-document-management",
    year: "Hackathon",
    blurb: "A Google-Drive-style workspace with retrieval-augmented search over your own files, on a local LLM.",
    tech: "React · NestJS · LangChain · ChromaDB",
    badge: "Hackathon winner",
  },
];
