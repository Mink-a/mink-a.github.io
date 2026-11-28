/**
 * Slider (components/Slider.astro). The track is a native scroll container and
 * its scroll position, in slides, is the only state: the worm, the current dot,
 * the counter and the prev/next buttons are all drawn from it on every scroll.
 *
 * Worm dots, https://microinteractions.dev/worm-dots/ : the timings, slops and
 * the catch-up constant below come from the study and were tuned together.
 * Touch swipes scroll natively; a mouse can't drag a scroll container, so a
 * mouse drag on the slides writes scrollLeft 1:1 and settles by distance or
 * flick velocity (the site's own rule, kept from the previous slider).
 */
const TRAIL_START = 0.5;
const MOUSE_SLOP = 4;
const TOUCH_SLOP = 10;
const SNAP = 180;
const TRAVEL = 280;
const PER_DOT = 20;
const CATCH_UP = 60;
const PRESS_DELAY = 100;
const TOUCH_GHOST = 50;
const ANNOUNCE_AFTER = 250;

const INTERACTIVE = 'button, a, input, textarea, select, [role="button"], [data-no-drag]';
const DRAG_START = 6; // px of horizontal travel before a mouse drag takes the pointer
const DISTANCE = 50; // px that advances a slide
const VELOCITY = 0.11; // px/ms over the last 100ms that advances a slide
const SWALLOW_MS = 80;

