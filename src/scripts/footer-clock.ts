/** Live Myanmar time in the footer (`time[data-clock]`, SSR'd as --:--). */
const fmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Yangon",
});

let timer = 0;

function tick() {
  const value = fmt.format(new Date());
  for (const el of document.querySelectorAll<HTMLTimeElement>("time[data-clock]")) {
    if (el.textContent === value) continue;
    el.textContent = value;
    el.dateTime = value;
  }
}

document.addEventListener("astro:page-load", () => {
  window.clearInterval(timer);
  tick();
  timer = window.setInterval(tick, 15000);
});
