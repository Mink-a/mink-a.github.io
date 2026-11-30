/**
 * Owl slingshot: pull the hero owl back and let go, and it arcs into the
 * "Open to work" sticker ([data-sling-target], components/home/Hero.astro).
 * Driven by scripts/owl.ts, which hands a drag over once it passes 6px.
 *
 * Angry Birds rules: launch speed is proportional to the pull (72px max, 56 on
 * touch) and does not depend on the angle; ten fading dots preview the first
 * 0.34s of the arc while aiming. The speed is fitted to the page so a 75% pull
 * at 40° lands on the sticker, desktop or phone.
 * Juice ("Juice it or lose it", Jonasson & Purho): a launch squash, a 70ms
 * hit-stop with a white flash, a punch and spin on the sticker, padauk petals.
 * Every third hit the sticker answers. A hit never follows the sticker's link.
 * Transform and opacity only; physics steps at a fixed 60 Hz like owl.ts.
 * Reduced motion keeps the aim (it follows the finger) and skips the flight.
 */
const G = 2000; // px/s², a little stronger than life so the arc reads fast
const AIM_RAD = (40 * Math.PI) / 180;
const AIM_FRACTION = 0.75;
const MIN_PULL = 12;
const PREVIEW_S = 0.34;
const DOTS = 10;
const MAX_FLIGHT_S = 1.6;
const HIT_STOP_MS = 70;
const BOUNCE_S = 0.45;
const STEP_S = 1 / 60;
const OWL_R = 20;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const SVG_NS = "http://www.w3.org/2000/svg";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const coarse = window.matchMedia("(pointer: coarse)");

let hits = 0;
let cleanupActive: (() => void) | null = null;

document.addEventListener("astro:before-swap", () => cleanupActive?.());

export interface Sling {
  readonly active: boolean;
  begin(): void;
  aim(dx: number, dy: number): void;
  release(): void;
  cancel(): void;
}

type Phase = "idle" | "aim" | "fly" | "stop" | "bounce";

