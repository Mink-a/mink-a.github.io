/**
 * Points the SVG favicon at the owl matching the page state: asleep while the
 * tab is hidden, night eyes in dark mode, day eyes otherwise.
 */
export function syncFavicon(): void {
  const link = document.querySelector<HTMLLinkElement>("link[data-owl-favicon]");
  if (!link) return;
  const href = document.hidden ? "/owl-sleep.svg"
    : document.documentElement.dataset.theme === "dark" ? "/owl-night.svg" : "/owl-day.svg";
  if (link.getAttribute("href") !== href) link.setAttribute("href", href);
}