const controllers: AbortController[] = [];

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
/** cubic-bezier(0.23, 1, 0.32, 1), solved for x by bisection. */
const easeOut = (t: number) => {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let lo = 0;
  let hi = 1;
  let s = t;
  for (let i = 0; i < 20; i++) {
    const x = at(0.23, 0.32, s);
    if (Math.abs(x - t) < 1e-5) break;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return at(1, 1, s);
};

function bind(car: HTMLElement, signal: AbortSignal): void {
  const track = car.querySelector<HTMLElement>("[data-track]");
  const strip = car.querySelector<HTMLElement>("[data-strip]");
  const worm = car.querySelector<HTMLElement>("[data-worm]");
  const halo = car.querySelector<HTMLElement>("[data-ring]");
  const counter = car.querySelector<HTMLElement>("[data-car-count]");
  const status = car.querySelector<HTMLElement>("[data-status]");
  const prevBtn = car.querySelector<HTMLButtonElement>("[data-prev]");
  const nextBtn = car.querySelector<HTMLButtonElement>("[data-next]");
  const dots = Array.from(car.querySelectorAll<HTMLButtonElement>("[data-dot]"));
  if (!track || !strip || !worm || !halo || !prevBtn || !nextBtn) return;
  const slides = Array.from(track.children) as HTMLElement[];
  const count = slides.length;
  let last = count - 1; // the last scroll position; fewer than the slides when several show at once
  const item = car.dataset.item ?? "slide";
  const Item = item[0].toUpperCase() + item.slice(1);

  car.setAttribute("role", "region");
  car.setAttribute("aria-roledescription", "carousel");
  car.setAttribute("aria-label", car.dataset.label ?? "Carousel");
  slides.forEach((slide, n) => {
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${n + 1} of ${count}`);
  });
  if (count < 2 || dots.length !== count) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

  let size = { dot: 0, pill: 0, gap: 0, ring: 0, step: 0 };
  let shown = 1; // slides fully in view at once
  const label = (n: number) =>
    shown > 1 ? `${Item}s ${n + 1}–${n + shown} of ${count}` : `${Item} ${n + 1} of ${count}`;
  const measure = () => {
    const style = getComputedStyle(car);
    const read = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    size = { dot: read("--car-dot"), pill: read("--car-pill"), gap: read("--car-gap"), ring: read("--car-ring"), step };
    // One dot per scroll position: with two cards in view, four slides make three stops.
    const slideGap = step - slides[0].offsetWidth;
    shown = step > 0 ? Math.max(1, Math.floor((track.clientWidth + slideGap + 1) / step)) : 1;
    last = Math.max(0, count - shown);
    // Pad the end so the last stop sits exactly on a slide edge: position = scrollLeft / step.
    const end = slides[count - 1].offsetLeft + slides[count - 1].offsetWidth - slides[0].offsetLeft;
    track.style.paddingInlineEnd = `${Math.max(0, last * step - (end - track.clientWidth))}px`;
    dots.forEach((dot, n) => {
      dot.hidden = n > last;
      dot.setAttribute("aria-label", label(n));
    });
    const ctl = strip.closest<HTMLElement>(".car__ctl");
    if (ctl) ctl.hidden = last === 0;
    current = -1; // redraw the dots, counter and buttons for the new stops
  };
  const position = () => (size.step > 0 ? clamp(track.scrollLeft / size.step, 0, last) : 0);

  let current = -1;
  let drawn = 0;
  let frame = 0;
  let driving = false;
  let target = 0; // where the running travel is headed, so repeated prev/next presses chain
  let pointer: number | undefined;
  let hovered = -1;

  const placeRing = (index: number, instant: boolean) => {
    hovered = index;
    const ringPad = size.ring - size.dot;
    const width = index === current ? Math.max(size.ring, size.pill + ringPad) : size.ring;
    if (instant) halo.style.transition = "none";
    halo.style.transform = `translateX(${index * size.gap + size.gap / 2 - width / 2}px)`;
    halo.style.width = `${width}px`;
    if (instant) {
      void halo.offsetWidth;
      halo.style.transition = "";
    }
  };
  const hideRing = () => {
    hovered = -1;
    halo.removeAttribute("data-visible");
  };

  // A button that disables under focus would drop focus to <body>.
  const setDisabled = (btn: HTMLButtonElement, other: HTMLButtonElement, off: boolean) => {
    if (off && document.activeElement === btn) other.focus({ preventScroll: true });
    btn.disabled = off;
  };

  let spoken = 0;
  let quiet = 0;
  const announceLater = () => {
    clearTimeout(quiet);
    quiet = window.setTimeout(() => {
      if (pointer !== undefined || current === spoken) return;
      spoken = current;
      if (strip.contains(document.activeElement)) dots[current].focus({ preventScroll: true });
      else if (status) status.textContent = label(current);
    }, ANNOUNCE_AFTER);
  };

  const render = () => {
    const p = position();
    drawn = p;
    const i = Math.min(Math.floor(p), last);
    const f = p - i;
    const span = 1 - TRAIL_START;
    const lead = smoothstep(clamp(f / span));
    const trail = smoothstep(clamp((f - TRAIL_START) / span));
    const left = i * size.gap + size.gap / 2 - size.pill / 2 + size.gap * trail;
    const right = i * size.gap + size.gap / 2 + size.pill / 2 + size.gap * lead;
    worm.style.transform = `translateX(${left}px)`;
    worm.style.width = `${right - left}px`;
    const nearest = Math.round(p);
    if (nearest === current) return;
    current = nearest;
    dots.forEach((dot, index) => {
      dot.tabIndex = index === nearest ? 0 : -1;
      if (index === nearest) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (counter) counter.textContent = `${pad(nearest + 1)} / ${pad(last + 1)}`;
    setDisabled(prevBtn, nextBtn, nearest === 0);
    setDisabled(nextBtn, prevBtn, nearest === last);
    if (hovered >= 0) placeRing(hovered, false);
  };

  track.addEventListener(
    "scroll",
    () => {
      render();
      announceLater();
    },
    { passive: true, signal },
  );

  const takeOver = () => {
    cancelAnimationFrame(frame);
    driving = true;
    track.style.scrollSnapType = "none";
  };
  const release = () => {
    cancelAnimationFrame(frame);
    driving = false;
    track.style.scrollSnapType = "";
  };
  const jump = (index: number) => {
    takeOver();
    target = index;
    track.scrollLeft = index * size.step;
    render();
    release();
  };
  const travel = (index: number, duration: number) => {
    const from = position();
    target = index;
    if (reduceMotion.matches || Math.abs(index - from) < 1e-3) return jump(index);
    takeOver();
    const start = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - start) / duration);
      track.scrollLeft = (from + (index - from) * easeOut(t)) * size.step;
      render();
      if (t < 1) frame = requestAnimationFrame(tick);
      else release();
    };
    frame = requestAnimationFrame(tick);
  };
  const settle = (index: number, duration: number) => {
    if (strip.contains(document.activeElement)) {
      spoken = index;
      dots[index].focus({ preventScroll: true });
    }
    travel(index, duration);
  };
  const tapTime = (index: number) => TRAVEL + PER_DOT * Math.max(Math.abs(index - position()) - 1, 0);

  // Prev / next travel like a tap on the neighbouring dot.
  const step = (dir: -1 | 1) => {
    const index = clamp((driving ? target : current) + dir, 0, last);
    travel(index, tapTime(index));
  };
  prevBtn.addEventListener("click", () => step(-1), { signal });
  nextBtn.addEventListener("click", () => step(1), { signal });

  const yieldToTrack = () => driving && pointer === undefined && !mouse && release();
  track.addEventListener("pointerdown", (e) => e.pointerType !== "mouse" && yieldToTrack(), { signal });
  track.addEventListener("wheel", (e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && yieldToTrack(), {
    passive: true,
    signal,
  });

  // ---- Mouse drag on the slides -------------------------------------------
  type MouseDrag = { id: number; ox: number; oy: number; base: number; from: number; active: boolean; samples: { t: number; x: number }[] };
  let mouse: MouseDrag | null = null;
  let swallow = false;

  track.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !e.isPrimary) return;
      if ((e.target as Element).closest(INTERACTIVE)) return;
      mouse = { id: e.pointerId, ox: e.clientX, oy: e.clientY, base: track.scrollLeft, from: Math.round(position()), active: false, samples: [] };
    },
    { signal },
  );
  track.addEventListener(
    "pointermove",
    (e) => {
      if (!mouse || e.pointerId !== mouse.id) return;
      if (!mouse.active) {
        const dx = e.clientX - mouse.ox;
        const dy = e.clientY - mouse.oy;
        if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(dy)) return;
        // Take the pointer only now, so clicks inside the demos stay clicks.
        mouse.active = true;
        mouse.ox = e.clientX;
        mouse.base = track.scrollLeft;
        track.setPointerCapture(e.pointerId);
        takeOver();
        car.classList.add("is-drag");
        window.getSelection()?.removeAllRanges();
      }
      mouse.samples.push({ t: e.timeStamp, x: e.clientX });
      while (mouse.samples.length && e.timeStamp - mouse.samples[0].t > 100) mouse.samples.shift();
      track.scrollLeft = clamp(mouse.base - (e.clientX - mouse.ox), 0, last * size.step);
      render();
    },
    { signal },
  );
  const endMouse = (e: PointerEvent) => {
    if (!mouse || e.pointerId !== mouse.id) return;
    const d = mouse;
    mouse = null;
    if (!d.active) return;
    car.classList.remove("is-drag");
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
    if (e.type !== "pointerup") {
      travel(d.from, SNAP);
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
    travel(clamp(d.from - dir, 0, last), SNAP);
  };
  track.addEventListener("pointerup", endMouse, { signal });
  track.addEventListener("pointercancel", endMouse, { signal });
  track.addEventListener(
    "click",
    (e) => {
      if (!swallow) return;
      e.preventDefault();
      e.stopPropagation();
      swallow = false;
    },
    { capture: true, signal },
  );

  // ---- The dot strip -------------------------------------------------------
  const toPosition = (clientX: number) =>
    clamp((clientX - dots[0].getBoundingClientRect().left - size.gap / 2) / size.gap, 0, last);
  let downX = 0;
  let slop = MOUSE_SLOP;
  let goal = 0;
  let from = 0;
  let caught = false;
  let scrubbing = false;
  let pressed: HTMLButtonElement | undefined;
  let pressTimer = 0;
  let lastTouch = -Infinity;

  const unpress = () => {
    clearTimeout(pressTimer);
    pressed?.removeAttribute("data-pressed");
    pressed = undefined;
  };
  const follow = () => {
    caught = false;
    let then = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.max(now - then, 0);
      then = now;
      const p = position();
      if (!caught && Math.abs(goal - p) < 0.05) caught = true;
      const blend = reduceMotion.matches || caught ? 1 : 1 - Math.exp(-elapsed / CATCH_UP);
      track.scrollLeft = (p + (goal - p) * blend) * size.step;
      render();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  strip.addEventListener(
    "pointerdown",
    (e) => {
      if (pointer !== undefined || e.button !== 0) return;
      pointer = e.pointerId;
      downX = e.clientX;
      const fine = e.pointerType === "mouse";
      slop = fine ? MOUSE_SLOP : TOUCH_SLOP;
      const dot = dots[Math.round(toPosition(downX))];
      pressed = dot;
      if (fine) dot.setAttribute("data-pressed", "");
      else pressTimer = window.setTimeout(() => dot.setAttribute("data-pressed", ""), PRESS_DELAY);
      strip.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  strip.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== pointer) return;
      if (!scrubbing) {
        if (Math.abs(e.clientX - downX) < slop) return;
        scrubbing = true;
        from = Math.round(position());
        unpress();
        takeOver();
        car.toggleAttribute("data-scrubbing", true);
        follow();
      }
      goal = toPosition(e.clientX);
    },
    { signal },
  );
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    const committed = e.type === "pointerup";
    pointer = undefined;
    unpress();
    car.removeAttribute("data-scrubbing");
    if (hovered >= 0 && !strip.matches(":hover")) hideRing();
    const wasScrubbing = scrubbing;
    scrubbing = false;
    if (wasScrubbing) cancelAnimationFrame(frame);
    if (!committed) {
      if (wasScrubbing) travel(Math.round(position()), SNAP);
      return;
    }
    if (!wasScrubbing) {
      const index = Math.round(toPosition(downX));
      settle(index, tapTime(index));
      return;
    }
    settle(Math.round(goal), SNAP);
  };
  strip.addEventListener("pointerup", end, { signal });
  strip.addEventListener("pointercancel", end, { signal });
  strip.addEventListener("lostpointercapture", end, { signal });

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || pointer === undefined) return;
      e.preventDefault();
      const id = pointer;
      pointer = undefined;
      unpress();
      car.removeAttribute("data-scrubbing");
      if (strip.hasPointerCapture(id)) strip.releasePointerCapture(id);
      if (scrubbing) travel(from, SNAP);
      scrubbing = false;
    },
    { signal },
  );

  strip.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType !== "mouse") lastTouch = performance.now();
    },
    { signal },
  );
  const afterTouch = () => performance.now() - lastTouch < TOUCH_GHOST;

  // A click with no press behind it (assistive tech, Enter/Space on a dot) jumps.
  strip.addEventListener(
    "click",
    (e) => {
      const dot = (e.target as Element).closest<HTMLButtonElement>("[data-dot]");
      if (!dot || e.detail !== 0) return;
      spoken = dots.indexOf(dot);
      jump(spoken);
    },
    { signal },
  );
  strip.addEventListener(
    "keydown",
    (e) => {
      let next: number | undefined;
      if (e.key === "ArrowRight") next = Math.min(current + 1, last);
      else if (e.key === "ArrowLeft") next = Math.max(current - 1, 0);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = last;
      if (next === undefined) return;
      e.preventDefault();
      spoken = next;
      jump(next);
      dots[next].focus({ preventScroll: true });
    },
    { signal },
  );

  strip.addEventListener(
    "pointerenter",
    (e) => {
      if (e.pointerType !== "mouse" || !finePointer.matches || afterTouch()) return;
      placeRing(Math.round(toPosition(e.clientX)), true);
      halo.setAttribute("data-visible", "");
    },
    { signal },
  );
  strip.addEventListener(
    "pointermove",
    (e) => {
      if (hovered < 0 || e.pointerType !== "mouse" || afterTouch()) return;
      const index = Math.round(toPosition(e.clientX));
      if (index !== hovered) placeRing(index, false);
    },
    { signal },
  );
  strip.addEventListener("pointerleave", () => pointer === undefined && hideRing(), { signal });

  const observer = new ResizeObserver(() => {
    measure();
    if (!driving) track.scrollLeft = drawn * size.step;
    render();
  });
  observer.observe(track);

  signal.addEventListener("abort", () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(quiet);
    unpress();
    hideRing();
    track.style.scrollSnapType = "";
    car.removeAttribute("data-scrubbing");
    car.classList.remove("is-drag");
  });

  measure();
  render();
}

function init() {
  for (const car of document.querySelectorAll<HTMLElement>("[data-car]")) {
    if (car.dataset.bound) continue;
    car.dataset.bound = "1";
    const controller = new AbortController();
    controllers.push(controller);
    bind(car, controller.signal);
  }
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", () => {
  for (const c of controllers.splice(0)) c.abort();
});

export {};