export function createSling(press: HTMLElement): Sling | null {
  const owl = press.querySelector<HTMLElement>(".owlm");
  const target = document.querySelector<HTMLElement>("[data-sling-target]");
  const sticker = target?.querySelector<HTMLElement>(".stk");
  if (!owl || !target || !sticker) return null;
  const burst = sticker.querySelector<SVGElement>(".stk__burst");

  let phase: Phase = "idle";
  let layer: SVGSVGElement | null = null;
  let bands: SVGLineElement[] = [];
  let dots: SVGCircleElement[] = [];
  let clone: HTMLElement | null = null;
  let rest = { x: 0, y: 0, w: 0, h: 0 };
  let maxPull = 72;
  let vMax = 1400;
  let pull = { x: 0, y: 0 };
  let pos = { x: 0, y: 0 };
  let vel = { x: 0, y: 0 };
  let flightS = 0;
  let bounceS = 0;
  let spin = 0;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let stopTimer = 0;

  const centre = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  };

  // Launch speed that puts a 75% pull at 40° on the sticker: solve the arc for v.
  const fitSpeed = () => {
    const t = centre(sticker);
    const dx = Math.abs(t.x - (rest.x + rest.w / 2));
    const dy = t.y - (rest.y + rest.h / 2);
    const lift = dy + dx * Math.tan(AIM_RAD);
    if (dx < 1 || lift <= 0) return 1400;
    const v = Math.sqrt((G * dx * dx) / (2 * Math.cos(AIM_RAD) ** 2 * lift));
    return Math.min(2600, Math.max(600, v / AIM_FRACTION));
  };

  const launchVelocity = () => {
    const len = Math.hypot(pull.x, pull.y) || 1;
    const k = (len / maxPull) * vMax;
    return { x: (-pull.x / len) * k, y: (-pull.y / len) * k };
  };

  const placeClone = (x: number, y: number, rot: number, sx: number, sy: number) => {
    if (!clone) return;
    clone.style.transform = `translate(${x - rest.x - rest.w / 2}px, ${y - rest.y - rest.h / 2}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
  };

  const drawAim = () => {
    const cx = rest.x + rest.w / 2 + pull.x;
    const cy = rest.y + rest.h / 2 + pull.y;
    const len = Math.hypot(pull.x, pull.y);
    const p = len / maxPull;
    // The owl stretches toward the pull and leans with it, like the drag it replaces.
    placeClone(cx, cy, Math.max(-20, Math.min(20, pull.x * 0.3)), 1 - 0.06 * p, 1 + 0.12 * p);
    const fork = [
      { x: rest.x + rest.w * 0.18, y: rest.y + rest.h * 0.62 },
      { x: rest.x + rest.w * 0.82, y: rest.y + rest.h * 0.62 },
    ];
    bands.forEach((b, i) => {
      b.setAttribute("x1", String(fork[i].x));
      b.setAttribute("y1", String(fork[i].y));
      b.setAttribute("x2", String(cx + (i ? 9 : -9)));
      b.setAttribute("y2", String(cy + 10));
      b.setAttribute("stroke-width", String(3 - 1.2 * p));
    });
    const v = launchVelocity();
    dots.forEach((d, i) => {
      const t = (PREVIEW_S * (i + 1)) / DOTS;
      d.setAttribute("cx", String(cx + v.x * t));
      d.setAttribute("cy", String(cy + v.y * t + 0.5 * G * t * t));
      d.style.opacity = len < MIN_PULL ? "0" : String(0.9 - (0.7 * i) / (DOTS - 1));
    });
  };

  const teardown = () => {
    cancelAnimationFrame(raf);
    clearTimeout(stopTimer);
    raf = 0;
    layer?.remove();
    clone?.remove();
    layer = null;
    clone = null;
    bands = [];
    dots = [];
    owl.style.visibility = "";
    delete target.dataset.brace;
    phase = "idle";
    if (cleanupActive === teardown) cleanupActive = null;
  };

  const comeHome = () => {
    teardown();
    if (!reducedMotion.matches) {
      owl.animate(
        [
          { transform: "scale(.5)", opacity: 0 },
          { transform: "scale(1.12)", opacity: 1, offset: 0.6 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration: 320, easing: EASE_OUT },
      );
    }
  };

  const reward = () => {
    hits += 1;
    if (hits % 3 !== 0) return;
    let tip = target.querySelector<HTMLElement>(".stk-tip");
    if (!tip) {
      tip = document.createElement("span");
      tip.className = "stk-tip";
      tip.setAttribute("role", "status");
      tip.textContent = "Okay, okay — email me";
      target.appendChild(tip);
    }
    tip.dataset.show = "";
    window.setTimeout(() => tip && delete tip.dataset.show, 3000);
  };

  const petals = (at: { x: number; y: number }, away: { x: number; y: number }) => {
    const base = Math.atan2(away.y, away.x);
    for (let i = 0; i < 6; i++) {
      const petal = document.createElement("span");
      petal.className = "sling-petal";
      petal.style.left = `${at.x}px`;
      petal.style.top = `${at.y}px`;
      document.body.appendChild(petal);
      const a = base + (i - 2.5) * 0.42 + (Math.random() - 0.5) * 0.2;
      const d = 42 + Math.random() * 30;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d + 24;
      const r = (Math.random() - 0.5) * 300;
      petal
        .animate(
          [
            { transform: "translate(-50%, -50%) scale(.6)", opacity: 1 },
            { opacity: 1, offset: 0.55 },
            { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${r}deg) scale(1)`, opacity: 0 },
          ],
          { duration: 700 + i * 40, easing: "cubic-bezier(.2,.8,.2,1)" },
        )
        .finished.finally(() => petal.remove());
    }
  };

  const hit = (stk: { x: number; y: number; r: number }) => {
    phase = "stop";
    reward();
    const away = { x: pos.x - stk.x, y: pos.y - stk.y };
    const len = Math.hypot(away.x, away.y) || 1;
    const contact = { x: stk.x + (away.x / len) * stk.r, y: stk.y + (away.y / len) * stk.r };
    // Hit-stop: the owl flattens against the sticker and flashes white for 70ms.
    const tilt = (Math.atan2(away.y, away.x) * 180) / Math.PI + 180;
    placeClone(pos.x, pos.y, tilt * 0.15, 0.72, 1.18);
    if (clone) clone.style.filter = "brightness(2.4)";
    target.animate(
      [
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(1.12) rotate(9deg)", offset: 0.3 },
        { transform: "scale(.97) rotate(-3deg)", offset: 0.65 },
        { transform: "scale(1) rotate(0deg)" },
      ],
      { duration: 460, easing: EASE_OUT },
    );
    burst?.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(120deg)" }], { duration: 600, easing: EASE_OUT });
    petals(contact, away);
    navigator.vibrate?.(10);
    stopTimer = window.setTimeout(() => {
      if (clone) clone.style.filter = "";
      vel = { x: -0.3 * vel.x, y: -280 };
      spin = vel.x < 0 ? -540 : 540;
      bounceS = 0;
      phase = "bounce";
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    }, HIT_STOP_MS);
  };

  const step = () => {
    vel.y += G * STEP_S;
    pos.x += vel.x * STEP_S;
    pos.y += vel.y * STEP_S;
    if (phase === "fly") {
      flightS += STEP_S;
      const stk = centre(sticker);
      if (Math.hypot(pos.x - stk.x, pos.y - stk.y) < OWL_R + stk.r * 0.8) {
        hit(stk);
        return;
      }
      const out = pos.x < -80 || pos.x > innerWidth + 80 || pos.y > innerHeight + 80;
      if (out || flightS > MAX_FLIGHT_S) comeHome();
    } else if (phase === "bounce") {
      bounceS += STEP_S;
      if (bounceS >= BOUNCE_S) comeHome();
    }
  };

  const frame = (now: number) => {
    acc += Math.min(now - last, 100) / 1000;
    last = now;
    while (acc >= STEP_S && (phase === "fly" || phase === "bounce")) {
      step();
      acc -= STEP_S;
    }
    if (phase === "fly") {
      // Squash on release, then a gentle tilt with the direction of travel.
      const squash = Math.max(0, 1 - flightS / 0.08);
      const tilt = (Math.atan2(vel.y, vel.x) * 180) / Math.PI;
      placeClone(pos.x, pos.y, Math.max(-35, Math.min(35, tilt * 0.35)), 1 + 0.2 * squash, 1 - 0.2 * squash);
    } else if (phase === "bounce") {
      placeClone(pos.x, pos.y, spin * bounceS, 1, 1);
      if (clone) clone.style.opacity = String(Math.max(0, 1 - bounceS / BOUNCE_S));
    }
    if (phase === "fly" || phase === "bounce") raf = requestAnimationFrame(frame);
  };

  return {
    get active() {
      return phase !== "idle";
    },
    begin() {
      cleanupActive?.();
      const r = owl.getBoundingClientRect();
      rest = { x: r.left, y: r.top, w: r.width, h: r.height };
      maxPull = coarse.matches ? 56 : 72;
      vMax = fitSpeed();
      pull = { x: 0, y: 0 };

      layer = document.createElementNS(SVG_NS, "svg");
      layer.setAttribute("class", "sling-layer");
      layer.setAttribute("aria-hidden", "true");
      // The fork: a Y where the owl sat, so the bands have something to hang from.
      const fx = rest.x + rest.w / 2;
      const fork = document.createElementNS(SVG_NS, "path");
      fork.setAttribute("class", "sling-fork");
      fork.setAttribute(
        "d",
        `M${rest.x + rest.w * 0.18} ${rest.y + rest.h * 0.62}L${fx} ${rest.y + rest.h * 0.98}L${rest.x + rest.w * 0.82} ${rest.y + rest.h * 0.62}M${fx} ${rest.y + rest.h * 0.98}V${rest.y + rest.h + 12}`,
      );
      layer.appendChild(fork);
      bands = [0, 1].map(() => {
        const l = document.createElementNS(SVG_NS, "line");
        l.setAttribute("class", "sling-band");
        layer!.appendChild(l);
        return l;
      });
      dots = Array.from({ length: DOTS }, (_, i) => {
        const c = document.createElementNS(SVG_NS, "circle");
        c.setAttribute("class", "sling-dot");
        c.setAttribute("r", String(3.2 - (1.6 * i) / (DOTS - 1)));
        layer!.appendChild(c);
        return c;
      });
      clone = owl.cloneNode(true) as HTMLElement;
      clone.classList.add("sling-owl");
      clone.style.left = `${rest.x}px`;
      clone.style.top = `${rest.y}px`;
      clone.style.width = `${rest.w}px`;
      clone.style.height = `${rest.h}px`;
      document.body.appendChild(layer);
      document.body.appendChild(clone);
      owl.style.visibility = "hidden";
      target.dataset.brace = "";
      phase = "aim";
      cleanupActive = teardown;
      drawAim();
    },
    aim(dx, dy) {
      if (phase !== "aim") return;
      const len = Math.hypot(dx, dy);
      const k = len > maxPull ? maxPull / len : 1;
      pull = { x: dx * k, y: dy * k };
      drawAim();
    },
    release() {
      if (phase !== "aim") return;
      const len = Math.hypot(pull.x, pull.y);
      if (len < MIN_PULL) {
        comeHome();
        return;
      }
      if (reducedMotion.matches) {
        teardown();
        reward();
        target.animate([{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], { duration: 360 });
        return;
      }
      layer?.remove();
      layer = null;
      delete target.dataset.brace;
      pos = { x: rest.x + rest.w / 2 + pull.x, y: rest.y + rest.h / 2 + pull.y };
      vel = launchVelocity();
      flightS = 0;
      phase = "fly";
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    cancel() {
      teardown();
    },
  };
}
