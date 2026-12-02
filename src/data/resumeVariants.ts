// Focused résumé variants, shown ONLY in the admin panel (src/components/admin/
// ResumeVariants.tsx). Nothing public imports this module: no page, no PDF in
// public/, no llms.txt — it is bundled solely into the client-only admin
// island. To change a variant, edit it here; the admin preview refits itself.
//
// Identity, contact, education and the footer come from the public résumé
// (src/data/resume.ts) so they never drift. Everything a variant is meant to
// re-emphasise — headline, bullet order, skills order, projects — is written
// out in full so it can be reworded per variant.

import { resume, resumeProject as project, type ResumeData } from "./resume";

export type ResumeVariantSlug = "fullstack" | "frontend" | "backend";

export interface ResumeVariant {
  slug: ResumeVariantSlug;
  /** Tab label in the admin panel. */
  label: string;
  /** Suggested PDF file name (without extension). */
  fileName: string;
  data: ResumeData;
}

/** Shared, never re-emphasised: who you are and where you studied. */
const shared = {
  name: resume.name,
  location: resume.location,
  contact: resume.contact,
  projectsLink: resume.projectsLink,
  education: resume.education,
  aiNote: resume.aiNote,
  inlineLinks: resume.inlineLinks,
} satisfies Partial<ResumeData>;

// Role headers (title, company, link, dates), skill groups and projects come
// from the base résumé, so a variant can only reorder and reword bullets and
// reorder skills — never change an employer, a date, or a skill list.
const [meeeetup, kbz, mit, freelance] = resume.experience;
/** Every base skill group, in the given order. */
const skills = (order: string[]) => {
  if (order.length !== resume.skills.length || new Set(order).size !== order.length) {
    throw new Error("A variant must order every skill group exactly once");
  }
  return order.map((label) => {
    const s = resume.skills.find((x) => x.label === label);
    if (!s) throw new Error(`Unknown skill group: ${label}`);
    return s;
  });
};

const frontend: ResumeData = {
  ...shared,
  subtitle:
    "Frontend engineer specialising in React, Next.js and TypeScript — building production web interfaces, from virtualized data tables to in-browser computer vision.",
  experience: [
    {
      ...meeeetup,
      bullets: [
        "Shipped Japanese event ticketing and coworking booking on one multi-tenant Next.js platform and a shared React UI.",
        "Built touchless check-in with a MediaPipe browser gate that rejects unusable frames before AWS Rekognition matching.",
        "Reused Zod schemas across forms, server actions, and APIs, backed by a shared Prisma and PostgreSQL model.",
        "Integrated Stripe ticketing and Stripe Connect payouts; moved transactional email to SQS, Lambda, and SES.",
      ],
    },
    {
      ...kbz,
      bullets: [
        "Owned the corporate payroll frontend from scratch, with a virtualized Excel review table and a Redux workflow.",
        "Integrated branch queues with Net Promoter Score surveys, printing branch- and topic-specific QR codes on tickets.",
        "Took over the cash-management system mid-build and extended the branch and ATM cash request workflow.",
      ],
    },
    {
      ...mit,
      bullets: [
        "Built a drag-and-drop room booking calendar for Odoo Community and customized point-of-sale workflows.",
        "Delivered Odoo ERP customizations in Python and JavaScript for clients in Myanmar, Singapore, and Thailand.",
      ],
    },
    {
      ...freelance,
      bullets: [
        "Sole engineer on BurmaUni: built role-based access controls and URL-driven tables reused across ~20 grids.",
        "Replaced MyanHealth’s legacy WordPress builder while preserving published content and adding ad tracking.",
      ],
    },
  ],
  skills: skills([
    "Engineering",
    "Product & design",
    "Communication",
    "Delivery & leadership",
    "AI-assisted coding",
    "Cloud & DevOps",
    "AI & LLMs",
  ]),
  projects: [project("BurmaUni"), project("Meeeetup")],
};

const backend: ResumeData = {
  ...shared,
  subtitle:
    "Backend engineer specialising in NestJS, TypeScript and PostgreSQL — designing relational domains, APIs, payments and event-driven AWS pipelines.",
  experience: [
    {
      ...meeeetup,
      bullets: [
        "Modeled platform-fee invoices as immutable snapshots in Prisma and PostgreSQL so they survive organizer deletion.",
        "Tracked authorization separately from invoice payment so a card hold never marked an invoice paid.",
        "Made Stripe webhook handling and recurring invoice jobs safe to retry without duplicating financial records.",
        "Integrated Stripe ticketing and Stripe Connect payouts; moved transactional email to SQS, Lambda, and SES.",
        "Shipped event ticketing and coworking booking for Japan on one multi-tenant Next.js platform instead of forking.",
        "Filtered frames with MediaPipe on-device so AWS Rekognition only matched usable images for touchless check-in.",
      ],
    },
    {
      ...kbz,
      bullets: [
        "Took over the cash-management system mid-build, linking branch and ATM cash requests to cash-in-transit fulfillment.",
        "Integrated the Net Promoter Score survey platform with branch queues to print branch- and topic-specific QR codes.",
        "Co-defined the corporate payroll API contract and built the React workflow for validating and correcting Excel uploads.",
      ],
    },
    {
      ...mit,
      bullets: [
        "Built Odoo ERP customizations in Python and JavaScript for clients in Myanmar, Singapore, and Thailand.",
        "Integrated custom point-of-sale workflows into Odoo and added a drag-and-drop room booking calendar.",
      ],
    },
    {
      ...freelance,
      bullets: [
        "Sole engineer on BurmaUni: designed role-based access controls and a single-flight JWT refresh flow for the admin portal.",
        "Replaced MyanHealth’s legacy WordPress builder while preserving content and adding ad impression and click tracking.",
      ],
    },
  ],
  skills: skills([
    "Engineering",
    "Cloud & DevOps",
    "AI & LLMs",
    "Delivery & leadership",
    "AI-assisted coding",
    "Communication",
    "Product & design",
  ]),
  projects: [project("AI Document Management"), project("Meeeetup")],
};

export const resumeVariants: readonly ResumeVariant[] = [
  // Full-stack is the public résumé as-is.
  { slug: "fullstack", label: "Full-stack", fileName: "Min-Khant-Kyaw-Fullstack", data: resume },
  { slug: "frontend", label: "Frontend", fileName: "Min-Khant-Kyaw-Frontend", data: frontend },
  { slug: "backend", label: "Backend", fileName: "Min-Khant-Kyaw-Backend", data: backend },
];
