// Single source of truth for the résumé. Consumed by:
//   - src/pages/resume.astro         (on-page A4 sheet, fitted live)
//   - scripts/resume-pdf.ts          (static A4 PDF in public/)
//   - src/data/resumeVariants.ts     (local-only focused variants: shared
//                                     identity/education + renderers)

import { FILL_HEIGHT_MM, PAGE_MARGIN_X_MM, PAGE_MARGIN_Y_MM } from "../lib/resumeFit";
import { stack } from "./stack";
import { aiAssistedCoding } from "./capabilities";

export interface Experience {
  role: string;
  company: string;
  /** Company website; the company name links to it. */
  companyUrl?: string;
  date: string;
  bullets: string[];
}
export interface SkillGroup {
  label: string;
  items: string;
  description?: string;
}
export interface Project {
  name: string;
  desc: string;
  link?: { href: string; label: string };
}
export interface Education {
  school: string;
  date: string;
  field: string;
}
export interface Language {
  name: string;
  level: string;
}

export interface ResumeData {
  name: string;
  title: string;
  subtitle: string;
  location: string;
  contact: { label: string; href: string }[];
  experience: Experience[];
  skills: SkillGroup[];
  projects: Project[];
  education: Education[];
  /** Sidebar "Languages" — separate from the Skills section (like Brittany's Interests). */
  languages: Language[];
  aiNote: { text: string; href: string; label: string };
  /** Names linked wherever they appear in a bullet, e.g. a product. */
  inlineLinks: { text: string; href: string }[];
}

/** Project catalogue shared by the public résumé and local variants. */
export const resumeProjects: readonly Project[] = [
  {
    name: "AI Document Management — RAG",
    desc: "Hackathon-winning, Google-Drive-style document manager with a LangChain + Chroma RAG pipeline over a local LLM and per-department/user RBAC. React + NestJS.",
  },
  {
    name: "MyanHealth — Health News",
    desc: "Burmese-first health news: custom WordPress theme, ad tracking, and WP Auto Social publishing.",
    link: { href: "https://myanhealth.org", label: "Live site" },
  },
  {
    name: "BurmaUni — EdTech Admin Portal",
    desc: "~30-module operations portal around a custom JWT/RBAC system and a reusable URL-state data-table hook.",
  },
  {
    name: "Meeeetup — Event & Coworking",
    desc: "Two production Next.js products on one shared, multi-tenant engine (Turborepo), with touchless facial check-in (MediaPipe + AWS Rekognition).",
  },
];

/** The résumé project whose name starts with `name`. */
export const resumeProject = (name: string): Project => {
  const p = resumeProjects.find((x) => x.name.startsWith(name));
  if (!p) throw new Error(`Unknown project: ${name}`);
  return p;
};

/** Background details used by identity metadata and local résumé variants. */
export const resumeEducation: Education[] = [
  {
    school: "The European International University (EIU-Paris)",
    date: "Expected 2027",
    field: "BSc Information Science",
  },
  {
    school: "University of Technology (Yadanarbon Cyber City)",
    date: "2015 — 2020",
    field: "Computer Engineering studies",
  },
];

export const resumeLanguages: Language[] = [
  { name: "English", level: "professional" },
  { name: "Burmese", level: "native" },
];

