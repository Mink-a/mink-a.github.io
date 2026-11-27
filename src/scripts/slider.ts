/**
 * Slider (components/Slider.astro): buttons, arrow keys and a finger- or
 * mouse-drag that tracks 1:1, rubber-bands past the ends, and settles by
 * distance or flick velocity. The track's CSS transition finishes every move,
 * so a drag can be caught mid-flight.
 */
const INTERACTIVE = 'button, a, input, textarea, select, [role="button"], [data-no-drag]';
const DRAG_START = 6; // px of horizontal travel before the drag takes the pointer
const DISTANCE = 50; // px that advances a card
const VELOCITY = 0.11; // px/ms over the last 100ms that advances a card
const BAND = 0.35; // rubber band past either end
const SWALLOW_MS = 80;

const cleanups: Array<() => void> = [];

type Drag = { id: number; ox: number; oy: number; base: number; active: boolean; samples: { t: number; x: number }[] };

const pad = (n: number) => String(n).padStart(2, "0");
const isTextField = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

function bind(car: HTMLElement): void {
  const view = car.querySelector<HTMLElement>(":scope > .car__view");
  const track = view?.querySelector<HTMLElement>(":scope > .car__track");
  const ctl = car.querySelector<HTMLElement>(":scope > .car__ctl");
  const prev = ctl?.querySelector<HTMLButtonElement>("[data-prev]");
  const next = ctl?.querySelector<HTMLButtonElement>("[data-next]");
  const count = ctl?.querySelector<HTMLElement>("[data-car-count]");
  if (!view || !track || !ctl || !prev || !next || !count) return;

  const cards = Array.from(track.children) as HTMLElement[];
  const total = cards.length;

  car.setAttribute("role", "region");
  car.setAttribute("aria-roledescription", "carousel");
  car.setAttribute("aria-label", car.dataset.label ?? "Carousel");
  cards.forEach((card, n) => {
    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", `${n + 1} of ${total}`);
  });

  ctl.hidden = total <= 1;
  if (total <= 1) return;
  car.tabIndex = 0;

  let i = 0;
  let x = 0;
  let drag: Drag | null = null;
  let swallow = false;

  const step = () => Math.max(1, cards[1].offsetLeft - cards[0].offsetLeft);
  const maxX = () => Math.max(0, track.scrollWidth - view.clientWidth);
  const last = () => Math.ceil(maxX() / step());
  const write = (pos: number) => {
    track.style.transform = `translateX(${-pos}px)`;
  };
  const currentX = () => -new DOMMatrix(getComputedStyle(track).transform).m41;
  const rubber = (raw: number) => {
    const m = maxX();
    if (raw < 0) return raw * BAND;
    if (raw > m) return m + (raw - m) * BAND;
    return raw;
  };

  const setDisabled = (btn: HTMLButtonElement, other: HTMLButtonElement, off: boolean) => {
    // A button that disables under focus would drop focus to <body>.
    if (off && document.activeElement === btn) other.focus({ preventScroll: true });
    btn.disabled = off;
  };

  const go = (n: number) => {
    i = Math.max(0, Math.min(last(), n));
    x = Math.min(i * step(), maxX());
    write(x);
    setDisabled(prev, next, i === 0);
    setDisabled(next, prev, i >= last());
    count.textContent = `${pad(i + 1)} / ${pad(total)}`;
  };

  prev.addEventListener("click", () => go(i - 1));
  next.addEventListener("click", () => go(i + 1));

  car.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTextField(e.target)) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(i + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(i - 1);
    }
  });

  // Tab into a card that is out of view: bring it in. The browser may also have
  // scrolled the clipped view to reveal the focus; undo that, the transform owns position.
  car.addEventListener("focusin", (e) => {
    view.scrollLeft = 0;
    const card = cards.find((c) => c.contains(e.target as Node));
    if (!card) return;
    const left = card.offsetLeft - x;
    if (left < -1 || left + card.offsetWidth > view.clientWidth + 1) go(cards.indexOf(card));
  });

  view.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    if ((e.target as Element).closest(INTERACTIVE)) return;
    drag = { id: e.pointerId, ox: e.clientX, oy: e.clientY, base: currentX(), active: false, samples: [] };
  });

  view.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      const dx = e.clientX - drag.ox;
      const dy = e.clientY - drag.oy;
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(dy)) return;
      // Take the pointer only now, so taps inside the demos stay taps. The drag
      // starts from here: no jump of DRAG_START px as it engages.
      drag.active = true;
      drag.ox = e.clientX;
      view.setPointerCapture(e.pointerId);
      car.classList.add("is-drag");
      window.getSelection()?.removeAllRanges();
    }
    drag.samples.push({ t: e.timeStamp, x: e.clientX });
    while (drag.samples.length && e.timeStamp - drag.samples[0].t > 100) drag.samples.shift();
    write(rubber(drag.base - (e.clientX - drag.ox)));
  });

  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.active) return;
    car.classList.remove("is-drag");
    if (view.hasPointerCapture(e.pointerId)) view.releasePointerCapture(e.pointerId);
    if (e.type === "pointercancel") {
      go(i);
      return;
    }
    // A drag that ends on a link must not follow it.
    swallow = true;
    window.setTimeout(() => (swallow = false), SWALLOW_MS);

    const dx = e.clientX - d.ox;
    const first = d.samples.find((s) => e.timeStamp - s.t <= 100);
    const dt = first ? e.timeStamp - first.t : 0;
    const v = first && dt > 0 ? (e.clientX - first.x) / dt : 0;
    const dir = Math.abs(v) > VELOCITY ? Math.sign(v) : Math.abs(dx) > DISTANCE ? Math.sign(dx) : 0;
    go(dir < 0 ? i + 1 : dir > 0 ? i - 1 : i);
  };
  view.addEventListener("pointerup", end);
  view.addEventListener("pointercancel", end);

  view.addEventListener(
    "click",
    (e) => {
      if (!swallow) return;
      e.preventDefault();
      e.stopPropagation();
      swallow = false;
    },
    true,
  );

  const onResize = () => go(i);
  window.addEventListener("resize", onResize);
  cleanups.push(() => window.removeEventListener("resize", onResize));

  go(0);
}

function init() {
  for (const car of document.querySelectorAll<HTMLElement>("[data-car]")) {
    if (car.dataset.bound) continue;
    car.dataset.bound = "1";
    bind(car);
  }
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", () => {
  for (const fn of cleanups.splice(0)) fn();
});

export {};
