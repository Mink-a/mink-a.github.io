/**
 * The lucky owl (components/OwlMark.astro), ported from the Doop "Owl — day"
 * frame script:
 * - press (or hold Space/Enter) on an interactive owl folds its body into an M;
 *   dragging leans and stretches it, or, where the page has a slingshot target
 *   (the hero's "Open to work" sticker), pulls it back to launch it
 *   (scripts/owl-sling.ts). A spring (k .2, damping .68) stepped at a
 *   fixed 60 Hz drives the fold, lean and stretch, so the feel is the same at 120 Hz.
 * - pupils follow a mouse pointer;
 * - owls in auto mode nap while the tab is hidden, and so does the favicon.
 */
import { syncFavicon } from "./favicon";
import { createSling } from "./owl-sling";

// Body outline as owl and as M: 62 numbers each, M x y then ten C segments.
const OWL = [13,55,8,40,8,16,16,5,22,12,27,18,32,19,37,18,42,12,48,5,56,16,56,40,51,55,49,58,47,59.5,44,60,42,60.33,40,60.67,38,61,36,61.17,34,61.33,32,61.5,30,61.33,28,61.17,26,61,24,60.67,22,60.33,20,60,17,59.5,15,58,13,55];
const MSH = [10,56,10,39.67,10,23.33,10,7,17.33,15.67,24.67,24.33,32,33,39.33,24.33,46.67,15.67,54,7,54,23.33,54,39.67,54,56,50.67,56,47.33,56,44,56,44,46.67,44,37.33,44,28,40,32.67,36,37.33,32,42,28,37.33,24,32.67,20,28,20,37.33,20,46.67,20,56,16.67,56,13.33,56,10,56];
const toD = (a: number[]) => { let d = `M${a[0]} ${a[1]}`; for (let i = 2; i < a.length; i += 6) d += `C${a.slice(i, i + 6).join(" ")}`; return `${d}Z`; };