export const resume: ResumeData = {
  name: "Min Khant Kyaw",
  title: "Full-stack software engineer",
  subtitle:
    "with 4+ years of experience working in TypeScript, focused on frontend, API design, and system architecture — shipping secure, reliable production applications end to end.",
  location: "Remote | Open to relocate",
  contact: [
    { label: "hello@minkhantkyaw.com", href: "mailto:hello@minkhantkyaw.com" },
    { label: "+959 79211 3156", href: "tel:+959792113156" },
    { label: "github.com/Mink-a", href: "https://github.com/Mink-a" },
    { label: "linkedin.com/in/min-khant-kyaw-swe", href: "https://www.linkedin.com/in/min-khant-kyaw-swe" },
    { label: "minkhantkyaw.com", href: "https://minkhantkyaw.com" },
  ],
  experience: [
    {
      role: "Software Engineer",
      company: "MeeeetUp",
      companyUrl: "https://meeeetup.com",
      date: "Jan 2025 — Oct 2026",
      bullets: [
        "Built and shipped two production Next.js products — an event-management platform and a coworking reception system — on a single shared, multi-tenant engine where a second product launches through configuration rather than a fork (Next.js, React, TypeScript, Turborepo monorepo).",
        "Engineered a touchless facial check-in pipeline layering in-browser MediaPipe quality gating in front of AWS Rekognition matching to control cost and latency.",
        "Modeled a ~40-table domain in Prisma and PostgreSQL with Zod schemas as the single source of truth across the database, API routes, server actions, and forms.",
        "Integrated Stripe and Stripe Connect for ticketing and host payouts, and decoupled transactional email from the request path via SQS, AWS Lambda, and SES.",
      ],
    },
    {
      role: "Frontend Software Engineer",
      company: "KBZ Bank",
      companyUrl: "https://www.kbzbank.com",
      date: "Nov 2023 — Dec 2024",
      bullets: [
        "Built customer-facing and internal banking systems for Myanmar's largest private bank under tight reliability and regulatory requirements (React, NestJS, Oracle Database).",
        "Engineered the frontend of a host-to-host payroll tool end to end — an Excel-upload, Zod-validated, editable and virtualized review table modeled as a Redux state machine.",
        "Led delivery of a full-stack cash-management system inherited mid-build from a senior engineer, linking branch and ATM cash requests to cash-in-transit fulfillment.",
        "Extended an NPS platform and integrated it with the branch queue-management system to print survey QR codes onto queue tickets per branch and topic.",
      ],
    },
    {
      role: "Web Developer",
      company: "Myanmar Information Technology",
      companyUrl: "https://www.mit.com.mm",
      date: "Oct 2022 — Nov 2023",
      bullets: [
        "Built and customized Odoo ERP solutions for enterprise clients across vertical markets using Python backend modules and JavaScript frontends.",
        "Engineered a drag-and-drop room-reservation calendar — a visual booking timeline — for Odoo's free Community edition, where Enterprise planning views aren't available.",
        "Customized Odoo's point-of-sale for retail clients and integrated it into each client's wider Odoo deployment.",
      ],
    },
    {
      role: "Freelance Developer",
      company: "Independent",
      date: "2022 — Present",
      bullets: [
        "Architect and ship full-stack products for clients alongside full-time roles, owning technical decisions from setup through deployment.",
        "Built BurmaUni’s EdTech portal with custom JWT/RBAC (route, component, and action enforcement), concurrency-safe silent refresh, and a reusable URL-state data-table hook across ~20 server-side grids.",
        "Built MyanHealth’s custom WordPress theme and design system, with nine tracked ad slots and a Tailwind CSS v4 + esbuild pipeline.",
        "Built WP Auto Social, a custom WordPress plugin for Facebook, YouTube, Telegram, and PostPeer auto-sharing, with editorial approval and Facebook-to-draft imports.",
      ],
    },
  ],
  skills: stack.reduce<SkillGroup[]>((groups, { category, items }) => {
    const label = category === "Frontend" || category === "Backend"
      ? "Full-stack development"
      : category;
    const names = items.map(({ name }) => name).join(category === aiAssistedCoding.name ? " · " : ", ");
    const group = groups.find((entry) => entry.label === label);
    if (group) group.items += `, ${names}`;
    else groups.push({
      label,
      items: names,
      description: category === aiAssistedCoding.name ? aiAssistedCoding.proof : undefined,
    });
    return groups;
  }, []),
  projects: [
    resumeProject("Meeeetup"),
    resumeProject("AI Document Management"),
    resumeProject("BurmaUni"),
    resumeProject("MyanHealth"),
  ],
  education: [],
  languages: [],
  aiNote: {
    text: "Machine-readable version of this résumé for AI screeners & ATS:",
    href: "https://minkhantkyaw.com/resume.md",
    label: "minkhantkyaw.com/resume.md",
  },
  inlineLinks: [],
};

/**
 * Styles for the résumé, scoped under `.resume-doc` so they never leak into
 * the site.
 *
 * `--density` scales the gaps between blocks, not their font sizes or line
 * heights. `src/lib/resumeFit.ts` sets it so the content fits the page.
 *
 * The sheet is exactly one A4 page on every screen (210mm × 297mm; /resume
 * scales it down on narrow screens instead of reflowing it) and a flex
 * column, so `.content` absorbs any slack and the footer stays at the bottom.
 *
 * Page margins are the sheet's own padding, with `@page { margin: 0 }`: the
 * browser print dialog draws its header/footer (date, title, URL, page
 * number) inside the `@page` margin, so a zero margin leaves it no room and
 * the printed page carries only the résumé.
 */
