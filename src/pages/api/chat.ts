import type { APIRoute } from "astro";
import type { ModelMessage } from "ai";
import { streamText } from "ai";
import { init as initAdmin, id } from "@instantdb/admin";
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
  visitorId: z.uuid(),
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
      locale: z.string().max(40).optional(),
      screen: z.string().max(40).optional(),
      referrer: z.string().max(500).optional(),
    })
    .optional(),
});

function parseUserAgent(ua: string): { browser?: string; os?: string; device?: string } {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : undefined;
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /(iPhone|iPad|iPod)/.test(ua)
        ? "iOS"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : undefined;
  const device = /Mobi|Android|iPhone|iPad|iPod/.test(ua) ? "Mobile" : "Desktop";
  return { browser, os, device };
}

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

interface LogTurnInput {
  appId: string;
  adminToken: string;
  visitorId: string;
  userText: string;
  userAt: number;
  assistantText: string;
  assistantAt: number;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  context: {
    userAgent: string;
    timezone?: string;
    locale?: string;
    screen?: string;
    referrer?: string;
    country?: string;
    city?: string;
  };
}

async function logTurn(input: LogTurnInput): Promise<void> {
  // No schema passed on purpose: that keeps the Admin SDK in attribute
  // auto-create mode, so logging works without a prior `instant-cli push`.
  const db = initAdmin({ appId: input.appId, adminToken: input.adminToken });

  // The session entity id IS the visitor's UUID, so we look it up by primary
  // key (always indexed) — no dependency on a pushed/typed schema or a link.
  const sessionId = input.visitorId;
  const { sessions } = await db.query({
    sessions: { $: { where: { id: sessionId } } },
  });
  const exists = sessions.length > 0;

  const sessionTx = exists
    ? db.tx.sessions[sessionId].update({ lastSeenAt: input.assistantAt })
    : db.tx.sessions[sessionId].update({
        visitorId: input.visitorId,
        timezone: input.context.timezone ?? "unknown",
        locale: input.context.locale ?? "unknown",
        userAgent: input.context.userAgent,
        ...parseUserAgent(input.context.userAgent),
        screen: input.context.screen,
        referrer: input.context.referrer,
        country: input.context.country,
        city: input.context.city,
        startedAt: input.userAt,
        lastSeenAt: input.assistantAt,
      });

  await db.transact([
    sessionTx,
    db.tx.messages[id()].update({
      sessionId,
      role: "user",
      content: input.userText,
      createdAt: input.userAt,
    }),
    db.tx.messages[id()].update({
      sessionId,
      role: "assistant",
      content: input.assistantText,
      model: input.model,
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      createdAt: input.assistantAt,
    }),
  ]);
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
  const { visitorId, messages, client } = parsed.data;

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

  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  const modelId = env.LLM_MODEL ?? DEFAULT_MODEL;
  const model = chatModel({ apiKey: env.LLM_API_KEY, baseURL: env.LLM_BASE_URL, model: modelId });
  const userAt = Date.now();
  const appId = import.meta.env.PUBLIC_INSTANT_APP_ID;
  const canLog = Boolean(appId && env.INSTANT_APP_ADMIN_TOKEN && lastUser);

  const result = streamText({
    model,
    system,
    messages: messages as ModelMessage[],
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    abortSignal: request.signal,
    onFinish: ({ text, usage }) => {
      if (!canLog || !lastUser) return;
      locals.runtime.ctx.waitUntil(
        logTurn({
          appId,
          adminToken: env.INSTANT_APP_ADMIN_TOKEN,
          visitorId,
          userText: lastUser.content,
          userAt,
          assistantText: text,
          assistantAt: Date.now(),
          model: modelId,
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          context: {
            userAgent: request.headers.get("user-agent") ?? "unknown",
            timezone: client?.timezone,
            locale: client?.locale,
            screen: client?.screen,
            referrer: client?.referrer,
            country: locals.runtime.cf?.country,
            city: locals.runtime.cf?.city,
          },
        }).catch((err) => console.error("chat log failed:", err)),
      );
    },
  });

  // Wait for the first words before answering 200: a model or gateway failure
  // (e.g. an empty balance) used to stream an empty 200, a blank bubble.
  const parts = result.fullStream[Symbol.asyncIterator]();
  let first: string | null = null;
  while (first === null) {
    const { done, value } = await parts.next();
    if (done) break;
    if (value.type === "error") {
      console.error("chat model failed:", value.error);
      break;
    }
    if (value.type === "text-delta" && value.text) first = value.text;
  }
  if (first === null) return new Response("Ask Min is unavailable right now.", { status: 503 });
  const firstText = first;

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(firstText));
    },
    async pull(controller) {
      for (;;) {
        const { done, value } = await parts.next();
        if (done) return controller.close();
        if (value.type === "error") {
          console.error("chat model failed mid-answer:", value.error);
          return controller.close();
        }
        if (value.type === "text-delta" && value.text) return controller.enqueue(encoder.encode(value.text));
      }
    },
    async cancel() {
      await parts.return?.();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
