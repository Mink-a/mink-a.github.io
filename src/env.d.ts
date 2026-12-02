/// <reference types="astro/client" />
/// <reference types="@cloudflare/workers-types" />

import type { Runtime } from "@astrojs/cloudflare";

interface Env {
  /** LLM API key (OpenRouter, sk-or-…) — Cloudflare secret. */
  LLM_API_KEY: string;
  /** Model slug; defaults to google/gemini-3.1-flash-lite-preview. */
  LLM_MODEL?: string;
  /** OpenAI-compatible base URL; defaults to OpenRouter (lib/chatPrompt.ts). */
  LLM_BASE_URL?: string;
  /** KV namespace backing the chat rate limiter. */
  RATE_LIMIT: KVNamespace;
}

declare global {
  namespace App {
    interface Locals extends Runtime<Env> {}
  }
}

export {};
