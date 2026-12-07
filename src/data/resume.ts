// Single source of truth for the résumé. Consumed by:
//   - src/pages/resume.astro         (on-page A4 sheet, fitted live)
//   - scripts/resume-pdf.ts          (static A4 PDF in public/)
//   - src/data/resumeVariants.ts     (local-only focused variants: shared
//                                     identity/education + renderers)

import { FILL_HEIGHT_MM, PAGE_MARGIN_X_MM, PAGE_MARGIN_Y_MM } from "../lib/resumeFit";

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

export interface ResumeData {
  name: string;
  subtitle: string;
  location: string;
  contact: { label: string; href: string }[];
  experience: Experience[];
  skills: SkillGroup[];
  projects: Project[];
  projectsLink: { href: string; label: string };
  education: Education[];
  aiNote: { text: string; href: string; label: string };
  /** Names linked wherever they appear in a bullet, e.g. a product. */
  inlineLinks: { text: string; href: string }[];
}

/**
 * Every project the résumé can show. The public résumé picks two that don't
 * repeat its Experience; the variants pick their own by name.
 */
export const resumeProjects: readonly Project[] = [
  {
    name: "AI Document Management — RAG",
    desc: "Hackathon winner: document search and Q&A with a local LLM, LangChain, Chroma, and role-based access.",
    link: { href: "https://minkhantkyaw.com/projects/14-ai-document-management/", label: "case study" },
  },
  {
    name: "CoBudget — Independent product",
    desc: "Designed and built CoBudget after a group trip meant settling expenses by spreadsheet. Travelers can record costs offline and see who owes whom at the end. PostgreSQL row-level security keeps each group’s ledger private.",
    link: { href: "https://co-budget-snowy.vercel.app", label: "live demo" },
  },
  {
    name: "BurmaUni — EdTech Admin Portal",
    desc: "~30-module operations portal around a custom JWT/RBAC system and a reusable URL-state data-table hook.",
    link: { href: "https://burmauni.com", label: "burmauni.com" },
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

export const resume: ResumeData = {
  name: "Min Khant Kyaw",
  subtitle:
    "Full-stack TypeScript engineer with 4+ years in SaaS and banking. I scope products with clients, design the workflows, and ship the software.",
  location: "Yangon, Myanmar · remote (UTC+6:30) · open to relocation",
  contact: [
    { label: "hello@minkhantkyaw.com", href: "mailto:hello@minkhantkyaw.com" },
    { label: "+95 9 792 113 156", href: "tel:+959792113156" },
    { label: "github.com/Mink-a", href: "https://github.com/Mink-a" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/min-khant-kyaw-56b05724b/" },
    { label: "minkhantkyaw.com", href: "https://minkhantkyaw.com" },
  ],
  experience: [
    {
      role: "Software Engineer",
      company: "Meeeetup",
      companyUrl: "https://meeeetup.com",
      date: "Jan 2025 — Present",
      bullets: [
        "Shipped event ticketing and coworking booking for Japan on one Next.js platform, reusing registration and payments without forking the codebase.",
        "Built touchless check-in: MediaPipe filters frames in the browser before AWS Rekognition runs a paid match.",
        "Integrated Stripe Connect payouts; webhook and invoice retries no longer risk duplicate billing records.",
        "Moved transactional email off the request path with SQS, Lambda and SES.",
      ],
    },
    {
      role: "Frontend Software Engineer",
      company: "KBZ Bank",
      companyUrl: "https://www.kbzbank.com",
      date: "Nov 2023 — Jan 2025",
      bullets: [
        "Owned the corporate payroll frontend from the start. Defined the API with backend engineers and built an editor so customers could correct Excel rows before submitting payroll.",
        "Took over the cash-management system mid-build, connecting branch and ATM cash requests to transport teams.",
        "Integrated Net Promoter Score surveys with branch queues, printing branch- and topic-specific QR codes on tickets.",
      ],
    },
    {
      role: "Web Developer",
      company: "Myanmar Information Technology",
      companyUrl: "https://www.mit.com.mm",
      date: "Oct 2022 — Nov 2023",
      bullets: [
        "Built Odoo hotel booking and retail checkout workflows for clients in Myanmar, Singapore and Thailand.",
      ],
    },
    {
      role: "Freelance Developer",
      company: "Independent",
      date: "2022 — Present",
      bullets: [
        "Sole engineer on BurmaUni’s ~30-module operations portal. Staff can share filtered views across ~20 tables.",
        "Replaced MyanHealth’s legacy WordPress builder, preserving published content and adding ad impression and click tracking.",
      ],
    },
  ],
  skills: [
    { label: "Engineering", items: "TypeScript, React, Next.js, Node.js, NestJS, PostgreSQL, Prisma, Python, Vitest, Playwright" },
    { label: "Cloud & DevOps", items: "AWS, Cloudflare, Docker, GitHub Actions" },
    { label: "AI & LLMs", items: "Built Ask Min, my portfolio assistant, with the AI SDK." },
    { label: "AI-assisted coding", items: "I make the design decisions, set agent rules, write custom skills and review what ships. AI writes ~80% of my code." },
    { label: "Product & design", items: "Defined Burmese typography rules, design tokens and reusable components in Doop before building my portfolio." },
    { label: "Delivery & leadership", items: "Turn client priorities into scoped features, estimates and sprint plans." },
    { label: "Communication", items: "Explain technical trade-offs to clients and write guides in English (professional) and Burmese (native)." },
  ],
  projects: [resumeProject("CoBudget"), resumeProject("AI Document Management")],
  projectsLink: {
    href: "https://minkhantkyaw.com/projects/",
    label: "View all projects",
  },
  education: [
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
  ],
  aiNote: {
    text: "Plain-text résumé:",
    href: "https://minkhantkyaw.com/resume.md",
    label: "minkhantkyaw.com/resume.md",
  },
  inlineLinks: [
    { text: "touchless check-in", href: "https://minkhantkyaw.com/writing/2026-11-30-face-check-in-under-a-second/" },
    { text: "transactional email", href: "https://minkhantkyaw.com/projects/02-coworking-platform/" },
    { text: "write guides", href: "https://minkhantkyaw.com/writing/" },
    { text: "corporate payroll frontend", href: "https://minkhantkyaw.com/projects/07-kbz-payroll-h2h/" },
    { text: "cash-management system", href: "https://minkhantkyaw.com/projects/03-kbz-cash-management/" },
    { text: "BurmaUni", href: "https://minkhantkyaw.com/projects/08-burmauni/" },
    { text: "MyanHealth", href: "https://myanhealth.org" },
  ],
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
  --accent: #2b3a8f;
  --ink: #171717;
  --body: #4a4a46;
  --muted: #6c6c68;
  --rule: rgba(23, 23, 23, 0.1);
  --density: 1;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  font-family: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: var(--body);
  font-size: 11.5px;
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
  padding-bottom: calc(16px * var(--density));
  margin-bottom: calc(18px * var(--density));
  border-bottom: 1px solid var(--rule);
}
.resume-doc .name {
  color: var(--ink);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.1;
  margin: 0;
}
.resume-doc .subtitle {
  font-size: 11px;
  margin: 16px 0 0;
}
.resume-doc .contact {
  margin: calc(5px * var(--density)) 0 0;
  font-size: 10.5px;
}
.resume-doc .contact p { margin: 0; }
.resume-doc .contact a { color: var(--accent); }
.resume-doc .content { flex: 1 0 auto; }
.resume-doc h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ink);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: -0.005em;
  margin: 0 0 calc(10px * var(--density));
}
.resume-doc h2::before { content: ""; width: 6px; height: 6px; border-radius: 2px; background: var(--accent); }
.resume-doc section { margin-bottom: calc(16px * var(--density)); }
.resume-doc section:last-child { margin-bottom: 0; }
.resume-doc .entry { margin-bottom: calc(13px * var(--density)); break-inside: avoid; }
.resume-doc .entry:last-child { margin-bottom: 0; }
.resume-doc .date { font-weight: 400; color: var(--muted); white-space: nowrap; }
.resume-doc .company { color: var(--accent); font-weight: 600; }
.resume-doc .entry ul { margin: calc(4px * var(--density)) 0 0; padding-left: 14px; list-style: disc; }
.resume-doc .entry li + li { margin-top: 3px; }
.resume-doc .entry li,
.resume-doc .proj p { text-wrap: pretty; }
.resume-doc .entry li::marker { color: var(--muted); }
.resume-doc .proj,
.resume-doc .edu { margin-bottom: calc(8px * var(--density)); break-inside: avoid; }
.resume-doc .proj:last-child,
.resume-doc .edu:last-child { margin-bottom: 0; }
.resume-doc h3 { font-size: inherit; font-weight: 600; color: var(--ink); margin: 0; }
.resume-doc .skill-group { margin: 0 0 3px; }
.resume-doc .skill-group:last-child { margin-bottom: 0; }
.resume-doc .skill-group strong { color: var(--ink); font-weight: 600; }
.resume-doc .proj p,
.resume-doc .edu p { margin: calc(1px * var(--density)) 0 0; }
.resume-doc .accent { color: var(--accent); }
.resume-doc .more { margin: calc(8px * var(--density)) 0 0; }
.resume-doc .more a { color: var(--accent); font-weight: 600; }
.resume-doc .ai-note {
  margin-top: calc(10px * var(--density));
  padding-top: calc(9px * var(--density));
  border-top: 1px solid var(--rule);
  font-size: 10px;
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
    .join(" · ");

  const experience = data.experience
    .map((e) => {
      const company = e.companyUrl
        ? `<a class="company" href="${esc(e.companyUrl)}">${esc(e.company)}</a>`
        : `<span class="company">${esc(e.company)}</span>`;
      return `
      <div class="entry">
        <h3>${esc(e.role)} · ${company} <span class="date">· ${esc(e.date)}</span></h3>
        <ul>${e.bullets.map((b) => `<li>${linkify(b, data.inlineLinks)}</li>`).join("")}</ul>
      </div>`;
    })
    .join("");

  const skills = data.skills
    .map(
      (s) =>
        `<p class="skill-group"><strong>${esc(s.label)}:</strong> ${linkify(s.items, data.inlineLinks)}</p>`,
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

  return `
    <header>
      <${nameTag} class="name">${esc(data.name)}</${nameTag}>
      <p class="subtitle">${esc(data.subtitle)}</p>
      <div class="contact">
        <p>${contact}</p>
        <p>${esc(data.location)}</p>
      </div>
    </header>
    <div class="content">
      <section><h2>Experience</h2>${experience}</section>
      <section><h2>Selected Projects</h2>${projects}<p class="more"><a href="${esc(data.projectsLink.href)}">${esc(data.projectsLink.label)}</a></p></section>
      <section><h2>Skills</h2>${skills}</section>
      <section><h2>Education</h2>${education}</section>
    </div>
    <footer class="ai-note">${esc(data.aiNote.text)} <a href="${esc(data.aiNote.href)}">${esc(data.aiNote.label)}</a></footer>`;
}

/** Serializes the résumé to Markdown. */
export function renderResumeMarkdown(data: ResumeData = resume): string {
  const lines: string[] = [
    `# ${data.name}`,
    "",
    data.subtitle,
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
  lines.push("", `[${data.projectsLink.label}](${data.projectsLink.href})`);

  lines.push("", "## Skills", "");
  for (const s of data.skills) lines.push(`**${s.label}:** ${linked(s.items)}`, "");

  lines.push("## Education");
  for (const e of data.education) {
    lines.push("", `### ${e.school}`, e.field, `_${e.date}_`);
  }

  return lines.join("\n") + "\n";
}
