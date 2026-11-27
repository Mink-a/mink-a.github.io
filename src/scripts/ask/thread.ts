/**
 * Thread rendering for the Ask sheet. Text only ever goes in via text nodes
 * (visitor bubbles as-is, assistant bubbles through ./rich.ts), so model output
 * can't inject markup. Styles (`.bub*`) live in components/AskSheet.astro.
 *
 * DOM inserts use appendChild/insertBefore: the Workers types merged into this
 * project redeclare Element.append/after with HTMLRewriter signatures.
 */
import { renderRich } from "./rich";
import type { Source } from "./sources";

export type From = "assistant" | "visitor";

export function appendNodes(parent: Node, nodes: Node[]): void {
  for (const n of nodes) parent.appendChild(n);
}

export function insertAfter(ref: Node, nodes: Node[]): void {
  const parent = ref.parentNode;
  if (!parent) return;
  const next = ref.nextSibling;
  for (const n of nodes) parent.insertBefore(n, next);
}

export function renderBubble(from: From, text: string): HTMLElement {
  const bubble = document.createElement("div");
  bubble.className = "bub";
  bubble.dataset.from = from;
  bubble.dataset.state = "done";
  // Assistant text can hold paragraphs and lists, so its body is a <div>.
  const body = document.createElement(from === "assistant" ? "div" : "p");
  body.className = "bub__t";
  bubble.appendChild(body);
  setBubbleText(bubble, text);
  return bubble;
}

export function setBubbleText(bubble: HTMLElement, text: string): void {
  const body = bubble.querySelector<HTMLElement>(".bub__t");
  if (!body) return;
  if (bubble.dataset.from === "assistant") body.replaceChildren(...renderRich(text));
  else body.textContent = text;
}

export function setStreaming(bubble: HTMLElement, on: boolean): void {
  bubble.dataset.state = on ? "streaming" : "done";
}

/** "Thinking" dots shown until the first streamed text arrives. */
export function renderTyping(): HTMLElement {
  const typing = document.createElement("div");
  typing.className = "typing";
  for (let i = 0; i < 3; i++) typing.appendChild(document.createElement("i"));
  const label = document.createElement("span");
  label.className = "sr-only";
  label.textContent = "Thinking…";
  typing.appendChild(label);
  return typing;
}

const ARROW =
  '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

export function renderSources(sources: Source[]): HTMLElement[] {
  return sources.map((s) => {
    const a = document.createElement("a");
    a.className = "src";
    a.href = s.href;
    if (s.external) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    } else {
      a.dataset.askSource = "";
    }
    a.innerHTML = ARROW; // static icon; the label below is text
    const label = document.createElement("span");
    label.textContent = s.label;
    a.appendChild(label);
    return a;
  });
}
