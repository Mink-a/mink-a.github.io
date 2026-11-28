/**
 * <tick-rail> (components/TickRail.astro): ticks that grow around the pointer
 * on a cosine falloff, one preview card that travels between them, and the
 * current section's tick following the page scroll.
 *
 * Tick rail, https://microinteractions.dev/tick-rail/ : every timing, delay and
 * the falloff radius below come from the study and were tuned together. The
 * sections scroll with the page here, so a tick is a plain anchor (the
 * ClientRouter scrolls to it; scroll-padding-top clears the nav).
 */
const RADIUS = 3;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const TEXT_OUT = 120;
const TEXT_IN = 180;
const SHIFT = 4;
const BLUR = 3;
const OPEN_DELAY = 80;
const SIDEWAYS = 2;
const CLOSE_DELAY = 120;
const WARM = 400;
const FADE_OUT = 120;
const TOUCH_ECHO = 50;
const READ_LINE = 0.3;
const SCROLL_SETTLE = 150;

const MYANMAR = /[\u1000-\u109F\uA9E0-\uA9FF\uAA60-\uAA7F]/;

class TickRail extends HTMLElement {
  #controller?: AbortController;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const rail = this.querySelector<HTMLElement>("[data-rail]");
    const card = this.querySelector<HTMLElement>("[data-card]");
    const box = this.querySelector<HTMLElement>("[data-card-box]");
    const ticks = Array.from(this.querySelectorAll<HTMLAnchorElement>("[data-tick]"));
    const template = this.querySelector<HTMLTemplateElement>("template[data-card-template]");
    const faceTemplate = template?.content.firstElementChild;
    const bars = ticks.map((tick) => tick.querySelector<HTMLElement>("[data-line]"));
    const targets = ticks.map((tick) => document.getElementById(decodeURIComponent(tick.hash.slice(1))));
    if (
      !rail || !card || !box || !faceTemplate?.querySelector("[data-face-title]") || !faceTemplate.querySelector("[data-face-text]") ||
      !ticks.length || bars.includes(null) || targets.includes(null)
    ) return;
    const lines = bars as HTMLElement[];
    const sections = targets as HTMLElement[];
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const previews = ticks.map((tick) => ({
      title: tick.textContent?.trim() ?? "",
      text: (tick.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" "),
    }));

    let hovered: number | null = null;
    let pointer: number | null = null;
    let overCard = false;
    let pinned: number | null = null;
    let focused: number | null = null;
    let pressedWith: string | null = null;
    let dismissed = false;
    let shown: number | null = null;
    let lastShown: number | null = null;
    let closedInstantly = false;
    let current = Math.max(0, ticks.findIndex((tick) => tick.hasAttribute("aria-current")));
    let closedAt = -Infinity;
    let openTimer = 0;
    let closeTimer = 0;
    let lastX: number | null = null;
    let touchEndedAt = -Infinity;

    const tabindexAdded = sections.filter((section) => !section.hasAttribute("tabindex"));
    for (const section of tabindexAdded) section.setAttribute("tabindex", "-1");

    const anchor = () => hovered ?? (overCard ? shown : null) ?? pinned ?? focused;
    const lit = () => (dismissed ? null : anchor());
    const scaleY = () => this.getBoundingClientRect().height / this.offsetHeight || 1;
    const top = (el: Element) => (el.getBoundingClientRect().top - this.getBoundingClientRect().top) / scaleY() - this.clientTop;
    const style = getComputedStyle(this);
    const read = (name: string, fallback: number) => {
      const value = parseFloat(style.getPropertyValue(name));
      return Number.isNaN(value) ? fallback : value;
    };
    const restScale = read("--tkr-rest", 1 / 3);
    const currentScale = read("--tkr-current", 2 / 3);
    const weight = (distance: number) => (1 + Math.cos(Math.PI * Math.min(distance / RADIUS, 1))) / 2;

