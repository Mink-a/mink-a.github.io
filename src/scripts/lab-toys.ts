// Lab toys: per-element binding, guarded by data-bound; everything cancellable on astro:before-swap.
const cleanups = new Set<() => void>();
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function onKey(el: HTMLElement, fn: () => void) {
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) fn();
    }
  });
}

function fresh(el: HTMLElement): boolean {
  if (el.dataset.bound) return false;
  el.dataset.bound = "1";
  return true;
}

function bindKite(z: HTMLElement) {
  const k = z.querySelector<SVGElement>(".kite");
  const l = z.querySelector<SVGPathElement>("[data-line]");
  if (!k || !l) return;
  let tx = 0, ty = 0, x = 0, y = 0, r = 0;
  let w = z.clientWidth, h = z.clientHeight;
  let raf = 0;
  let inZone = false;

  const ro = new ResizeObserver(() => {
    w = z.clientWidth;
    h = z.clientHeight;
    render();
  });
  ro.observe(z);

  const render = () => {
    k.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`;
    const cx = w / 2 + x, cy = h * 0.42 + y + 18;
    l.setAttribute("d", `M24 ${h - 16} Q ${cx - 30} ${cy + 60} ${cx} ${cy}`);
  };
  const frame = () => {
    if (z.hasAttribute("data-knock")) { raf = 0; return; }
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    r += ((tx - x) * 0.6 - r) * 0.1;
    render();
    const settled = Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1 && Math.abs(r) < 0.1;
    if (settled && !inZone) {
      x = tx; y = ty; r = 0;
      render();
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (z.hasAttribute("data-knock")) return;
    if (reduced()) {
      x = tx; y = ty; r = 0;
      render();
      return;
    }
    if (!raf) raf = requestAnimationFrame(frame);
  };

  z.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    inZone = true;
    z.setAttribute("data-no-drag", "");
  });
  z.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const b = z.getBoundingClientRect();
    tx = e.clientX - b.left - b.width / 2;
    ty = e.clientY - b.top - b.height * 0.42;
    kick();
  });
  z.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    inZone = false;
    z.removeAttribute("data-no-drag");
    tx = 0; ty = 0;
    kick();
  });
  z.addEventListener("kite:resume", kick);
  render();
  cleanups.add(() => {
    cancelAnimationFrame(raf);
    raf = 0;
    ro.disconnect();
  });
}

function bindCopy(b: HTMLElement) {
  const status = b.querySelector<HTMLElement>("[data-copy-status]");
  let t: ReturnType<typeof setTimeout> | undefined;
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy ?? "");
    } catch {
      return;
    }
    b.setAttribute("data-copied", "");
    if (status) status.textContent = "Copied";
    clearTimeout(t);
    t = setTimeout(() => {
      b.removeAttribute("data-copied");
      if (status) status.textContent = "";
    }, 1600);
  });
  cleanups.add(() => clearTimeout(t));
}

function bindDecrypt(b: HTMLElement) {
  const final = b.textContent ?? "";
  const abc = "abcdefghijklmnopqrstuvwxyz";
  let raf = 0;
  b.addEventListener("click", () => {
    if (reduced()) return;
    cancelAnimationFrame(raf);
    let f = 0;
    const step = () => {
      b.textContent = [...final]
        .map((ch, i) => (ch === " " || i < f / 2 ? ch : abc[(Math.random() * 26) | 0]))
        .join("");
      f++;
      if (f / 2 < final.length) raf = requestAnimationFrame(step);
      else b.textContent = final;
    };
    step();
  });
  cleanups.add(() => {
    cancelAnimationFrame(raf);
    b.textContent = final;
  });
}

function init() {
  document.querySelectorAll<HTMLElement>("[data-kite]").forEach((z) => fresh(z) && bindKite(z));
  document.querySelectorAll<HTMLElement>("[data-copy]").forEach((b) => fresh(b) && bindCopy(b));
  document.querySelectorAll<HTMLElement>("[data-scr]").forEach((b) => fresh(b) && bindDecrypt(b));

  document.querySelectorAll<HTMLElement>("[data-morph]").forEach((b) => {
    if (!fresh(b)) return;
    b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", String(b.toggleAttribute("data-on")));
    });
  });

  document.querySelectorAll<HTMLElement>("[data-win]").forEach((w) => {
    if (!fresh(w)) return;
    const btn = w.querySelector<HTMLElement>(".win__btn");
    btn?.addEventListener("click", () => {
      btn.setAttribute("aria-pressed", String(w.toggleAttribute("data-dark")));
    });
  });

  document.querySelectorAll<HTMLElement>("[data-tkt]").forEach((t) => {
    if (!fresh(t)) return;
    const toggle = () => t.setAttribute("aria-pressed", String(t.toggleAttribute("data-torn")));
    t.addEventListener("click", toggle);
    onKey(t, toggle);
  });

  document.querySelectorAll<HTMLElement>("[data-cell]").forEach((c) => {
    if (!fresh(c)) return;
    const btn = c.querySelector<HTMLElement>(".cell");
    const v = c.querySelector<HTMLElement>("[data-v]");
    const m = c.querySelector<HTMLElement>("[data-m]");
    if (!btn || !v || !m) return;
    const toggle = () => {
      const ok = c.toggleAttribute("data-ok");
      btn.setAttribute("aria-pressed", String(ok));
      v.innerHTML = ok ? "1,200,000" : "1,2<b>O</b>0,000";
      m.textContent = ok ? "Row 14: valid · ready to submit" : "Row 14: “O” isn’t a digit";
    };
    btn.addEventListener("click", toggle);
    onKey(btn, toggle);
  });
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((fn) => fn());
  cleanups.clear();
});

export {};
