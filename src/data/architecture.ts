/**
 * "How it's built" diagrams, keyed by projects-collection id. Every diagram
 * has the same geometry (components/ArchDiagram.astro): two nodes on top, the
 * core in the middle, three below. Each node's caption replaces the idle
 * caption while it is hovered, focused or tapped.
 */
export type ArchNode = { id: string; title: string; sub: string; cap: string; kind?: "core" | "ghost" };

export type Architecture = {
  idle: string;
  /** top-left, top-right, core, bottom-left, bottom-middle, bottom-right */
  nodes: [ArchNode, ArchNode, ArchNode, ArchNode, ArchNode, ArchNode];
  /** Edges drawn dashed: a/b join the top nodes to the core, 1/2/3 the core to the bottom nodes. */
  dashed?: ("a" | "b" | "1" | "2" | "3")[];
  /** The pulse travels from the top-left node through the core to bottom-left or bottom-middle. */
  pulse: "left" | "center";
};

export const architecture: Record<string, Architecture> = {
  "01-event-recognition": {
    idle: "Two products, one engine. Differences live in config, not forks.",
    nodes: [
      { id: "web", title: "Meeeetup", sub: "apps/web · Next.js", cap: "Meeeetup itself is a thin Next.js app: each page is a ~20-line wrapper around the shared engine." },
      { id: "coworking", title: "Coworking", sub: "same engine", cap: "The coworking product runs on the same engine. A /space is an event under the hood.", kind: "ghost" },
      { id: "features", title: "@meeeetup/features", sub: "UI → service → repository · Zod everywhere", cap: "One package holds every route, service and server action, layered UI → service → repository, with Zod schemas from DB to form.", kind: "core" },
      { id: "db", title: "Postgres", sub: "Prisma schema", cap: "One Prisma schema on Postgres. APP_ID keeps both products apart in a single database." },
      { id: "stripe", title: "Stripe", sub: "payments", cap: "Stripe sells the tickets; Stripe Connect pays the hosts." },
      { id: "checkin", title: "Check-in", sub: "face → QR", cap: "Guests check in by face with AWS Rekognition; anyone without a face on file scans a QR ticket instead." },
    ],
    dashed: ["b"],
    pulse: "left",
  },
  "02-coworking-platform": {
    idle: "Cheap check on the device; the paid match only when it's worth it.",
    nodes: [
      { id: "kiosk", title: "Reception kiosk", sub: "MediaPipe gate", cap: "Face detection runs in the browser first, so junk frames never reach a paid API." },
      { id: "booking", title: "Room booking", sub: "rooms · slots", cap: "Rooms with 15–60 minute slots, business hours, daily limits and holiday blocking." },
      { id: "engine", title: "Meeeetup engine", sub: "a space booking is an Event under the hood", cap: "Same engine as Meeeetup: registration, payments and check-in are reused, not rebuilt.", kind: "core" },
      { id: "rek", title: "Rekognition", sub: "face match", cap: "Only a frame that passes the gate is matched server-side, for touchless check-in and check-out." },
      { id: "s3", title: "S3", sub: "face collection", cap: "The indexed face collection lives in S3." },
      { id: "db", title: "Postgres", sub: "Prisma schema", cap: "Rooms and reservations sit in the shared Prisma schema, scoped by APP_ID." },
    ],
    pulse: "left",
  },
  "04-cobudget": {
    idle: "The database is the backend: no API tier, RLS as the boundary.",
    nodes: [
      { id: "spa", title: "React 19 SPA", sub: "Vite · TanStack", cap: "Thin file-based routes; reads in lib/queries, writes in lib/mutations. Settlement math is pure code in ledger.ts." },
      { id: "sw", title: "Service worker", sub: "Serwist · offline queue", cap: "Expenses made offline queue in IndexedDB and sync on reconnect with Background Sync." },
      { id: "supa", title: "Supabase", sub: "no API tier · the browser talks to it directly", cap: "There is no custom API to write or secure; the database is the backend.", kind: "core" },
      { id: "pg", title: "Postgres", sub: "RLS policies", cap: "Row Level Security is the trust boundary, and closed periods are locked in SQL." },
      { id: "rt", title: "Realtime", sub: "live feed", cap: "New expenses arrive instantly over a Postgres change feed." },
      { id: "auth", title: "Auth", sub: "OTP · guest", cap: "Email code, password, Google, or a guest account that can upgrade later." },
    ],
    pulse: "left",
  },
  "14-ai-document-management": {
    idle: "Answers grounded in your own files, not the model's memory.",
    nodes: [
      { id: "drive", title: "React drive", sub: "browse · ask", cap: "A Google-Drive-style workspace with search and document Q&A built in." },
      { id: "ingest", title: "Upload pipeline", sub: "chunk → embed", cap: "Uploads are chunked, embedded and stored as vectors." },
      { id: "api", title: "NestJS API", sub: "RBAC by department and user", cap: "Role-based access bounds what each person can store and retrieve.", kind: "core" },
      { id: "lc", title: "LangChain", sub: "RAG pipeline", cap: "LangChain pulls the most relevant chunks and hands them to the model as context." },
      { id: "chroma", title: "ChromaDB", sub: "similarity search", cap: "Chroma runs the similarity search over the document embeddings." },
      { id: "llm", title: "Local LLM", sub: "on-prem", cap: "The model runs locally, so documents never leave the environment." },
    ],
    pulse: "center",
  },
};
