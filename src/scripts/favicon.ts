/** Points the SVG favicon at the owl matching the page state: asleep while the tab is hidden. */
export function syncFavicon(): void {
  const link = document.querySelector<HTMLLinkElement>("link[data-owl-favicon]");
  if (!link) return;
  const href = document.hidden ? "/owl-sleep.svg" : "/owl-night.svg";
  if (link.getAttribute("href") !== href) link.setAttribute("href", href);
}
