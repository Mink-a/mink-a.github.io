/**
 * Pulls bare http(s) URLs out of a finished answer so the thread can show them
 * as source pills (components/AskSheet.astro `.src`) instead of raw links.
 * On-site URLs become paths labelled from the build-time route map; other
 * hosts are labelled by hostname. Only the URLs are removed from the text.
 */
export type Source = { href: string; label: string; external: boolean };
export type Routes = Record<string, string>;

const SITE_HOSTS: Record<string, true> = { "minkhantkyaw.com": true, "www.minkhantkyaw.com": true };
const URL_RE = /https?:\/\/[^\s<>"')\]]+/g;

function toSource(raw: string, routes: Routes): Source | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (SITE_HOSTS[url.hostname] || url.host === location.host) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const href = path + url.hash;
    return { href, label: routes[path] ?? path, external: false };
  }
  return { href: url.href, label: url.hostname.replace(/^www\./, ""), external: true };
}

// Words that only point at a link ("See … and …", "More at …"). A sentence left
// with nothing else once its URLs are gone is dropped.
const GLUE: Record<string, true> = {
  see: true, visit: true, check: true, out: true, at: true, here: true, on: true, and: true, or: true,
  more: true, read: true, the: true, page: true, his: true, via: true, also: true, link: true, links: true,
};
const URL_MARK = "\u0000";

function tidy(sentence: string): string {
  return sentence
    .replace(/\(\s*(?:see\s*)?\)/gi, "")
    .replace(/\s+(?:at|on|here|via)\s*([.!?])/gi, "$1")
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ");
}

export function extractSources(text: string, routes: Routes): { text: string; sources: Source[] } {
  const sources: Source[] = [];
  const seen = new Set<string>();
  const marked = text.replace(URL_RE, (match) => {
    const trail = match.match(/[.,;:!?]+$/)?.[0] ?? "";
    const raw = trail ? match.slice(0, -trail.length) : match;
    const source = toSource(raw, routes);
    if (!source) return match;
    if (!seen.has(source.href)) {
      seen.add(source.href);
      sources.push(source);
    }
    return URL_MARK + trail;
  });
  if (sources.length === 0) return { text, sources };
  // Only sentences that held a link are touched.
  const cleaned = marked
    .split(/(?<=[.!?])[ \t]+|(?=\n)/)
    .map((sentence) => {
      if (!sentence.includes(URL_MARK)) return sentence;
      const stripped = tidy(sentence.replaceAll(URL_MARK, ""));
      const words = stripped.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
      return words.every((w) => GLUE[w]) ? "" : stripped;
    })
    .filter((s) => s !== "")
    .join(" ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
  return { text: cleaned, sources };
}
