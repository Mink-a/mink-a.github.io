/**
 * The small slice of Markdown the assistant actually writes (paragraphs, bullet
 * and numbered lists, **bold**, *italic*, `code`, the odd "# heading"), turned
 * into DOM nodes. Every piece of text goes in through text nodes, never HTML,
 * so model output still can't inject markup. Anything else stays literal.
 */
const LIST_ITEM = /^\s*(?:([*\-•+])|(\d+)[.)])\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
const INLINE = /\*\*(.+?)\*\*|__(.+?)__|`([^`\n]+)`|(?<![\w*])\*(?!\s)([^*\n]+?)\*(?![\w*])/g;

function inline(text: string): Node[] {
  const out: Node[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(document.createTextNode(text.slice(last, at)));
    const [, bold, bold2, code, em] = m;
    const el = document.createElement(code !== undefined ? "code" : em !== undefined ? "em" : "strong");
    el.textContent = bold ?? bold2 ?? code ?? em ?? "";
    out.push(el);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(document.createTextNode(text.slice(last)));
  return out;
}

function append(parent: Node, nodes: Node[]): void {
  for (const n of nodes) parent.appendChild(n);
}

/** Block nodes for one assistant message. */
export function renderRich(text: string): Node[] {
  const blocks: Node[] = [];
  let para: string[] = [];
  let list: HTMLOListElement | HTMLUListElement | null = null;

  const flushPara = () => {
    if (!para.length) return;
    const p = document.createElement("p");
    para.forEach((line, i) => {
      if (i) p.appendChild(document.createElement("br"));
      append(p, inline(line));
    });
    blocks.push(p);
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    const item = line.match(LIST_ITEM);
    if (item) {
      flushPara();
      const tag = item[2] ? "ol" : "ul";
      if (!list || list.tagName.toLowerCase() !== tag) {
        flushList();
        list = document.createElement(tag);
      }
      const li = document.createElement("li");
      append(li, inline(item[3]));
      list.appendChild(li);
      continue;
    }
    flushList();
    const heading = line.match(HEADING);
    if (heading) {
      flushPara();
      const p = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = heading[1];
      p.appendChild(strong);
      blocks.push(p);
      continue;
    }
    para.push(line.trim());
  }
  flushPara();
  flushList();
  return blocks;
}

