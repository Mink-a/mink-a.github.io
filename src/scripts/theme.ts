import { syncFavicon } from "./favicon";

type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function storedOrSystemDark(): boolean {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {}
  return stored
    ? stored === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(t: Theme) {
  const html = document.documentElement;
  html.classList.add("theme-transitioning");
  html.dataset.theme = t;
  try {
    localStorage.setItem(STORAGE_KEY, t);
  } catch {}
  syncFavicon();
  window.setTimeout(() => html.classList.remove("theme-transitioning"), 260);
}

function toggle() {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
}

function bind() {
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    "[data-theme-toggle]",
  );
  for (const btn of buttons) {
    if (btn.dataset.themeBound === "1") continue;
    btn.dataset.themeBound = "1";
    btn.addEventListener("click", toggle);
  }
}

bind();
document.addEventListener("astro:page-load", bind);

// View Transitions: Astro's ClientRouter swaps documentElement attributes
// when navigating, which wipes our data-theme and the pre-paint `js` class.
// Re-apply both on the incoming document before swap.
document.addEventListener("astro:before-swap", (e: Event) => {
  const ev = e as Event & { newDocument: Document };
  ev.newDocument.documentElement.dataset.theme = storedOrSystemDark() ? "dark" : "light";
  ev.newDocument.documentElement.classList.add("js");
});

// The swap replaces the head's icon link with the SSR day owl; re-point it.
document.addEventListener("astro:after-swap", syncFavicon);

export {};
