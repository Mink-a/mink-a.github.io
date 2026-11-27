export interface StackItem {
  name: string;
  /** astro-icon name, e.g. "simple-icons:typescript" or "lucide:server" */
  icon: string;
  /**
   * Brand colour (simple-icons hex) the icon takes on hover. Omitted for
   * black or near-black marks (Next.js, Bun, Prisma, AWS, Vercel), which
   * would vanish in dark mode; those go to ink instead.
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
 * The Tech stack shown on Home and /stack. Every item is also in the résumé
 * skills (src/data/resume.ts) and the assistant's context
 * (src/lib/portfolio-context.ts); keep the three in sync.
 */
export const stack: StackCategory[] = [
  {
    category: "Languages",
    items: [
      { name: "TypeScript", icon: "simple-icons:typescript", color: "#3178C6" },
      { name: "JavaScript", icon: "simple-icons:javascript", color: "#F7DF1E" },
      { name: "Python", icon: "simple-icons:python", color: "#3776AB" },
    ],
  },
  {
    category: "Frontend",
    items: [
      { name: "React", icon: "simple-icons:react", color: "#61DAFB", motion: "spin" },
      { name: "Next.js", icon: "simple-icons:nextdotjs" },
      { name: "Astro", icon: "simple-icons:astro", color: "#BC52EE" },
      { name: "Tailwind CSS", icon: "simple-icons:tailwindcss", color: "#06B6D4" },
      { name: "TanStack Query", icon: "simple-icons:reactquery", color: "#FF4154" },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Node.js", icon: "simple-icons:nodedotjs", color: "#5FA04E" },
      { name: "NestJS", icon: "simple-icons:nestjs", color: "#E0234E" },
      { name: "Bun", icon: "simple-icons:bun", motion: "hop" },
      { name: "Hono", icon: "simple-icons:hono", color: "#E36002" },
    ],
  },
  {
    category: "Data",
    items: [
      { name: "PostgreSQL", icon: "simple-icons:postgresql", color: "#4169E1" },
      { name: "Prisma", icon: "simple-icons:prisma" },
      { name: "Supabase", icon: "simple-icons:supabase", color: "#3FCF8E" },
      { name: "Redis", icon: "simple-icons:redis", color: "#FF4438" },
    ],
  },
  {
    category: "Cloud & tools",
    items: [
      { name: "AWS", icon: "simple-icons:amazonwebservices" },
      { name: "Cloudflare", icon: "simple-icons:cloudflare", color: "#F38020" },
      { name: "Vercel", icon: "simple-icons:vercel", motion: "hop" },
      { name: "Docker", icon: "simple-icons:docker", color: "#2496ED", motion: "hop" },
      { name: "GitHub Actions", icon: "simple-icons:githubactions", color: "#2088FF" },
    ],
  },
];
