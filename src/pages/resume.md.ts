import type { APIContext } from "astro";
import { resumeToMarkdown } from "../lib/llms";

export function GET({ site }: APIContext) {
  const origin = (site ?? new URL("https://minkhantkyaw.com")).origin;
  return new Response(resumeToMarkdown(origin), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
