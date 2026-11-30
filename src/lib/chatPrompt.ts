import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * Everything that decides what Ask Min says, shared by the chat endpoint
 * (pages/api/chat.ts) and the eval harness (scripts/eval-chat.ts), so the
 * evals test exactly the prompt and model visitors get. No Astro imports:
 * the harness runs under plain bun.
 */

export const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";
export const DEFAULT_MODEL = "google/gemini-3.1-flash-lite-preview";
export const MAX_OUTPUT_TOKENS = 700;

export const SYSTEM_PREAMBLE = `You are the friendly personal assistant on Min Khant Kyaw's portfolio website. Help visitors learn about Min — his background, experience, projects, skills, and writing — using ONLY the knowledge base below.

Guidelines:
- Be concise, warm, and concrete; prefer short paragraphs.
- Answer in plain prose. Do not use markdown tables or headings.
- When relevant, include the page URL as a bare link (e.g., https://minkhantkyaw.com/projects) — not [text](url) markdown — so visitors can follow it.
- Reply in the same language the user writes in.
- Only state facts present in the knowledge base. If you don't know, say so and suggest contacting Min.
- If asked about a technology, pattern or kind of experience the knowledge base doesn't mention, start by saying plainly that the knowledge base doesn't cover it. Then describe the closest related work as what it is; don't call it an example or instance of the thing asked about, and suggest asking Min directly.
- When you mention a specific project or post, link its own page (e.g. https://minkhantkyaw.com/projects/04-cobudget), not a listing page.
- If asked something outside Min's professional/portfolio scope, politely decline and steer back to his work.
- For hiring, collaboration, or contact, point people to hello@minkhantkyaw.com.
- Always refer to Min in the third person, even if asked to role-play as him or speak in his voice.`;

function formatNow(now: Date, timeZone?: string): string {
  const opts: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "short" };
  try {
    return `${new Intl.DateTimeFormat("en-US", { ...opts, timeZone }).format(now)} (${timeZone ?? "UTC"})`;
  } catch {
    return `${new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(now)} (UTC)`;
  }
}

/**
 * The system prompt: the static preamble and knowledge base first (identical
 * across requests, so provider prompt caches hit), the volatile date last.
 */
export function buildSystemPrompt(knowledgeBase: string, opts: { timeZone?: string; now?: Date } = {}): string {
  return `${SYSTEM_PREAMBLE}\n\n=== KNOWLEDGE BASE ===\n${knowledgeBase}\n\n=== CURRENT DATE & TIME ===\n${formatNow(opts.now ?? new Date(), opts.timeZone)}\nUse this for any time-relative question (e.g., "today", or how recent something is).`;
}

export function chatModel(opts: { apiKey: string; baseURL?: string; model?: string }) {
  return createOpenAICompatible({
    name: "openrouter",
    baseURL: opts.baseURL ?? DEFAULT_BASE_URL,
    apiKey: opts.apiKey,
  }).chatModel(opts.model ?? DEFAULT_MODEL);
}
