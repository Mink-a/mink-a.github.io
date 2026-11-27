/**
 * The 404 kite (components/Kite.astro): follows a mouse pointer inside its zone
 * and settles back when the pointer leaves. The rAF loop runs only while the
 * kite is moving. scripts/kite-knock.ts pauses it with `data-knock` and hands
 * control back with a `kite:resume` event.
 */
const cleanups = new Set<() => void>();
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function bindKite(z: HTMLElement) {
  const k = z.querySelector<SVGElement>(".kite");
  const l = z.querySelector<SVGPathElement>("[data-line]");
  if (!k || !l) return;
  let tx = 0, ty = 0, x = 0, y = 0, r = 0;
  let w = z.clientWidth, h = z.clientHeight;
  let raf = 0;
  let inZone = false;

  const render = () => {
    k.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`;
    const cx = w / 2 + x, cy = h * 0.42 + y + 18;
    l.setAttribute("d", `M24 ${h - 16} Q ${cx - 30} ${cy + 60} ${cx} ${cy}`);
  };
  const ro = new ResizeObserver(() => {
    w = z.clientWidth;
    h = z.clientHeight;
    render();
  });
  ro.observe(z);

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
    if (e.pointerType === "mouse") inZone = true;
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

document.addEventListener("astro:page-load", () => {
  for (const z of document.querySelectorAll<HTMLElement>("[data-kite]")) {
    if (z.dataset.bound) continue;
    z.dataset.bound = "1";
    bindKite(z);
  }
});
document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((fn) => fn());
  cleanups.clear();
});

export {};
