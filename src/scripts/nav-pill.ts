/**
 * The nav's active pill slides to the tab you pick, stretching as it goes:
 * the leading edge arrives first and the trailing edge catches up. The header
 * is `transition:persist`, so one pill survives the ClientRouter navigation
 * and the move is continuous from page to page. Tabs are matched to the URL
 * after every navigation (back/forward, links elsewhere), and pages with no
 * tab (résumé, privacy, 404) fade the pill out where it is.
 */

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)"; // --ease-out
const MOVE_MS = 260;
const FADE_MS = 150;

type Box = { x: number; w: number };

let pill: HTMLElement | null = null;
let current: HTMLAnchorElement | null = null;
let anim: Animation | null = null;
let resize: ResizeObserver | null = null;

const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const tabs = () => [...document.querySelectorAll<HTMLAnchorElement>("[data-nav-items] .navi")];

/** The tab for a path: Home only on "/", the others on their section. */
function tabFor(path: string): HTMLAnchorElement | null {
  const p = path.replace(/\/$/, "") || "/";
  return tabs().find((a) => {
    const h = new URL(a.href).pathname.replace(/\/$/, "") || "/";
    return h === "/" ? p === "/" : p === h || p.startsWith(`${h}/`);
  }) ?? null;
}

const boxOf = (a: HTMLElement): Box => ({ x: a.offsetLeft, w: a.offsetWidth });

/** Where the pill is drawn right now, mid-animation included. */
function liveBox(el: HTMLElement): Box {
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  return { x: m.m41, w: el.getBoundingClientRect().width };
}

function setBox(el: HTMLElement, b: Box) {
  el.style.transform = `translateX(${b.x}px)`;
  el.style.width = `${b.w}px`;
}

function markActive(tab: HTMLAnchorElement | null) {
  for (const a of tabs()) {
    const on = a === tab;
    a.dataset.active = String(on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

function moveTo(tab: HTMLAnchorElement | null) {
  if (!pill || tab === current) return;
  markActive(tab);
  const from = current && pill.hasAttribute("data-shown") ? liveBox(pill) : null;
  current = tab;
  anim?.cancel();
  anim = null;

  if (!tab) {
    pill.removeAttribute("data-shown");
    return;
  }
  const to = boxOf(tab);
  setBox(pill, to);
  if (!from || reduce()) {
    // Nothing to slide from (or motion is off): appear in place.
    pill.toggleAttribute("data-shown", true);
    if (from) anim = pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: EASE });
    return;
  }
  pill.toggleAttribute("data-shown", true);
  // Leading edge gets there first; the trailing edge follows.
  const right = to.x > from.x;
  const l0 = from.x, r0 = from.x + from.w, l1 = to.x, r1 = to.x + to.w;
  const mid = right
    ? { x: l0 + (l1 - l0) * 0.3, w: r1 - (l0 + (l1 - l0) * 0.3) }
    : { x: l1, w: r0 + (r1 - r0) * 0.3 - l1 };
  const frame = (b: Box) => ({ transform: `translateX(${b.x}px)`, width: `${b.w}px` });
  anim = pill.animate([frame(from), { ...frame(mid), offset: 0.45 }, frame(to)], { duration: MOVE_MS, easing: EASE });
}

function bind() {
  const items = document.querySelector<HTMLElement>("[data-nav-items]");
  pill = items?.querySelector<HTMLElement>(".nav__pill") ?? null;
  if (!items || !pill) return;
  if (items.dataset.bound) {
    // Persisted nav, new page: follow the URL (back/forward, in-page links).
    moveTo(tabFor(location.pathname));
    return;
  }
  items.dataset.bound = "1";
  current = null;
  moveTo(tabFor(location.pathname));

  // Start the slide on the click itself, not after the next page arrives.
  items.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>(".navi");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    moveTo(a);
  });

  // Tab widths change with the 380px breakpoint and font loading.
  resize = new ResizeObserver(() => {
    if (!pill || !current) return;
    anim?.cancel();
    anim = null;
    setBox(pill, boxOf(current));
  });
  for (const a of tabs()) resize.observe(a);
}

document.addEventListener("astro:page-load", bind);

export {};
