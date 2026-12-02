import type { APIRoute } from "astro";
import type { ModelMessage } from "ai";
import { streamText } from "ai";
import { z } from "zod";
import { buildKnowledgeBase } from "../../lib/portfolio-context";
import { DEFAULT_MODEL, MAX_OUTPUT_TOKENS, buildSystemPrompt, chatModel } from "../../lib/chatPrompt";

export const prerender = false;

const MAX_MESSAGES = 16;
// Must comfortably exceed a full assistant reply (MAX_OUTPUT_TOKENS ≈ ~3k chars),
// since prior replies are echoed back as history on the next turn.
const MAX_CONTENT_CHARS = 8000;

// Fixed-window per-IP guard. KV is eventually consistent across edge regions,
// so treat this as abuse mitigation, not a precise quota.
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_S = 60 * 60;

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(MAX_CONTENT_CHARS),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES),
  client: z
    .object({
      timezone: z.string().max(100).optional(),
    })
    .optional(),
});

async function checkRateLimit(
  kv: KVNamespace,
  ip: string,
): Promise<{ ok: boolean; retryAfter?: number }> {
  const key = `chat-rl:${ip}`;
  const now = Date.now();
  const raw = await kv.get(key);

  let count = 0;
  let resetAt = now + RATE_LIMIT_WINDOW_S * 1000;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { count: number; resetAt: number };
      if (parsed.resetAt > now) {
        count = parsed.count;
        resetAt = parsed.resetAt;
      }
    } catch {
      // Corrupt entry — start a fresh window.
    }
  }

  if (count >= RATE_LIMIT_MAX) {
    return { ok: false, retryAfter: Math.ceil((resetAt - now) / 1000) };
  }

  await kv.put(key, JSON.stringify({ count: count + 1, resetAt }), {
    expirationTtl: Math.max(60, Math.ceil((resetAt - now) / 1000)),
  });
  return { ok: true };
}

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime.env;

  if (!env.LLM_API_KEY) {
    return new Response("Chat is not configured.", { status: 503 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return new Response("Invalid request.", { status: 400 });
  }
  const { messages, client } = parsed.data;

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const rate = await checkRateLimit(env.RATE_LIMIT, ip);
  if (!rate.ok) {
    return new Response("Too many requests. Please slow down.", {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfter ?? RATE_LIMIT_WINDOW_S) },
    });
  }

  const origin = new URL(request.url).origin;
  const system = buildSystemPrompt(await buildKnowledgeBase(origin), { timeZone: client?.timezone });

  const modelId = env.LLM_MODEL ?? DEFAULT_MODEL;
  const model = chatModel({ apiKey: env.LLM_API_KEY, baseURL: env.LLM_BASE_URL, model: modelId });

  const result = streamText({
    model,
    system,
    messages: messages as ModelMessage[],
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    abortSignal: request.signal,
  });

  // Wait for the first words before answering 200: a model or gateway failure
  // (e.g. an empty balance) used to stream an empty 200, a blank bubble.
  // Failures arrive as `error` parts; a rejected read (e.g. an abort) counts the same.
  const parts = result.fullStream[Symbol.asyncIterator]();
  const nextText = async (): Promise<string | null> => {
    for (;;) {
      try {
        const { done, value } = await parts.next();
        if (done) return null;
        if (value.type === "error") throw value.error;
        if (value.type === "text-delta" && value.text) return value.text;
      } catch (err) {
        console.error("chat model failed:", err);
        return null;
      }
    }
  };

  const first = await nextText();
  if (first === null) return new Response("Ask Min is unavailable right now.", { status: 503 });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      const text = await nextText();
      if (text === null) controller.close();
      else controller.enqueue(encoder.encode(text));
    },
    async cancel() {
      await parts.return?.();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