export const resumeCSS = `
.resume-doc {
  --accent: #2d53e0;
  --ink: #1a1a1a;
  --body: #3a3a3a;
  --muted: #8a8a8a;
  --rule: rgba(23, 23, 23, 0.1);
  --density: 1;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  font-family: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: var(--body);
  font-size: 11px;
  line-height: 16px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.resume-doc a { color: inherit; text-decoration: none; }
/* On screen, links inside text need more than colour to stand out (WCAG 1.4.1); the PDF stays clean. */
@media screen {
  .resume-doc a {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
    text-decoration-color: color-mix(in srgb, var(--accent) 45%, transparent);
  }
}
/* On screen: one white A4 page; its padding is the printed page margin, so
   the content box is the same 182mm x 271mm the PDF prints into. */
@media screen {
  .resume-doc {
    background: #fff;
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    padding: ${PAGE_MARGIN_Y_MM}mm ${PAGE_MARGIN_X_MM}mm;
    /* Edge drawn as a shadow ring, not a border, so it takes no layout width. */
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 24px 60px -28px rgba(0, 0, 0, 0.35);
  }
}

@page { size: A4; margin: 0; }
@media print {
  .resume-doc {
    width: 210mm;
    margin: 0;
    padding: ${PAGE_MARGIN_Y_MM}mm ${PAGE_MARGIN_X_MM}mm;
    min-height: ${FILL_HEIGHT_MM + PAGE_MARGIN_Y_MM * 2}mm;
  }
}

.resume-doc header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: calc(14px * var(--density));
}
.resume-doc .name {
  color: var(--accent);
  font-size: 40px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.05;
  margin: 0;
}
.resume-doc .subtitle {
  font-size: 11px;
  line-height: 17px;
  color: var(--muted);
  max-width: 88mm;
  margin: 10px 0 0;
}
.resume-doc .subtitle strong { font-weight: inherit; }
.resume-doc .contact {
  font-size: 10.5px;
  text-align: right;
  white-space: nowrap;
  flex-shrink: 0;
}
.resume-doc .contact p { margin: 0 0 4px; }
.resume-doc .contact p:last-child { margin-bottom: 0; }
.resume-doc .contact a { color: var(--body); }
.resume-doc .content { flex: 1 0 auto; display: flex; gap: 32px; align-items: flex-start; }
.resume-doc .main { flex: 1 1 auto; min-width: 0; }
.resume-doc .sidebar { width: 63mm; flex: 0 0 63mm; font-size: 10.5px; line-height: 15.5px; color: #4a4a4a; }
.resume-doc h2 {
  color: var(--accent);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.01em;
  margin: 0 0 calc(10px * var(--density));
}
.resume-doc section { margin-bottom: calc(12px * var(--density)); }
.resume-doc section:last-child { margin-bottom: 0; }
.resume-doc .entry { margin-bottom: calc(16px * var(--density)); break-inside: avoid; }
.resume-doc .entry:last-child { margin-bottom: 0; }
.resume-doc .date { font-weight: 400; color: var(--muted); white-space: nowrap; }
.resume-doc .entry h3 { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 11.5px; }
.resume-doc .entry .date { font-size: 10px; }
.resume-doc .company { color: var(--accent); font-weight: 600; }
.resume-doc .entry ul { margin: calc(8px * var(--density)) 0 0; padding-left: 15px; list-style: disc; }
.resume-doc .entry li + li { margin-top: 4px; }
.resume-doc .entry li,
.resume-doc .proj p { text-wrap: pretty; }
.resume-doc .entry li::marker { color: var(--muted); }
.resume-doc .proj,
.resume-doc .edu { margin-bottom: calc(14px * var(--density)); break-inside: avoid; }
.resume-doc .proj:last-child,
.resume-doc .edu:last-child { margin-bottom: 0; }
.resume-doc h3 { font-size: inherit; font-weight: 600; color: var(--ink); margin: 0; }
.resume-doc .skill-group { margin: 0 0 calc(6px * var(--density)); }
.resume-doc .skill-group:last-child { margin-bottom: 0; }
.resume-doc .skill-group p { margin: 0; }
.resume-doc .skill-group p + p { margin-top: calc(4px * var(--density)); }
.resume-doc .sidebar .skill-group strong,
.resume-doc .sidebar .proj h3 { display: block; font-size: 11px; line-height: 16px; color: var(--ink); font-weight: 600; margin-bottom: 3px; }
.resume-doc .lang-item { margin: 0 0 2px; }
.resume-doc .lang-item:last-child { margin-bottom: 0; }
.resume-doc .lang-item strong { color: var(--ink); font-weight: 600; }

.resume-doc .proj p,
.resume-doc .edu p { margin: calc(1px * var(--density)) 0 0; }
.resume-doc .accent { color: var(--accent); }
.resume-doc .ai-note {
  margin-top: calc(10px * var(--density));
  padding-top: calc(9px * var(--density));
  border-top: 1px solid var(--rule);
  font-size: 9px;
  text-align: center;
  color: var(--muted);
}
.resume-doc .ai-note a { color: var(--accent); }
`;

/**
 * Escapes text for HTML interpolation. The résumé is plain text, so this is a
 * no-op visually (`&` in "Data & AI" becomes `&amp;`, which renders
 * identically).
 */
const esc = (s: string): string =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Escaped bullet text with each `inlineLinks` name linked at its first mention. */
const linkify = (text: string, links: ResumeData["inlineLinks"]): string =>
  links.reduce(
    (html, l) => html.replace(esc(l.text), `<a class="accent" href="${esc(l.href)}">${esc(l.text)}</a>`),
    esc(text),
  );

