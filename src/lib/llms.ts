import { getCollection, type CollectionEntry } from "astro:content";
import { capabilities } from "../data/capabilities";
import { renderResumeMarkdown, resume } from "../data/resume";
import { getEnglishDoc } from "./buildTranslate";
import { buildKnowledgeBase } from "./portfolio-context";
import { postEnglishMarkdownUrl, postMarkdownUrl, postToMarkdown } from "./postMarkdown";

/**
 * The files AI agents read (https://llmstxt.org), built from the same content
 * as the site:
 * - /llms.txt: a short index — who Min is, the facts a recruiter or agent
 *   needs first, and a link to a Markdown version of every page.
 * - /llms-full.txt: everything in one file — the assistant's knowledge base,
 *   the résumé, every case study and every post (English text where a
 *   translation exists).
 * - /projects/<id>.md and /resume.md: per-page Markdown the index links to
 *   (posts already have /writing/<id>.md).
 * Build-time only (it reads post translations from disk); the chat assistant
 * keeps using buildKnowledgeBase.
 */

type Project = CollectionEntry<"projects">;

/** Relative URL of a project's Markdown version (pages/projects/[...slug].md.ts). */
export const projectMarkdownUrl = (project: Project) => `/projects/${project.id}.md`;

const byOrder = (a: Project, b: Project) => b.data.order - a.data.order;

/** A case study as one Markdown document: title, summary, facts, then the write-up. */
export function projectToMarkdown(project: Project, origin: string): string {
  const d = project.data;
  const facts = [
    `Type: ${d.type}`,
    d.role && `My role: ${d.role}`,
    d.team && `Team: ${d.team}`,
    d.timeline && `Timeline: ${d.timeline}`,
    d.outcome && `Outcome: ${d.outcome}`,
    d.change && `What I'd change: ${d.change}`,
    `Tech: ${d.tech.join(", ")}`,
    d.demoUrl && `Live: ${d.demoUrl}`,
    d.repoUrl && `Repo: ${d.repoUrl}`,
    `Source: ${origin}/projects/${project.id}/`,
  ].filter(Boolean);
  return `# ${d.title}\n\n> ${d.description}\n\n${facts.join("\n")}\n\n${project.body ?? ""}\n`;
}

/** The résumé as Markdown, with where to get the PDF. */
export function resumeToMarkdown(origin: string): string {
  return `${renderResumeMarkdown()}\nPDF: ${origin}/Min-Khant-Kyaw-Resume.pdf\nSource: ${origin}/resume/\n`;
}

async function load() {
  const projects = (await getCollection("projects")).sort(byOrder);
  const posts = (await getCollection("writing", (p) => !p.data.draft)).sort(
    (a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime(),
  );
  const experience = (await getCollection("experience")).sort((a, b) => b.data.order - a.data.order);
  const english = new Map<string, string>();
  for (const post of posts) {
    if (post.data.lang === "en") continue;
    const en = await getEnglishDoc(post);
    if (en) english.set(post.id, en);
  }
  return { projects, posts, experience, english };
}

const year = (s: string) => Number(s.match(/\d{4}/)?.[0]);

export async function buildLlmsIndex(origin: string): Promise<string> {
  const { projects, posts, experience, english } = await load();
  const url = (path: string) => `${origin}${path}`;

  const starts = experience.map((e) => year(e.data.start)).filter(Number.isFinite);
  const span = starts.length ? new Date().getFullYear() - Math.min(...starts) : 0;
  const current = experience.find((e) => e.data.end === "Present" && e.id !== "02-freelance") ?? experience[0];
  const email = resume.contact.find((c) => c.href.startsWith("mailto:"))?.label ?? "hello@minkhantkyaw.com";

  const roles = experience
    .map((e) => {
      const at = e.data.company === "Independent" ? "" : ` at ${e.data.company}`;
      return `${e.data.role}${at} (${year(e.data.start)}–${e.data.end === "Present" ? "present" : year(e.data.end)})`;
    })
    .join("; ");

  const projectLines = projects
    .map((p) => `- [${p.data.title}](${url(projectMarkdownUrl(p))}): ${p.data.type}. ${p.data.description}`)
    .join("\n");

  const postLines = posts
    .map((p) => {
      const en = english.has(p.id) ? ` English version: ${url(postEnglishMarkdownUrl(p))}` : "";
      const lang = p.data.lang === "en" ? "" : ` (written in ${p.data.lang === "my" ? "Burmese" : p.data.lang})`;
      return `- [${p.data.title}](${url(postMarkdownUrl(p))}): ${p.data.description}${lang}${en}`;
    })
    .join("\n");

  return `# Min Khant Kyaw

> Full-stack software engineer working in TypeScript, focused on frontend, API design and system architecture. ${span}+ years building production web apps end to end. Based in Yangon, Myanmar; works remotely (UTC+6:30).

Key facts:

- Current role: ${current ? `${current.data.role} at ${current.data.company}` : "—"}. ${current?.data.description ?? ""}
- Experience: ${roles}.
- Availability: open to full-stack roles; remote, and open to relocation.
- Languages: English (professional), Burmese (native).
- Contact: ${email}. Résumé PDF: ${url("/Min-Khant-Kyaw-Resume.pdf")}
- Strengths: ${capabilities.map((c) => c.name).join(", ")}. Each comes with a line of proof in ${url("/llms-full.txt")}.

Every page below links to its Markdown version. Prefer these over the HTML pages; ${url("/llms-full.txt")} has all of them in one file.

## About

- [Résumé](${url("/resume.md")}): one-page résumé — experience, skills, selected projects, education.
- [Full context](${url("/llms-full.txt")}): who he is, what he brings (with proof), experience, every case study and post, in one file.

## Projects

${projectLines}

## Writing

${postLines}

## Optional

- [Home](${url("/")}): the portfolio home page (HTML).
- [About](${url("/about/")}): bio and photo (HTML).
- [All projects](${url("/projects/")}): projects grouped by employer (HTML).
- [Tech stack](${url("/stack/")}): every tool he has shipped with (HTML).
- [RSS](${url("/rss.xml")}): new writing.
- [Sitemap](${url("/sitemap-index.xml")}): every indexable page.
- [Privacy](${url("/privacy/")}) and [use policy](${url("/policy/")}), including the AI assistant on the site.
`;
}

export async function buildLlmsFull(origin: string): Promise<string> {
  const { projects, posts, english } = await load();
  const docs = [
    await buildKnowledgeBase(origin),
    resumeToMarkdown(origin),
    ...projects.map((p) => projectToMarkdown(p, origin)),
    ...posts.map((p) => {
      const en = english.get(p.id);
      return en
        ? `${en}\n\n(English translation of a post written in Burmese. Original: ${origin}${postMarkdownUrl(p)})\n`
        : postToMarkdown(p);
    }),
  ];
  return docs.map((d) => d.trim()).join("\n\n---\n\n") + "\n";
}
