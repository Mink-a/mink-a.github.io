import type { APIContext, GetStaticPaths } from "astro";
import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";
import { projectToMarkdown } from "../../lib/llms";

export const getStaticPaths: GetStaticPaths = async () => {
  const projects = await getCollection("projects");
  return projects.map((project) => ({ params: { slug: project.id }, props: { project } }));
};

export function GET({ props, site }: APIContext) {
  const { project } = props as { project: CollectionEntry<"projects"> };
  const origin = (site ?? new URL("https://minkhantkyaw.com")).origin;
  return new Response(projectToMarkdown(project, origin), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