    const render = (instant: boolean) => {
      this.toggleAttribute("data-instant", instant || reduceMotion.matches);
      const size = ticks[0].offsetHeight;
      const center = hovered !== null && pointer !== null ? pointer / size - 0.5 : anchor();
      ticks.forEach((tick, i) => {
        const falloff = center === null ? restScale : restScale + (1 - restScale) * weight(Math.abs(i - center));
        const scale = i === current ? Math.max(falloff, currentScale) : falloff;
        lines[i].style.transform = `scaleX(${scale})`;
        tick.toggleAttribute("data-lit", i === lit());
      });
    };
    const reveal = (tick: HTMLElement) => {
      if (rail.scrollHeight <= rail.clientHeight) return;
      const offset = top(tick) - top(rail) - rail.clientTop;
      if (offset < 8) rail.scrollTop += offset - 8;
      else if (offset + tick.offsetHeight > rail.clientHeight - 8) rail.scrollTop += offset + tick.offsetHeight - rail.clientHeight + 8;
    };
    const setCurrent = (index: number) => {
      current = index;
      ticks.forEach((tick, i) => {
        if (i === index) tick.setAttribute("aria-current", "location");
        else tick.removeAttribute("aria-current");
      });
      reveal(ticks[index]);
    };
    const boxInsets = () => {
      const { paddingTop, paddingBottom, borderTopWidth, borderBottomWidth } = getComputedStyle(box);
      return [paddingTop, paddingBottom, borderTopWidth, borderBottomWidth].reduce((sum, v) => sum + parseFloat(v), 0);
    };
    const face = (index: number) => {
      const el = faceTemplate.cloneNode(true) as HTMLElement;
      const title = el.querySelector<HTMLElement>("[data-face-title]")!;
      const text = el.querySelector<HTMLElement>("[data-face-text]")!;
      title.textContent = previews[index].title;
      text.textContent = previews[index].text;
      if (MYANMAR.test(previews[index].title)) title.lang = "my";
      if (MYANMAR.test(previews[index].text)) text.lang = "my";
      return el;
    };
    const swap = (index: number, direction: number, animate: boolean) => {
      const leaving = Array.from(box.querySelectorAll<HTMLElement>("[data-face]:not([data-leaving])"));
      const next = face(index);
      box.appendChild(next);
      const height = next.offsetHeight + boxInsets();
      if (!animate) {
        for (const old of box.querySelectorAll("[data-face]")) if (old !== next) old.remove();
        return height;
      }
      const away = (sign: number) => ({ opacity: 0, transform: `translateY(${sign * SHIFT}px)`, filter: `blur(${BLUR}px)` });
      for (const old of leaving) {
        old.setAttribute("data-leaving", "");
        for (const a of old.getAnimations()) {
          a.commitStyles();
          a.cancel();
        }
        old.animate([away(direction)], { duration: TEXT_OUT, easing: EASE, fill: "forwards" }).finished.then(
          () => old.remove(),
          () => {},
        );
      }
      next.animate([away(-direction), { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration: TEXT_IN, easing: EASE });
      return height;
    };
    const without = (attribute: string | null, change: () => void) => {
      if (attribute) card.setAttribute(attribute, "");
      change();
      if (!attribute) return;
      void card.offsetWidth;
      card.removeAttribute(attribute);
    };
    const place = (index: number, needed: number) => {
      const tick = ticks[index];
      const height = Math.min(needed, this.clientHeight - 16);
      const middle = top(tick) + tick.offsetHeight / 2;
      const y = Math.max(Math.min(middle - height / 2, this.clientHeight - height - 8), 8);
      card.style.transform = `translateY(${Math.round(y)}px)`;
      box.style.height = `${height}px`;
    };
    const show = (index: number, instant: boolean) => {
      if (index === shown) return;
      const since = performance.now() - closedAt;
      const from = shown ?? (since < FADE_OUT && !closedInstantly ? lastShown : null);
      const still = instant || reduceMotion.matches || (from === null && since < WARM);
      const direction = from === null || index > from ? 1 : -1;
      const height = swap(index, direction, from !== null && from !== index && !still);
      without(still ? "data-instant" : from === null ? "data-jump" : null, () => {
        place(index, height);
        card.setAttribute("data-showing", "");
      });
      shown = index;
    };
    const hide = (instant: boolean) => {
      if (shown === null) return;
      lastShown = shown;
      shown = null;
      overCard = false;
      closedAt = performance.now();
      closedInstantly = instant || reduceMotion.matches;
      without(closedInstantly ? "data-instant" : null, () => card.removeAttribute("data-showing"));
    };
    const arm = () => {
      clearTimeout(openTimer);
      openTimer = window.setTimeout(() => {
        openTimer = 0;
        const latest = lit();
        if (latest !== null) show(latest, false);
      }, OPEN_DELAY);
    };
    const update = (instant: boolean): void => {
      render(instant);
      const next = lit();
      clearTimeout(closeTimer);
      if (next === null) {
        clearTimeout(openTimer);
        openTimer = 0;
        if (shown !== null) {
          if (instant) hide(true);
          else closeTimer = window.setTimeout(() => hide(false), CLOSE_DELAY);
        }
        return;
      }
      if (shown !== null) return show(next, instant);
      if (openTimer) return;
      const warm = performance.now() - closedAt < WARM;
      if (instant || warm || pinned !== null) return show(next, instant);
      arm();
    };
    const dismiss = () => {
      dismissed = true;
      pinned = null;
      update(true);
    };

    rail.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || performance.now() - touchEndedAt < TOUCH_ECHO) return;
        const sideways = lastX !== null && Math.abs(e.clientX - lastX) >= SIDEWAYS;
        lastX = e.clientX;
        if (sideways && openTimer) arm();
        const y = (e.clientY - ticks[0].getBoundingClientRect().top) / scaleY();
        const row = Math.floor(y / ticks[0].offsetHeight);
        const next = row >= 0 && row < ticks.length ? row : null;
        pointer = next === null ? null : y;
        if (next === hovered) return render(false);
        hovered = next;
        dismissed = false;
        update(false);
      },
      { signal },
    );
    rail.addEventListener(
      "pointerleave",
      (e) => {
        if (e.pointerType !== "mouse") return;
        hovered = null;
        pointer = null;
        lastX = null;
        update(false);
      },
      { signal },
    );
    card.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType !== "mouse" || shown === null || performance.now() - touchEndedAt < TOUCH_ECHO) return;
        overCard = true;
        update(false);
      },
      { signal },
    );
    card.addEventListener(
      "pointerleave",
      (e) => {
        if (e.pointerType !== "mouse" || !overCard) return;
        overCard = false;
        update(false);
      },
      { signal },
    );
    card.addEventListener("click", () => shown !== null && ticks[shown].click(), { signal });

    rail.addEventListener(
      "focusin",
      (e) => {
        const index = ticks.indexOf(e.target as HTMLAnchorElement);
        if (index < 0 || !(e.target as Element).matches(":focus-visible")) return;
        focused = index;
        dismissed = false;
        update(true);
      },
      { signal },
    );
    rail.addEventListener(
      "focusout",
      (e) => {
        if (rail.contains(e.relatedTarget as Node | null)) return;
        focused = null;
        pinned = null;
        update(true);
      },
      { signal },
    );
    rail.addEventListener(
      "keydown",
      (e) => {
        const index = ticks.indexOf(e.target as HTMLAnchorElement);
        if (index < 0) return;
        pressedWith = "";
        let next: number | undefined;
        if (e.key === "ArrowDown") next = Math.min(index + 1, ticks.length - 1);
        else if (e.key === "ArrowUp") next = Math.max(index - 1, 0);
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = ticks.length - 1;
        if (next === undefined) return;
        e.preventDefault();
        ticks[next].focus();
      },
      { signal },
    );
    // Escape hides the card from anywhere on the page (WCAG 1.4.13), until another tick is lit.
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Escape" || e.defaultPrevented || shown === null) return;
        if (rail.contains(e.target as Node)) e.preventDefault();
        dismiss();
      },
      { signal },
    );

    let locked = false;
    let settling = false;
    let settleTimer = 0;
    const settle = () => {
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => (settling = false), SCROLL_SETTLE);
    };
    ticks.forEach((tick, i) => {
      tick.addEventListener("pointerdown", (e) => (pressedWith = e.pointerType), { signal });
      tick.addEventListener("pointercancel", () => (pressedWith = null), { signal });
      tick.addEventListener(
        "click",
        (e) => {
          const pressed = pressedWith;
          pressedWith = null;
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const clickType = "pointerType" in e ? (e as PointerEvent).pointerType : undefined;
          const type = clickType === "" ? "" : (pressed ?? clickType);
          // Touch: the first tap previews, a second tap on the same tick goes there.
          if (type && type !== "mouse" && pinned !== i) {
            e.preventDefault();
            pinned = i;
            dismissed = false;
            update(false);
            return;
          }
          pinned = null;
          dismissed = true;
          setCurrent(i);
          update(true);
          // Keep the chosen section current until the reader scrolls on their own.
          locked = true;
          settling = true;
          settle();
        },
        { signal },
      );
    });

    const outside = (target: EventTarget | null) => !rail.contains(target as Node) && !card.contains(target as Node);
    let tapOutside = false;
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType !== "mouse") {
          tapOutside = outside(e.target);
          return;
        }
        if (pinned === null || !outside(e.target)) return;
        pinned = null;
        update(false);
      },
      { capture: true, signal },
    );
    document.addEventListener("pointercancel", () => (tapOutside = false), { capture: true, signal });
    document.addEventListener(
      "pointerup",
      (e) => {
        if (e.pointerType === "mouse") return;
        touchEndedAt = performance.now();
        if (!tapOutside || !outside(e.target)) return;
        tapOutside = false;
        pinned = hovered = pointer = lastX = null;
        overCard = false;
        update(false);
      },
      { capture: true, signal },
    );

    let frame = 0;
    const track = () => {
      frame = 0;
      if (locked) return;
      const line = innerHeight * READ_LINE;
      let next = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= line) next = i;
      });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) next = sections.length - 1;
      if (next === current) return;
      setCurrent(next);
      render(false);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(track);
    };
    const onScroll = () => {
      if (settling) return settle();
      locked = false;
      schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true, signal });
    window.addEventListener("resize", schedule, { signal });
    reduceMotion.addEventListener(
      "change",
      () => {
        if (reduceMotion.matches) for (const a of this.getAnimations({ subtree: true })) a.finish();
      },
      { signal },
    );

    signal.addEventListener("abort", () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
      clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      hovered = pointer = focused = pinned = shown = lastShown = lastX = null;
      overCard = false;
      card.removeAttribute("data-showing");
      for (const old of box.querySelectorAll("[data-face]")) old.remove();
      for (const section of tabindexAdded) section.removeAttribute("tabindex");
    });

    setCurrent(current);
    track();
    render(true);
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

if (!customElements.get("tick-rail")) customElements.define("tick-rail", TickRail);

export {};
