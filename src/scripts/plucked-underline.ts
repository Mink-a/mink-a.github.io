/**
 * <plucked-underline> wraps one link ([data-pluck]) whose underline is a string:
 * it bends where the pointer enters and rings out to flat, slower the longer
 * the link. Styles live with the links (components/Footer.astro).
 *
 * Plucked underline, https://microinteractions.dev/plucked-underline/ : the
 * 13ms/px ring, its 400–1200ms clamp and the event order below come from the
 * study and were tuned together.
 */
const MS_PER_PX = 13;
const MIN_MS = 400;
const MAX_MS = 1200;
const TOUCH_GRACE_MS = 50;
let touchedAt = -Infinity;

class PluckedUnderline extends HTMLElement {
  #controller?: AbortController;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const link = this.querySelector<HTMLElement>("[data-pluck]");
    const string = link?.querySelector<SVGSVGElement>("svg");
    const path = string?.querySelector<SVGPathElement>("path");
    if (!link || !string || !path) return;
    let quiet = 0;
    let armed = false;
    let keyboardFocus = false;
    let last: { x: number; y: number } | undefined;

    const resize = new ResizeObserver(() => {
      const width = string.getBoundingClientRect().width;
      const ms = Math.min(Math.max(width * MS_PER_PX, MIN_MS), MAX_MS);
      link.style.setProperty("--pluck-duration", `${Math.round(ms)}ms`);
    });
    resize.observe(link);

    const noTransitions = (off: boolean) => {
      string.style.transition = path.style.transition = off ? "none" : "";
    };
    // Commit the new start (closed at the pluck point, fully bent) with transitions
    // off, then open: every pluck starts clean, even while the last one rings.
    const pluck = (clientX: number) => {
      const box = string.getBoundingClientRect();
      const x = Math.min(Math.max(((clientX - box.left) / box.width) * 100, 15), 85);
      const bend = Math.min(Math.max(box.width / 18, 2), 5);
      link.removeAttribute("data-plucked");
      link.removeAttribute("data-ringing");
      noTransitions(true);
      link.style.setProperty("--pluck-x", `${x}%`);
      path.setAttribute("d", `M0 6 Q${x.toFixed(1)} ${(6 + bend * 2).toFixed(1)} 100 6`);
      void getComputedStyle(string).clipPath;
      void getComputedStyle(path).transform;
      noTransitions(false);
      link.setAttribute("data-plucked", "");
      link.setAttribute("data-ringing", "");
    };
    const settle = () => {
      if (!link.hasAttribute("data-plucked") && !string.getAnimations().length) link.removeAttribute("data-ringing");
    };
    const release = () => {
      link.removeAttribute("data-plucked");
      settle();
    };
    for (const type of ["transitionend", "transitioncancel"] as const) {
      string.addEventListener(type, (e) => e.target === string && settle(), { signal });
    }

    const touchedRecently = () => performance.now() - touchedAt < TOUCH_GRACE_MS;
    // Content scrolled under a still cursor fires pointerenter/move at the same spot.
    const moved = (e: PointerEvent) =>
      e.movementX !== 0 || e.movementY !== 0 || !last || last.x !== e.clientX || last.y !== e.clientY;
    const remember = (e: PointerEvent) => (last = { x: e.clientX, y: e.clientY });
    document.addEventListener("pointermove", remember, { signal, passive: true });
    document.addEventListener("pointerdown", remember, { signal, passive: true });

    link.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType === "mouse" && !touchedRecently()) armed = true;
      },
      { signal },
    );
    link.addEventListener(
      "pointermove",
      (e) => {
        if (!armed || e.pointerType !== "mouse" || touchedRecently() || !moved(e)) return;
        armed = false;
        pluck(e.clientX);
      },
      { signal },
    );
    link.addEventListener(
      "pointerleave",
      (e) => {
        if (e.pointerType !== "mouse") return;
        armed = false;
        release();
      },
      { signal },
    );
    // Touch and pen pluck on press; the settled line shows for 400ms before it closes.
    link.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "mouse") return;
        pluck(e.clientX);
        clearTimeout(quiet);
        const ms = parseFloat(link.style.getPropertyValue("--pluck-duration")) || MAX_MS;
        quiet = window.setTimeout(release, ms + 400);
      },
      { signal },
    );
    link.addEventListener(
      "pointerup",
      (e) => {
        if (e.pointerType !== "mouse") touchedAt = performance.now();
      },
      { signal },
    );
    link.addEventListener(
      "pointercancel",
      (e) => {
        if (e.pointerType === "mouse") return;
        touchedAt = performance.now();
        clearTimeout(quiet);
        release();
      },
      { signal },
    );
    link.addEventListener("focus", () => (keyboardFocus = link.matches(":focus-visible")), { signal });
    // After keyboard focus the flat line goes at once, not retracting toward the last pluck point.
    link.addEventListener(
      "blur",
      () => {
        const fromKeyboard = keyboardFocus;
        keyboardFocus = false;
        if (!fromKeyboard || link.hasAttribute("data-plucked")) return;
        noTransitions(true);
        settle();
        void getComputedStyle(string).clipPath;
        void getComputedStyle(path).transform;
        noTransitions(false);
      },
      { signal },
    );
    signal.addEventListener("abort", () => {
      resize.disconnect();
      clearTimeout(quiet);
    });
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

if (!customElements.get("plucked-underline")) customElements.define("plucked-underline", PluckedUnderline);

export {};
