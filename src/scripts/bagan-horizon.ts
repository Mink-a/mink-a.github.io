/**
 * Hooks for the Bagan footer (components/BaganHorizon.astro):
 * - `data-season`: the build wrote the season for its own date; correct it to today's.
 * - `data-inview`: loops pause while the footer is off screen.
 * - `data-seen`: set on the first view, which starts the one-shot moonrise.
 */
import { seasonAt } from "../lib/season";

let observer: IntersectionObserver | null = null;

function init() {
  observer?.disconnect();
  observer = null;
  const bh = document.querySelector<HTMLElement>(".bh");
  if (!bh) return;
  bh.dataset.season = seasonAt();
  observer = new IntersectionObserver(
    ([entry]) => {
      bh.dataset.inview = String(entry.isIntersecting);
      if (entry.isIntersecting) bh.dataset.seen = "true";
    },
    { threshold: 0.2 },
  );
  observer.observe(bh);
}

document.addEventListener("astro:page-load", init);

export {};