const K = 0.2;
const DAMP = 0.68;
const STEP_MS = 1000 / 60;
const DRAG_THRESHOLD = 6;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function bindOwl(press: HTMLElement) {
  if (press.dataset.owlBound === "1") return;
  const svg = press.querySelector<SVGSVGElement>(".owlm__svg");
  const body = press.querySelector<SVGPathElement>(".owlm__body");
  const face = press.querySelector<SVGGElement>(".owlm__face");
  if (!svg || !body || !face) return;
  press.dataset.owlBound = "1";
  // While the slingshot is busy this owl stays folded into its M (the frame); onDone unfolds it.
  const sling = createSling(press, () => {
    mt = 0; lt = 0; stt = 1;
    kick();
  });

  // morph, lean (deg), stretch: value, velocity, target
  let m = 0, mv = 0, mt = 0;
  let lean = 0, lv = 0, lt = 0;
  let st = 1, sv = 0, stt = 1;

  let raf = 0;
  let last = 0;
  let acc = 0;
  let pointerId: number | null = null;
  let dragging = false;
  let sx = 0;
  let sy = 0;

  const render = () => {
    const c = clamp(m, -0.12, 1.08);
    body.setAttribute("d", toD(OWL.map((v, i) => v + (MSH[i] - v) * c)));
    face.style.opacity = String(Math.max(0, 1 - c * 2.2));
    face.style.transform = `scale(${1 - c * 0.35})`;
    svg.style.transform = `rotate(${lean}deg) scaleY(${st}) scaleX(${2 - st})`;
  };

  const snap = () => {
    m = mt; lean = lt; st = stt;
    mv = 0; lv = 0; sv = 0;
    render();
  };

  const step = () => {
    mv = (mv + (mt - m) * K) * DAMP; m += mv;
    lv = (lv + (lt - lean) * K) * DAMP; lean += lv;
    sv = (sv + (stt - st) * K) * DAMP; st += sv;
  };

  const frame = (now: number) => {
    acc += Math.min(now - last, 100);
    last = now;
    while (acc >= STEP_MS) {
      step();
      acc -= STEP_MS;
    }
    const rest = Math.abs(mt - m) + Math.abs(mv) + Math.abs(lt - lean) + Math.abs(lv) + Math.abs(stt - st) + Math.abs(sv);
    if (rest <= 0.002) {
      raf = 0;
      snap();
      return;
    }
    render();
    raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    if (reducedMotion.matches) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      snap();
      return;
    }
    if (raf) return;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  };

  const release = () => {
    pointerId = null;
    dragging = false;
    mt = 0; lt = 0; stt = 1;
    kick();
  };

  press.addEventListener("pointerdown", (e) => {
    if (pointerId !== null) return; // ignore a second finger mid-gesture
    pointerId = e.pointerId;
    dragging = false;
    sx = e.clientX;
    sy = e.clientY;
    mt = 1;
    press.setPointerCapture(e.pointerId);
    kick();
  });
  press.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      dragging = true;
      if (sling) {
        // The drag becomes a slingshot pull: the flying owl is copied unfolded, then this
        // owl folds into its M and stays on the perch as the slingshot.
        const folded = m;
        m = 0; lean = 0; st = 1; mv = 0; lv = 0; sv = 0;
        render();
        sling.begin();
        m = folded; mt = 1; lt = 0; stt = 1;
        render();
        kick();
      }
    }
    if (!dragging) return;
    if (sling?.active) {
      sling.aim(dx, dy);
      return;
    }
    mt = 0;
    lt = clamp(dx * 0.25, -28, 28);
    stt = 1 + clamp(-dy / 260, -0.14, 0.22);
    kick();
  });
  press.addEventListener("pointerup", (e) => {
    if (e.pointerId !== pointerId) return;
    if (!sling?.active) {
      release();
      return;
    }
    pointerId = null;
    dragging = false;
    sling.release(); // the M unfolds when the owl comes home (onDone)
  });
  press.addEventListener("pointercancel", (e) => {
    if (e.pointerId !== pointerId) return;
    if (!sling?.active) {
      release();
      return;
    }
    pointerId = null;
    dragging = false;
    sling.cancel();
  });
  press.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat || sling?.active) return;
    mt = 1;
    kick();
  });
  press.addEventListener("keyup", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    if (sling?.active) return;
    mt = 0;
    kick();
  });
}

function bindAll() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-owl]")) bindOwl(el);
}

document.addEventListener("astro:page-load", bindAll);

// Pupils follow a mouse pointer, at most once per frame.
let px = 0;
let py = 0;
let lookRaf = 0;
const look = () => {
  lookRaf = 0;
  for (const pupils of document.querySelectorAll<SVGGElement>('.owlm:not([data-mode="sleep"]) .owlm__pupils')) {
    const svg = pupils.ownerSVGElement;
    if (!svg) continue;
    const r = svg.getBoundingClientRect();
    const dx = px - (r.left + r.width / 2);
    const dy = py - (r.top + r.height * 0.45);
    const dist = Math.hypot(dx, dy) || 1;
    const mm = Math.min(2.4, dist / 60);
    pupils.style.transform = `translate(${(dx / dist) * mm}px, ${(dy / dist) * mm}px)`;
  }
};
window.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse") return;
    px = e.clientX;
    py = e.clientY;
    if (!lookRaf) lookRaf = requestAnimationFrame(look);
  },
  { passive: true },
);

// Nap while the tab is hidden.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    for (const owl of document.querySelectorAll<HTMLElement>('.owlm[data-mode="auto"]')) {
      owl.dataset.mode = "sleep";
      owl.dataset.napping = "";
    }
  } else {
    for (const owl of document.querySelectorAll<HTMLElement>(".owlm[data-napping]")) {
      owl.dataset.mode = "auto";
      delete owl.dataset.napping;
    }
  }
  syncFavicon();
});
