/**
 * Balloon back-to-top (components/BalloonTop.astro). Shown while the Bagan
 * skyline (.bh) is on screen, or when the page cannot scroll; inert while
 * hidden so it never takes focus. A press launches the balloon and scrolls to
 * the top; under reduced motion it just jumps.
 */
let observer: IntersectionObserver | null = null;

function init() {
  observer?.disconnect();
  observer = null;
  const btn = document.querySelector<HTMLButtonElement>("#back-to-top");
  const horizon = document.querySelector<HTMLElement>(".bh");
  if (!btn) return;

  let horizonInView = false;
  const update = () => {
    const visible =
      btn.classList.contains("is-launch") ||
      horizonInView ||
      document.documentElement.scrollHeight <= window.innerHeight + 1;
    btn.dataset.visible = String(visible);
    btn.inert = !visible;
  };

  if (horizon) {
    observer = new IntersectionObserver(
      ([entry]) => {
        horizonInView = entry.isIntersecting;
        update();
      },
      { threshold: 0.2 },
    );
    observer.observe(horizon);
  }
  update();

  if (btn.dataset.bound) return;
  btn.dataset.bound = "1";
  btn.addEventListener("click", () => {
    if (btn.classList.contains("is-launch")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const svg = btn.querySelector<SVGSVGElement>(".bt__svg");
    btn.classList.add("is-launch");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!svg) return;
    const landed = (e: AnimationEvent) => {
      if (e.animationName !== "btfly") return;
      svg.removeEventListener("animationend", landed);
      btn.classList.remove("is-launch");
      update();
    };
    svg.addEventListener("animationend", landed);
  });
}

document.addEventListener("astro:page-load", init);

export {};
