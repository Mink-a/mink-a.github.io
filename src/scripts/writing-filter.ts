/** Writing index language filter: toggles aria-pressed on the buttons and data-hidden on `.posts [data-script]` items. */
function init() {
  for (const group of document.querySelectorAll<HTMLElement>("[data-wf]")) {
    if (group.dataset.bound) continue;
    group.dataset.bound = "1";
    const buttons = [...group.querySelectorAll<HTMLButtonElement>("button")];
    const items = [...document.querySelectorAll<HTMLElement>(".posts [data-script]")];
    for (const button of buttons) {
      button.addEventListener("click", () => {
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
        for (const item of items) {
          const show = button.dataset.f === "all" || item.dataset.script === button.dataset.f;
          item.toggleAttribute("data-hidden", !show);
        }
      });
    }
  }
}

document.addEventListener("astro:page-load", init);

export {};
