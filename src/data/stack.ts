export interface StackItem {
  name: string;
  /** astro-icon name, e.g. "simple-icons:typescript" or "lucide:server" */
  icon: string;
}

export interface StackCategory {
  category: string;
  items: StackItem[];
}

/**
 * The Tech stack shown on Home and /stack. Every item is also in the résumé
 * skills (src/data/resume.ts) and the assistant's context
 * (src/lib/portfolio-context.ts); keep the three in sync.
 */
export const stack: StackCategory[] = [
  {
    category: "Languages",
    items: [
      { name: "TypeScript", icon: "simple-icons:typescript" },
      { name: "JavaScript", icon: "simple-icons:javascript" },
      { name: "Python", icon: "simple-icons:python" },
    ],
  },
  {
    category: "Frontend",
    items: [
      { name: "React", icon: "simple-icons:react" },
      { name: "Next.js", icon: "simple-icons:nextdotjs" },
      { name: "Astro", icon: "simple-icons:astro" },
      { name: "Tailwind CSS", icon: "simple-icons:tailwindcss" },
      { name: "TanStack Query", icon: "simple-icons:reactquery" },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Node.js", icon: "simple-icons:nodedotjs" },
      { name: "NestJS", icon: "simple-icons:nestjs" },
      { name: "Bun", icon: "simple-icons:bun" },
      { name: "Hono", icon: "simple-icons:hono" },
    ],
  },
  {
    category: "Data",
    items: [
      { name: "PostgreSQL", icon: "simple-icons:postgresql" },
      { name: "Prisma", icon: "simple-icons:prisma" },
      { name: "Supabase", icon: "simple-icons:supabase" },
      { name: "Redis", icon: "simple-icons:redis" },
    ],
  },
  {
    category: "Cloud & tools",
    items: [
      { name: "AWS", icon: "simple-icons:amazonwebservices" },
      { name: "Cloudflare", icon: "simple-icons:cloudflare" },
      { name: "Vercel", icon: "simple-icons:vercel" },
      { name: "Docker", icon: "simple-icons:docker" },
      { name: "GitHub Actions", icon: "simple-icons:githubactions" },
    ],
  },
];
