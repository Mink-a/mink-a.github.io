import type { APIContext } from "astro";
import { buildLlmsFull } from "../lib/llms";

export async function GET(context: APIContext) {
  const origin = (context.site ?? new URL("https://minkhantkyaw.com")).origin;
  return new Response(await buildLlmsFull(origin), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
