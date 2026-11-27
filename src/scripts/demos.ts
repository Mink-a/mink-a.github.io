/**
 * Behaviour for the Home "Selected work" cards: Product / How it's built flip,
 * architecture captions, and the Meeeetup, Coworking and CoBudget demos.
 */

const cleanups: Array<() => void> = [];

function bindAll(selector: string, bind: (el: HTMLElement) => void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    if (el.dataset.bound) continue;
    el.dataset.bound = "1";
    bind(el);
  }
}

/** Flip a card between its demo and its diagram, keeping the segment and the ⓘ button in step. */
function setView(flip: HTMLElement, view: "ui" | "arch") {
  flip.dataset.view = view;
  for (const b of flip.querySelectorAll<HTMLElement>(".flip__seg button")) b.setAttribute("aria-pressed", String(b.dataset.v === view));
  const info = flip.closest(".work")?.querySelector<HTMLElement>("[data-info]");
  if (!info) return;
  info.setAttribute("aria-pressed", String(view === "arch"));
  info.setAttribute("aria-label", view === "arch" ? "Show the product" : "How it's built");
}

function bindFlip(flip: HTMLElement) {
  for (const b of flip.querySelectorAll<HTMLElement>(".flip__seg button")) {
    b.addEventListener("click", () => setView(flip, b.dataset.v === "arch" ? "arch" : "ui"));
  }
}

function bindInfo(btn: HTMLElement) {
  btn.addEventListener("click", () => {
    const flip = btn.closest(".work")?.querySelector<HTMLElement>("[data-flip]");
    if (flip) setView(flip, flip.dataset.view === "arch" ? "ui" : "arch");
  });
}

/** Hover, focus or tap a node: light its edges and show its caption. */
function bindArch(arch: HTMLElement) {
  const cap = arch.querySelector<HTMLElement>(".arch__cap");
  if (!cap) return;
  const idle = cap.textContent ?? "";
  const on = (node: HTMLElement | null) => {
    for (const el of arch.querySelectorAll(".is-on")) el.classList.remove("is-on");
    if (!node) {
      cap.textContent = idle;
      return;
    }
    node.classList.add("is-on");
    for (const edge of (node.dataset.edges ?? "").split(" ")) if (edge) arch.querySelector(`.${edge}`)?.classList.add("is-on");
    cap.textContent = node.dataset.cap ?? idle;
  };
  for (const node of arch.querySelectorAll<HTMLElement>(".an")) {
    node.addEventListener("pointerenter", () => on(node));
    node.addEventListener("focus", () => on(node));
    node.addEventListener("click", () => on(node));
    node.addEventListener("blur", () => on(null));
    // A finger lifting fires pointerleave right away; the tap keeps its caption.
    node.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && on(null));
  }
  arch.addEventListener("pointerdown", (e) => {
    if (!(e.target as Element).closest(".an")) on(null);
  });
}

const GUESTS: [name: string, face: boolean][] = [
  ["Kenji", true],
  ["Aye Chan", false],
  ["Yuki", true],
  ["Zaw Min", true],
  ["Haruka", false],
  ["Thandar", true],
];

