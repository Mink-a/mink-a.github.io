/**
 * Ask Min wiring (components/AskSheet.astro): history, sending and streaming
 * into the thread, source pills, and the triggers that open the sheet.
 * Runs once; the sheet persists across ClientRouter navigations.
 */
import { GREETING, MAX_CONTENT, cannedReply, loadHistory, saveHistory, streamReply, type ChatMessage } from "./chat";
import { initSheet } from "./sheet";
import { extractSources, type Routes } from "./sources";
import { appendNodes, insertAfter, renderBubble, renderSources, renderTyping, setBubbleText, setStreaming } from "./thread";

function init() {
  const root = document.getElementById("chat-assistant");
  const panel = document.getElementById("chat-panel");
  const scrim = root?.querySelector<HTMLElement>("[data-ask-scrim]");
  const thread = root?.querySelector<HTMLElement>("[data-ask-thread]");
  const input = document.getElementById("chat-input") as HTMLTextAreaElement | null;
  const sendBtn = document.getElementById("chat-send") as HTMLButtonElement | null;
  const clearBtn = root?.querySelector<HTMLButtonElement>("[data-ask-clear]");
  const status = root?.querySelector<HTMLElement>("[data-ask-status]");
  const owl = panel?.querySelector<HTMLElement>(".owlm");
  if (!root || !panel || !scrim || !thread || !input || !sendBtn || !status) return;
  if (root.dataset.ready === "1") return;
  root.dataset.ready = "1";

  let routes: Routes = {};
  try {
    routes = JSON.parse(document.getElementById("ask-routes")?.textContent ?? "{}") as Routes;
  } catch {}

  const sheet = initSheet({ root, panel, scrim, input });
  const messages: ChatMessage[] = loadHistory();
  const idleStatus = status.textContent ?? "";
  let streaming = false;

  const scrollToEnd = () => {
    thread.scrollTop = thread.scrollHeight;
  };

  const appendAssistant = (text: string) => {
    const { text: body, sources } = extractSources(text, routes);
    appendNodes(thread, [renderBubble("assistant", body), ...renderSources(sources)]);
  };

  const renderAll = () => {
    const day = thread.querySelector(".ask__day");
    thread.replaceChildren(...(day ? [day] : []));
    thread.appendChild(renderBubble("assistant", GREETING));
    for (const m of messages) {
      if (m.role === "user") thread.appendChild(renderBubble("visitor", m.content));
      else appendAssistant(m.content);
    }
    scrollToEnd();
  };

  const autoResize = () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  };

  const setThinking = (on: boolean) => {
    streaming = on;
    input.disabled = on;
    sendBtn.disabled = on;
    if (clearBtn) clearBtn.disabled = on;
    panel.toggleAttribute("data-thinking", on);
    thread.setAttribute("aria-busy", String(on));
    status.textContent = on ? "Thinking…" : idleStatus;
    if (owl) owl.dataset.mode = on ? "night" : "auto";
  };

  const send = async (raw: string, fromComposer: boolean) => {
    if (streaming) return;
    const text = raw.slice(0, MAX_CONTENT);
    input.value = "";
    autoResize();
    messages.push({ role: "user", content: text });
    thread.appendChild(renderBubble("visitor", text));
    scrollToEnd();

    // Greetings and pleasantries: answered here, no request.
    const canned = cannedReply(text);
    if (canned) {
      messages.push({ role: "assistant", content: canned });
      saveHistory(messages);
      thread.appendChild(renderBubble("assistant", canned));
      scrollToEnd();
      return;
    }
    saveHistory(messages);

    setThinking(true);
    const typing = renderTyping();
    thread.appendChild(typing);
    scrollToEnd();
    let bubble: HTMLElement | null = null;

    const result = await streamReply(messages, (soFar) => {
      if (!bubble) {
        bubble = renderBubble("assistant", "");
        setStreaming(bubble, true);
        typing.replaceWith(bubble);
      }
      setBubbleText(bubble, soFar);
      scrollToEnd();
    });

    const final: HTMLElement = bubble ?? renderBubble("assistant", "");
    if (!bubble) typing.replaceWith(final);
    setStreaming(final, false);
    if (result.ok) {
      messages.push({ role: "assistant", content: result.text });
      saveHistory(messages);
      const { text: body, sources } = extractSources(result.text, routes);
      setBubbleText(final, body);
      insertAfter(final, renderSources(sources));
    } else {
      setBubbleText(final, result.message);
    }
    setThinking(false);
    scrollToEnd();
    if (fromComposer && sheet.isOpen()) input.focus({ preventScroll: true });
  };

  // Triggers: [data-ask] always opens (and sends a non-empty value);
  // [data-ask-open] is the nav's toggle.
  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    const ask = target?.closest<HTMLElement>("[data-ask]");
    if (ask) {
      // Opening focuses the composer on desktop and the panel on phones (no keyboard jump).
      if (!sheet.isOpen()) sheet.open("pointer", ask);
      const q = (ask.getAttribute("data-ask") ?? "").trim();
      if (q) void send(q, false);
      return;
    }
    const toggle = target?.closest<HTMLElement>("[data-ask-open]");
    if (!toggle) return;
    if (sheet.isOpen()) sheet.close("pointer");
    else sheet.open("pointer", toggle);
  });

  // A completed hold (scripts/hold-confirm.ts) wipes the thread; the button is disabled while streaming.
  clearBtn?.addEventListener("holdconfirm", () => {
    if (streaming) return;
    messages.length = 0;
    saveHistory(messages);
    renderAll();
  });

  const submit = () => {
    const text = input.value.trim();
    if (text) void send(text, true);
  };
  sendBtn.addEventListener("click", submit);
  input.addEventListener("input", autoResize);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  });

  renderAll();
}

document.addEventListener("astro:page-load", init);
