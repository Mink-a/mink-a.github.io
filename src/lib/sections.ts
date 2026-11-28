import type { MarkdownHeading } from "astro";

export type Section = { id: string; title: string; note: string };

const NOTE_MAX = 140;

/** Markdown inline syntax down to plain text: links, images, code, emphasis. */
const plain = (s: string): string =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, "$2")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

const clip = (s: string): string => {
  if (s.length <= NOTE_MAX) return s;
  const cut = s.slice(0, NOTE_MAX);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), NOTE_MAX - 20)).replace(/[,;:.\s]+$/, "")}…`;
};

/**
 * The page's h2 sections for the tick rail, each with a one-line note: the
 * first prose paragraph under the heading in the Markdown body. Headings come
 * from Astro's render() (their ids match the rendered h2s); the body is walked
 * in the same order, skipping fenced code.
 */
export function sectionsFor(body: string | undefined, headings: MarkdownHeading[]): Section[] {
  const h2 = headings.filter((h) => h.depth === 2);
  const notes: string[] = [];
  let fence = false;
  let inSection = false;
  let para: string[] = [];
  const flush = () => {
    if (inSection && para.length && notes.length > 0 && !notes[notes.length - 1]) notes[notes.length - 1] = clip(plain(para.join(" ")));
    para = [];
  };
  for (const raw of (body ?? "").split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```") || line.startsWith("~~~")) {
      flush();
      fence = !fence;
      continue;
    }
    if (fence) continue;
    if (/^##\s/.test(line)) {
      flush();
      notes.push("");
      inSection = true;
      continue;
    }
    // Headings, lists, quotes, tables, images and HTML end a paragraph and never start one.
    if (!line || /^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\||!\[|<)/.test(line)) {
      flush();
      continue;
    }
    para.push(line);
  }
  flush();
  // A heading that slugs to nothing (e.g. "." in the terminal guide) has no id to link to.
  return h2.map((h, i) => ({ id: h.slug, title: h.text, note: notes[i] ?? "" })).filter((s) => s.id);
}
