// 404 kite: press it and it tumbles out of the stage, then floats back.
// Rare delight, WAAPI on transform/opacity. The gravity fall is the one place an
// ease-in curve is right (things accelerate). While it is away, `data-knock` pauses
// the pointer-follow loop in lab-toys.ts; `kite:resume` hands control back.
const FALL_MS = 700;
const HOLD_MS = 200;
const RETURN_MS = 600;
const FADE_MS = 200;
const EASE_FALL = "cubic-bezier(.5,0,.75,0)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"; // --ease-out; WAAPI can't read var()

const cleanups = new Set<() => void>();
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function bindKnock(stage: HTMLElement) {
  const zone = stage.querySelector<HTMLElement>("[data-kite]");
  const kite = stage.querySelector<SVGElement>(".kite");
  const line = stage.querySelector<SVGElement>(".kite-line");
  if (!zone || !kite) return;

  kite.removeAttribute("aria-hidden");
  kite.setAttribute("role", "button");
  kite.setAttribute("tabindex", "0");
  kite.setAttribute("aria-label", "Knock the kite down");

  let busy = false;
  let anims: Animation[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const done = () => {
    anims.forEach((a) => a.cancel());
    anims = [];
    busy = false;
    zone.removeAttribute("data-knock");
    zone.dispatchEvent(new Event("kite:resume"));
  };

  const knockReduced = () => {
    const out = kite.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "ease-out", fill: "forwards" });
    anims = [out];
    out.onfinish = () => {
      const back = kite.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-out" });
      // Keep `out` in the list: its forwards fill must be cancelled too, or the kite stays at opacity 0.
      anims = [out, back];
      back.onfinish = done;
    };
  };

  const knock = () => {
    if (busy) return;
    busy = true;
    if (reduced()) return knockReduced();

    zone.setAttribute("data-knock", "");
    // Current follow offset, read back from the inline transform lab-toys wrote.
    const m = new DOMMatrix(getComputedStyle(kite).transform);
    const x = m.e, y = m.f, r = Math.atan2(m.b, m.a) * (180 / Math.PI);
    const rest = `translate(${x}px,${y}px) rotate(${r}deg)`;
    const drop = zone.clientHeight - zone.clientHeight * 0.42 + 120;
    const away = `translate(${x + 24}px,${y + drop}px) rotate(200deg)`;

    const fall = kite.animate([{ transform: rest }, { transform: away }], {
      duration: FALL_MS, easing: EASE_FALL, fill: "forwards",
    });
    anims = [fall];
    if (line) {
      anims.push(line.animate(
        [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(14px)", opacity: 0.25 }],
        { duration: FALL_MS, easing: EASE_FALL, fill: "forwards" },
      ));
    }

    timer = setTimeout(() => {
      const back = kite.animate([{ transform: away }, { transform: rest }], { duration: RETURN_MS, easing: EASE_OUT });
      const slack = line?.animate(
        [{ transform: "translateY(14px)", opacity: 0.25 }, { transform: "translateY(0)", opacity: 1 }],
        { duration: RETURN_MS, easing: EASE_OUT },
      );
      fall.cancel();
      anims.forEach((a) => a !== fall && a.cancel());
      anims = slack ? [back, slack] : [back];
      back.onfinish = done;
    }, FALL_MS + HOLD_MS);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) knock();
  };
  kite.addEventListener("click", knock);
  kite.addEventListener("keydown", onKey);

  cleanups.add(() => {
    clearTimeout(timer);
    anims.forEach((a) => a.cancel());
    anims = [];
    zone.removeAttribute("data-knock");
  });
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-kite-knock]").forEach((s) => {
    if (s.dataset.knockBound) return;
    s.dataset.knockBound = "1";
    bindKnock(s);
  });
});
document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((fn) => fn());
  cleanups.clear();
});

export {};
