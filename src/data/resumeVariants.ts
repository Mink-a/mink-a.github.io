// Focused résumé variants, rendered only locally as PDFs:
// `bun run resume:pdf frontend` writes resumes/Min-Khant-Kyaw-Frontend.pdf
// (gitignored). Nothing on the site imports this module: no page, no PDF in
// public/, no llms.txt. To change a variant, edit it here and re-run.
//
// Identity, skills, AI-assisted coding and the footer come from the public
// résumé (src/data/resume.ts); background details use its shared catalogue.
// Role-specific headlines, bullets and projects are written out in full.

import { resume, resumeEducation, resumeLanguages, resumeProject as project, type ResumeData } from "./resume";

export type ResumeVariantSlug = "fullstack" | "frontend" | "backend";

export interface ResumeVariant {
  slug: ResumeVariantSlug;
  /** PDF file name (without extension). */
  fileName: string;
  data: ResumeData;
}

/** Shared, never re-emphasised: who you are and where you studied. */
const shared = {
  name: resume.name,
  title: resume.title,
  location: resume.location,
  contact: resume.contact,
  education: resumeEducation,
  languages: resumeLanguages,
  aiNote: resume.aiNote,
  inlineLinks: resume.inlineLinks,
  skills: resume.skills,
} satisfies Partial<ResumeData>;

// Role headers come from the base résumé; variants reword and reorder bullets
// without changing an employer or a date.
const [meeeetup, kbz, mit, freelance] = resume.experience;

const frontend: ResumeData = {
  ...shared,
  title: "Frontend engineer",
  subtitle:
    "Specialising in React, Next.js and TypeScript — building production web interfaces, from virtualized data tables to in-browser computer vision.",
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
        "Built WP Auto Social’s preview/approval workflow and custom captions/images, with automatic sharing to Facebook, YouTube, Telegram, and PostPeer-connected networks.",
      ],
    },
  ],
  projects: [project("BurmaUni"), project("Meeeetup")],
};

const backend: ResumeData = {
  ...shared,
  title: "Backend engineer",
  subtitle:
    "Specialising in NestJS, TypeScript and PostgreSQL — designing relational domains, APIs, payments and event-driven AWS pipelines.",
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
        "Built WP Auto Social integrations for Facebook, YouTube, Telegram, and PostPeer, including automatic sharing, post history, and Facebook-to-draft imports.",
      ],
    },
  ],
  projects: [project("AI Document Management"), project("Meeeetup")],
};

export const resumeVariants: readonly ResumeVariant[] = [
  // Full-stack is the public résumé as-is.
  { slug: "fullstack", fileName: "Min-Khant-Kyaw-Fullstack", data: resume },
  { slug: "frontend", fileName: "Min-Khant-Kyaw-Frontend", data: frontend },
  { slug: "backend", fileName: "Min-Khant-Kyaw-Backend", data: backend },
];
