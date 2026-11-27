/**
 * Joins src/data/projectGroups.ts with the projects and experience collections
 * for /projects. Projects no group lists go into a trailing "More" group, with
 * a build warning, so content added in Pages CMS never disappears.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { projectGroups } from "../data/projectGroups";

export interface ProjectGroup {
  id: string;
  name: string;
  short: string;
  /** "2025 — now", or "" for groups without an experience entry. */
  years: string;
  /** Role and note, e.g. "Software Engineer · remote, for the Japanese market". */
  line: string;
  projects: CollectionEntry<"projects">[];
}

const year = (s: string) => Number(s.match(/\d{4}/)?.[0]);

/** Same format as Home's Experience rows. */
function span(e: CollectionEntry<"experience">): string {
  const from = year(e.data.start);
  const to = e.data.end === "Present" ? "now" : String(year(e.data.end));
  return String(from) === to ? to : `${from} — ${to}`;
}

export async function loadProjectGroups(): Promise<ProjectGroup[]> {
  const projects = await getCollection("projects");
  const experience = new Map((await getCollection("experience")).map((e) => [e.id, e]));
  const byId = new Map(projects.map((p) => [p.id, p]));
  const placed = new Set<string>();

  const groups: ProjectGroup[] = projectGroups.map((g) => {
    const exp = g.experience ? experience.get(g.experience) : undefined;
    if (g.experience && !exp) console.warn(`[projects] group "${g.id}" names experience "${g.experience}", which doesn't exist.`);
    const items = g.items.flatMap((id) => {
      const p = byId.get(id);
      if (!p) console.warn(`[projects] group "${g.id}" lists "${id}", which is not in the projects collection; skipped.`);
      if (!p || placed.has(id)) return [];
      placed.add(id);
      return [p];
    });
    return {
      id: g.id,
      name: g.name,
      short: g.short ?? g.name,
      years: exp ? span(exp) : "",
      line: [exp?.data.role, g.note].filter(Boolean).join(" · "),
      projects: items,
    };
  });

  const rest = projects.filter((p) => !placed.has(p.id)).sort((a, b) => b.data.order - a.data.order);
  if (rest.length) {
    console.warn(`[projects] not in src/data/projectGroups.ts, shown under "More": ${rest.map((p) => p.id).join(", ")}`);
    groups.push({ id: "more", name: "More", short: "More", years: "", line: "", projects: rest });
  }
  return groups.filter((g) => g.projects.length > 0);
}