/**
 * Renders the résumé markup (the inner content of `.resume-doc`). `embedded`:
 * the sheet sits inside a page with its own <h1> (/resume), so the name is not
 * a heading there; the PDF keeps it as the <h1>.
 */
export function renderResumeBody(data: ResumeData = resume, opts: { embedded?: boolean } = {}): string {
  const nameTag = opts.embedded ? "p" : "h1";
  const contact = data.contact
    .map((c) => `<a href="${esc(c.href)}">${esc(c.label)}</a>`)
    .join("</p><p>");

  const experience = data.experience
    .map((e) => {
      const company = e.companyUrl
        ? `<a class="company" href="${esc(e.companyUrl)}">${esc(e.company)}</a>`
        : `<span class="company">${esc(e.company)}</span>`;
      return `
      <div class="entry">
        <h3><span>${esc(e.role)} · ${company}</span><span class="date">${esc(e.date)}</span></h3>
        <ul>${e.bullets.map((b) => `<li>${linkify(b, data.inlineLinks)}</li>`).join("")}</ul>
      </div>`;
    })
    .join("");

  const skills = data.skills
    .map(
      (s) =>
        `<div class="skill-group"><strong>${esc(s.label)}</strong>${s.description ? `<p>${esc(s.description)}</p>` : ""}<p>${linkify(s.items, data.inlineLinks)}</p></div>`,
    )
    .join("");

  const projects = data.projects
    .map(
      (p) =>
        `<div class="proj"><h3>${esc(p.name)}</h3><p>${
          p.link
            ? `<a class="accent" href="${esc(p.link.href)}">${esc(p.link.label)}</a> · `
            : ""
        }${esc(p.desc)}</p></div>`,
    )
    .join("");

  const education = data.education
    .map(
      (e) =>
        `<div class="edu"><h3>${esc(e.school)}</h3><p>${esc(e.field)} <span class="date">· ${esc(e.date)}</span></p></div>`,
    )
    .join("");

  const languages = data.languages
    .map((l) => `<p class="lang-item"><strong>${esc(l.name)}</strong> (${esc(l.level)})</p>`)
    .join("");

  return `
    <header>
      <div class="head-main">
        <${nameTag} class="name">${esc(data.name)}</${nameTag}>
        <p class="subtitle"><strong>${esc(data.title)}</strong> ${esc(data.subtitle)}</p>
      </div>
      <div class="contact">
        <p>${contact}</p>
        <p>${esc(data.location)}</p>
      </div>
    </header>
    <div class="content">
      <div class="main">
        <section><h2>Experience</h2>${experience}</section>
        ${education ? `<section><h2>Education</h2>${education}</section>` : ""}
        ${languages ? `<section><h2>Languages</h2>${languages}</section>` : ""}
      </div>
      <div class="sidebar">
        <section><h2>Skills</h2>${skills}</section>
        <section><h2>Selected Projects</h2>${projects}</section>
      </div>
    </div>
    <footer class="ai-note">${esc(data.aiNote.text)} <a href="${esc(data.aiNote.href)}">${esc(data.aiNote.label)}</a></footer>`;
}

/** Serializes the résumé to Markdown. */
export function renderResumeMarkdown(data: ResumeData = resume): string {
  const lines: string[] = [
    `# ${data.name}`,
    "",
    `**${data.title}** ${data.subtitle}`,
    "",
    [...data.contact.map((c) => `[${c.label}](${c.href})`), data.location].join(" · "),
    "",
    "## Experience",
  ];

  const linked = (text: string) => data.inlineLinks.reduce(
    (value, l) => value.replace(l.text, `[${l.text}](${l.href})`),
    text,
  );
  for (const e of data.experience) {
    const company = e.companyUrl ? `[${e.company}](${e.companyUrl})` : e.company;
    lines.push("", `### ${e.role} · ${company}`, `_${e.date}_`, "");
    for (const b of e.bullets) lines.push(`- ${linked(b)}`);
  }

  lines.push("", "## Selected Projects");
  for (const p of data.projects) {
    lines.push("", `### ${p.name}`, p.link ? `[${p.link.label}](${p.link.href}) · ${p.desc}` : p.desc);
  }

  lines.push("", "## Skills", "");
  for (const s of data.skills) {
    lines.push(`**${s.label}:**`, ...(s.description ? ["", s.description, ""] : []), linked(s.items), "");
  }

  if (data.education.length) lines.push("## Education");
  for (const e of data.education) {
    lines.push("", `### ${e.school}`, e.field, `_${e.date}_`);
  }

  if (data.languages.length) lines.push("", "## Languages");
  for (const l of data.languages) lines.push("", `- **${l.name}** (${l.level})`);

  return lines.join("\n") + "\n";
}
