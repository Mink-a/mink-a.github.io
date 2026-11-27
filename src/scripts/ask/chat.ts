/**
 * Ask Min data and network, no DOM: visitor id, tab-scoped history, canned
 * replies for pleasantries, and the streaming call to /api/chat. Storage keys,
 * the request body and every user-facing message match the original widget.
 */
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const STORAGE_VISITOR = "mkk-chat-visitor";
const STORAGE_HISTORY = "mkk-chat-history";
const MAX_SEND = 8;
const MAX_CONTENT = 8000; // keep in sync with the server's per-message cap
const MAX_STORED = 30;

export const GREETING = "Hi! I'm Min's assistant. Ask me about his experience, projects, skills, or writing.";
const RATE_LIMITED = "You're sending messages too quickly. Please wait a moment and try again.";
const FAILED = "Sorry, something went wrong. Please try again later.";
const EMPTY = "(no response)";

// Trivial messages answered locally — no network call, no tokens. Matched
// against the WHOLE normalized message, so "hi, what projects?" still goes to
// the model.
const GREETINGS: Record<string, true> = {
  hi: true, hello: true, hey: true, heya: true, hiya: true, yo: true, sup: true,
  howdy: true, hola: true, gm: true, "good morning": true, "good afternoon": true,
  "good evening": true, "good day": true,
};
const THANKS: Record<string, true> = {
  thanks: true, "thank you": true, "thank u": true, ty: true, thx: true, cheers: true,
};
const FAREWELLS: Record<string, true> = {
  bye: true, goodbye: true, "good night": true, goodnight: true, "see you": true,
  "see ya": true, cya: true, "take care": true,
};

export function cannedReply(raw: string): string | null {
  const t = raw.trim().toLowerCase().replace(/[!.?,…\s]+$/u, "");
  if (GREETINGS[t]) return "Hi! I'm Min's assistant — ask me anything about his projects, experience, skills, or background.";
  if (THANKS[t]) return "You're welcome! Anything else you'd like to know about Min?";
  if (FAREWELLS[t]) return "Thanks for stopping by — come back anytime!";
  return null;
}

function getVisitorId(): string {
  let v = localStorage.getItem(STORAGE_VISITOR);
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem(STORAGE_VISITOR, v);
  }
  return v;
}

export function loadHistory(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_HISTORY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(messages: ChatMessage[]): void {
  try {
    sessionStorage.setItem(STORAGE_HISTORY, JSON.stringify(messages.slice(-MAX_STORED)));
  } catch {
    // sessionStorage unavailable (private mode, quota) — non-fatal.
  }
}

export type StreamResult = { ok: true; text: string } | { ok: false; message: string };

/** POSTs the conversation and streams the plain-text answer, calling `onText` with the text so far. */
export async function streamReply(messages: ChatMessage[], onText: (text: string) => void): Promise<StreamResult> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        visitorId: getVisitorId(),
        messages: messages.slice(-MAX_SEND).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CONTENT) })),
        client: {
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          locale: navigator.language,
          screen: `${window.screen.width}x${window.screen.height}`,
          referrer: document.referrer || undefined,
        },
      }),
    });
    if (!res.ok || !res.body) return { ok: false, message: res.status === 429 ? RATE_LIMITED : FAILED };

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      if (text) onText(text);
    }
    text += decoder.decode();
    return text ? { ok: true, text } : { ok: false, message: EMPTY };
  } catch {
    return { ok: false, message: FAILED };
  }
}