/** Meeeetup check-in. Auto-advances every 5.2s only while on screen, the tab is visible and motion is allowed. */
function bindCheckin(mu: HTMLElement) {
  const wel = mu.querySelector<HTMLElement>("[data-wel]");
  const cnt = mu.querySelector<HTMLElement>("[data-count]");
  const lab = mu.querySelector<HTMLElement>("[data-modelabel]");
  const nextBtn = mu.querySelector<HTMLElement>("[data-mu-next]");
  if (!wel || !cnt || !lab || !nextBtn) return;

  let guest = 0;
  let n = Number(cnt.textContent) || 129;
  let scanTimer = 0;
  let rollTimer = 0;
  let interval = 0;
  let inView = false;

  const run = () => {
    window.clearTimeout(scanTimer);
    const [name, face] = GUESTS[guest++ % GUESTS.length];
    mu.dataset.mode = face ? "face" : "qr";
    mu.dataset.state = "scan";
    lab.textContent = face ? "Face check-in" : "No face on file · QR";
    wel.textContent = face ? "Look at the camera…" : "Scan your ticket…";
    scanTimer = window.setTimeout(() => {
      mu.dataset.state = "done";
      n = n >= 140 ? 120 : n + 1;
      cnt.classList.add("roll");
      window.clearTimeout(rollTimer);
      rollTimer = window.setTimeout(() => {
        cnt.textContent = String(n);
        cnt.classList.remove("roll");
      }, 160);
      const who = document.createElement("b");
      who.textContent = name;
      wel.replaceChildren("Welcome in, ", who);
    }, 1500);
  };

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync = () => {
    const want = inView && !document.hidden && !motion.matches;
    window.clearInterval(interval);
    interval = want ? window.setInterval(run, 5200) : 0;
  };

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  observer.observe(mu.closest(".work__stage") ?? mu);

  nextBtn.addEventListener("click", () => {
    run();
    if (interval) sync(); // restart the clock so the auto-advance doesn't land right after a press
  });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);

  cleanups.push(() => {
    observer.disconnect();
    window.clearInterval(interval);
    window.clearTimeout(scanTimer);
    window.clearTimeout(rollTimer);
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
  });
}

/** Coworking: toggle slots; the gate opens at the first one picked. */
function bindSlots(grid: HTMLElement) {
  const gate = grid.parentElement?.querySelector<HTMLElement>("[data-gate]");
  if (!gate) return;
  grid.addEventListener("click", (e) => {
    const slot = (e.target as Element).closest<HTMLButtonElement>(".slot");
    if (!slot || slot.disabled) return;
    const on = slot.dataset.state !== "on";
    slot.dataset.state = on ? "on" : "";
    slot.setAttribute("aria-pressed", String(on));
    const first = grid.querySelector(".slot[data-state='on']");
    gate.textContent = first?.textContent ?? "—";
  });
}

const PEOPLE = ["var(--color-accent)", "var(--color-enamel)", "var(--color-thermos)", "var(--color-milktea)", "var(--color-ink-faint)", "var(--color-ink)"];
const TOTAL = 48000;

/** CoBudget: the bill splits between 1–6 people. */
function bindSplit(card: HTMLElement) {
  const nEl = card.querySelector<HTMLElement>("[data-n]");
  const each = card.querySelector<HTMLElement>("[data-each]");
  const av = card.querySelector<HTMLElement>("[data-av]");
  const [minus, plus] = Array.from(card.querySelectorAll<HTMLButtonElement>("[data-d]"));
  if (!nEl || !each || !av || !minus || !plus) return;

  let n = Number(nEl.textContent) || 4;
  let timer = 0;
  cleanups.push(() => window.clearTimeout(timer));

  card.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>("[data-d]");
    if (!btn || btn.disabled) return;
    n = Math.min(6, Math.max(1, n + Number(btn.dataset.d)));
    nEl.textContent = String(n);
    minus.disabled = n === 1;
    plus.disabled = n === 6;
    each.classList.add("bump");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      each.textContent = Math.round(TOTAL / n).toLocaleString("en-US");
      each.classList.remove("bump");
    }, 140);
    av.replaceChildren(
      ...PEOPLE.slice(0, n).map((color) => {
        const dot = document.createElement("i");
        dot.style.background = color;
        return dot;
      }),
    );
  });
}

function init() {
  bindAll("[data-flip]", bindFlip);
  bindAll("[data-info]", bindInfo);
  bindAll("[data-arch]", bindArch);
  bindAll("[data-mu]", bindCheckin);
  bindAll("[data-slots]", bindSlots);
  bindAll("[data-split]", bindSplit);
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", () => {
  for (const fn of cleanups.splice(0)) fn();
});

export {};
