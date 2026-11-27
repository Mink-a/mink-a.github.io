/**
 * The Ask sheet as a modal dialog: open/close (animated for pointer, instant
 * for keyboard), the page behind made inert and scroll-locked, drag-to-dismiss
 * on the bottom sheet, the on-screen keyboard kept clear, and the open state
 * carried across ClientRouter navigations (the sheet persists, the page swaps).
 */
export type Via = "pointer" | "key";

export interface Sheet {
  isOpen(): boolean;
  open(via: Via, opener?: HTMLElement | null): void;
  close(via: Via): void;
}

interface Els {
  root: HTMLElement;
  panel: HTMLElement;
  scrim: HTMLElement;
  input: HTMLTextAreaElement;
}

const SNAP = "cubic-bezier(.32,.72,0,1)";
const DRAG_START = 8;
const DISMISS_FRACTION = 0.3;
const DISMISS_VELOCITY = 0.11; // px/ms
const CLOSE_FALLBACK_MS = 700;

const bottomLayout = window.matchMedia("(max-width: 639.98px)");

export function initSheet({ root, panel, scrim, input }: Els): Sheet {
  let open = false;
  let opener: HTMLElement | null = null;
  let inerted: Element[] = [];
  let hideTimer = 0;
  panel.tabIndex = -1;

  // ── Page behind: inert + scroll lock ───────────────────────────────────────
  const lockPage = () => {
    const html = document.documentElement;
    const scrollbar = window.innerWidth - html.clientWidth;
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;
    html.classList.add("ask-locked");
    // Scripts and styles aren't interactive; the router also re-clones scripts on
    // a swap, which would copy the attribute onto elements we no longer track.
    inerted = [...document.body.children].filter(
      (el) => el !== root && !el.hasAttribute("inert") && !(el instanceof HTMLScriptElement) && !(el instanceof HTMLStyleElement),
    );
    for (const el of inerted) el.setAttribute("inert", "");
  };
  const unlockPage = () => {
    const html = document.documentElement;
    html.classList.remove("ask-locked");
    html.style.paddingRight = "";
    for (const el of inerted) el.removeAttribute("inert");
    inerted = [];
  };
  const syncOpeners = () => {
    for (const el of document.querySelectorAll("[data-ask-open]")) el.setAttribute("aria-expanded", String(open));
  };

  // ── Keyboard inset (bottom sheet) ──────────────────────────────────────────
  const syncViewport = () => {
    const vv = window.visualViewport;
    if (!vv || !open || !bottomLayout.matches) {
      panel.style.bottom = "";
      panel.style.maxHeight = "";
      return;
    }
    const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    panel.style.bottom = inset ? `${inset}px` : "";
    panel.style.maxHeight = `${vv.height - 12}px`;
  };
  window.visualViewport?.addEventListener("resize", syncViewport);
  window.visualViewport?.addEventListener("scroll", syncViewport);
  bottomLayout.addEventListener("change", syncViewport);

  // ── Open / close ───────────────────────────────────────────────────────────
  const setInstant = (on: boolean) => {
    panel.toggleAttribute("data-instant", on);
    scrim.toggleAttribute("data-instant", on);
  };

  const doOpen = (via: Via, from?: HTMLElement | null) => {
    if (open) return;
    open = true;
    opener = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    window.clearTimeout(hideTimer);
    setInstant(via === "key");
    panel.hidden = false;
    scrim.hidden = false;
    panel.getBoundingClientRect(); // start the transition from the closed state
    panel.dataset.open = "true";
    scrim.dataset.open = "true";
    getComputedStyle(panel).transform; // flush with transitions off when instant
    setInstant(false);
    lockPage();
    syncOpeners();
    syncViewport();
    // The side sheet focuses the composer; the bottom sheet focuses itself so the
    // phone keyboard doesn't jump up the moment it opens.
    if (bottomLayout.matches) panel.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  };

  const finishClose = () => {
    if (open) return;
    panel.hidden = true;
    scrim.hidden = true;
    panel.style.transform = "";
    panel.style.transition = "";
    scrim.style.opacity = "";
    scrim.style.transition = "";
  };

  const doClose = (via: Via) => {
    if (!open) return;
    open = false;
    const instant = via === "key";
    setInstant(instant);
    panel.dataset.open = "false";
    scrim.dataset.open = "false";
    unlockPage();
    syncOpeners();
    syncViewport();
    const back = opener?.isConnected ? opener : document.querySelector<HTMLElement>("[data-ask-open]");
    opener = null;
    back?.focus({ preventScroll: true });
    if (instant) {
      getComputedStyle(panel).transform;
      setInstant(false);
      finishClose();
      return;
    }
    hideTimer = window.setTimeout(finishClose, CLOSE_FALLBACK_MS);
  };
  panel.addEventListener("transitionend", (e) => {
    if (e.target === panel && !open) {
      window.clearTimeout(hideTimer);
      finishClose();
    }
  });

  scrim.addEventListener("click", () => doClose("pointer"));
  root.querySelector("[data-ask-close]")?.addEventListener("click", () => doClose("pointer"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      doClose("key");
      return;
    }
    // ⌘K / Ctrl+K toggles instantly (a shortcut never animates).
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (open) doClose("key");
      else doOpen("key");
    }
  });

  // A source pill on the bottom sheet: close first, so the page you asked about shows.
  panel.addEventListener("click", (e) => {
    const src = (e.target as Element | null)?.closest("[data-ask-source]");
    if (src && bottomLayout.matches) doClose("pointer");
  });

  // ── Navigations while open: the new page needs the same treatment ──────────
  document.addEventListener("astro:after-swap", () => {
    // Some body children survive a swap (persisted islands, the dev toolbar):
    // release everything we marked, then mark the new page afresh.
    for (const el of inerted) el.removeAttribute("inert");
    inerted = [];
    opener = null;
    const html = document.documentElement;
    if (open) lockPage();
    else {
      html.classList.remove("ask-locked");
      html.style.paddingRight = "";
    }
    syncOpeners();
  });
  document.addEventListener("astro:page-load", syncOpeners);

  // ── Drag to dismiss (bottom sheet, from the handle or header) ──────────────
  let pointerId: number | null = null;
  let dragging = false;
  let startY = 0;
  let base = 0;
  let dy = 0;
  let samples: { t: number; y: number }[] = [];

  const dragZone = (t: EventTarget | null) => {
    const el = t as Element | null;
    return !!el?.closest(".ask__grab, .ask__head") && !el.closest("button");
  };

  panel.addEventListener("pointerdown", (e) => {
    if (!open || !bottomLayout.matches || pointerId !== null || !dragZone(e.target)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerId = e.pointerId;
    dragging = false;
    startY = e.clientY;
    dy = 0;
    samples = [{ t: e.timeStamp, y: 0 }];
  });

  panel.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId) return;
    const raw = e.clientY - startY;
    if (!dragging) {
      if (Math.abs(raw) < DRAG_START) return;
      dragging = true;
      panel.setPointerCapture(e.pointerId);
      // Grabbed mid-flight: carry on from where it is on screen.
      base = new DOMMatrix(getComputedStyle(panel).transform).m42;
      panel.style.transition = "none";
      scrim.style.transition = "none";
    }
    const offset = base + raw;
    dy = offset < 0 ? offset * 0.2 : offset; // resist dragging up past the top
    panel.style.transform = `translateY(${dy}px)`;
    scrim.style.opacity = String(Math.max(0, 1 - dy / panel.offsetHeight));
    samples.push({ t: e.timeStamp, y: dy });
    while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
  });

  const release = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (!dragging) return;
    dragging = false;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const velocity = last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
    if (dy > panel.offsetHeight * DISMISS_FRACTION || velocity > DISMISS_VELOCITY) {
      // Hand the current position to the closing transition.
      panel.style.transition = "";
      scrim.style.transition = "";
      panel.style.transform = "";
      scrim.style.opacity = "";
      doClose("pointer");
      return;
    }
    panel.style.transition = `transform .3s ${SNAP}`;
    scrim.style.transition = `opacity .3s ${SNAP}`;
    panel.style.transform = "";
    scrim.style.opacity = "";
    window.setTimeout(() => {
      if (pointerId === null && open) {
        panel.style.transition = "";
        scrim.style.transition = "";
      }
    }, 320);
  };
  panel.addEventListener("pointerup", release);
  panel.addEventListener("pointercancel", release);

  return {
    isOpen: () => open,
    open: doOpen,
    close: doClose,
  };
}
