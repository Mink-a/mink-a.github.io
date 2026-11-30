export interface StackItem {
  name: string;
  /** astro-icon name, e.g. "simple-icons:typescript" or "isx/code" */
  icon: string;
  /**
   * Brand colour (simple-icons hex) the icon takes on hover. Omitted for
   * black or near-black marks (Next.js, Bun, Prisma, AWS, Vercel), which
   * would vanish on the dark page; those go to ink instead.
   */
  color?: string;
  /**
   * Hover micro-motion of the mark: "tilt" (default, a small wiggle), "spin"
   * (a half turn, only for marks that look the same upside down, like React's
   * atom) or "hop" (a little bounce, for things that sit on a base).
   */
  motion?: "tilt" | "spin" | "hop";
}

export interface StackCategory {
  category: string;
  items: StackItem[];
}

/**
 * The full Tech stack on /stack: everything Min has shipped with, from the
 * résumé and the project write-ups (concepts like RAG or RBAC stay in the
 * prose). Every item is also in the résumé skills (src/data/resume.ts) and
 * the assistant's context (src/lib/portfolio-context.ts); keep the three in sync.
 * Tools without a simple-icons mark use an Iconsax line icon. AWS marks are
 * gone from current simple-icons, so their colours are the last published ones.
 */
export const stack: StackCategory[] = [
  {
    category: "Languages",
    items: [
      { name: "TypeScript", icon: "simple-icons:typescript", color: "#3178C6" },
      { name: "JavaScript", icon: "simple-icons:javascript", color: "#F7DF1E" },
      { name: "Python", icon: "simple-icons:python", color: "#3776AB" },
      { name: "PHP", icon: "simple-icons:php", color: "#777BB4" },
    ],
  },
  {
    category: "Frontend",
    items: [
      { name: "React", icon: "simple-icons:react", color: "#61DAFB", motion: "spin" },
      { name: "Next.js", icon: "simple-icons:nextdotjs" },
      { name: "Astro", icon: "simple-icons:astro", color: "#BC52EE" },
      { name: "Vite", icon: "simple-icons:vite", color: "#9135FF" },
      { name: "Tailwind CSS", icon: "simple-icons:tailwindcss", color: "#06B6D4" },
      { name: "shadcn/ui", icon: "simple-icons:shadcnui" },
      { name: "React-Bootstrap", icon: "simple-icons:reactbootstrap", color: "#41E0FD" },
      { name: "TanStack Query", icon: "simple-icons:reactquery", color: "#FF4154" },
      { name: "TanStack Router & Table", icon: "simple-icons:tanstack", color: "#ECE8D1" },
      { name: "React Router", icon: "simple-icons:reactrouter", color: "#CA4245" },
      { name: "Redux", icon: "simple-icons:redux", color: "#764ABC" },
      { name: "Zustand", icon: "isx/code" },
      { name: "nuqs", icon: "isx/code" },
      { name: "Axios", icon: "simple-icons:axios", color: "#5A29E4" },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Node.js", icon: "simple-icons:nodedotjs", color: "#5FA04E" },
      { name: "Bun", icon: "simple-icons:bun", motion: "hop" },
      { name: "NestJS", icon: "simple-icons:nestjs", color: "#E0234E" },
      { name: "Hono", icon: "simple-icons:hono", color: "#E36002" },
      { name: "Odoo", icon: "simple-icons:odoo", color: "#714B67" },
      { name: "WordPress", icon: "simple-icons:wordpress", color: "#21759B" },
      { name: "Zod", icon: "simple-icons:zod", color: "#408AFF" },
      { name: "NextAuth", icon: "isx/lock" },
      { name: "JWT", icon: "simple-icons:jsonwebtokens" },
      { name: "Stripe", icon: "simple-icons:stripe", color: "#635BFF" },
    ],
  },
  {
    category: "Data & AI",
    items: [
      { name: "PostgreSQL", icon: "simple-icons:postgresql", color: "#4169E1" },
      { name: "MySQL", icon: "simple-icons:mysql", color: "#4479A1" },
      { name: "OracleDB", icon: "simple-icons:oracle", color: "#F80000" },
      { name: "Redis", icon: "simple-icons:redis", color: "#FF4438" },
      { name: "Supabase", icon: "simple-icons:supabase", color: "#3FCF8E" },
      { name: "Prisma", icon: "simple-icons:prisma" },
      { name: "ChromaDB", icon: "isx/search" },
      { name: "LangChain", icon: "simple-icons:langchain", color: "#7FC8FF" },
      { name: "MediaPipe", icon: "simple-icons:mediapipe", color: "#0097A7" },
    ],
  },
  {
    category: "Cloud",
    items: [
      { name: "Amazon S3", icon: "simple-icons:amazons3", color: "#569A31", motion: "hop" },
      { name: "Amazon Rekognition", icon: "isx/search" },
      { name: "AWS Lambda", icon: "simple-icons:awslambda", color: "#FF9900" },
      { name: "Amazon SES", icon: "simple-icons:amazonsimpleemailservice", color: "#DD344C" },
      { name: "Amazon SNS", icon: "isx/message" },
      { name: "Amazon SQS", icon: "simple-icons:amazonsqs", color: "#FF4F8B" },
      { name: "AWS Amplify", icon: "simple-icons:awsamplify", color: "#FF9900" },
      { name: "Cloudflare", icon: "simple-icons:cloudflare", color: "#F38020" },
      { name: "Vercel", icon: "simple-icons:vercel", motion: "hop" },
      { name: "DigitalOcean", icon: "simple-icons:digitalocean", color: "#0080FF" },
      { name: "GitHub Pages", icon: "simple-icons:githubpages" },
    ],
  },
  {
    category: "DevOps & build",
    items: [
      { name: "Docker", icon: "simple-icons:docker", color: "#2496ED", motion: "hop" },
      { name: "GitHub Actions", icon: "simple-icons:githubactions", color: "#2088FF" },
      { name: "Turborepo", icon: "simple-icons:turborepo", color: "#FF1E56" },
      { name: "esbuild", icon: "simple-icons:esbuild", color: "#FFCF00" },
      { name: "PostCSS", icon: "simple-icons:postcss", color: "#DD3A0A" },
      { name: "Sharp", icon: "simple-icons:sharp", color: "#99CC00" },
      { name: "Satori", icon: "isx/code" },
      { name: "Pages CMS", icon: "isx/document-text" },
      { name: "Google Drive API", icon: "simple-icons:googledrive", color: "#4285F4" },
    ],
  },
  {
    category: "Testing",
    items: [
      { name: "Vitest", icon: "simple-icons:vitest", color: "#00FF74" },
      { name: "Playwright", icon: "simple-icons:playwright", color: "#2EAD33" },
      { name: "Storybook", icon: "simple-icons:storybook", color: "#FF4785" },
      { name: "TesterArmy", icon: "isx/tick" },
    ],
  },
];

/** Home shows only these daily drivers, each with how many projects use it; the rest are on /stack. */
const CORE = ["TypeScript", "React", "Next.js", "NestJS", "PostgreSQL", "Prisma", "Tailwind CSS", "Zod"];

export const core: StackItem[] = CORE.map((name) => {
  const item = stack.flatMap((g) => g.items).find((i) => i.name === name);
  if (!item) throw new Error(`core stack names "${name}", which is not in the stack`);
  return item;
});
