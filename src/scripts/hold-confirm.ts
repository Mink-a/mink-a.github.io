/**
 * <hold-to-confirm> wraps one button that confirms only after an unbroken
 * 1,200ms press and dispatches a bubbling `holdconfirm` event; releasing early
 * cancels. Assistive tech that clicks without a press (event.detail === 0)
 * gets a <dialog> instead. Styles live with the button (components/AskSheet.astro).
 *
 * Hold to confirm, https://microinteractions.dev/hold-confirm/ : the hold time,
 * the 300ms announce threshold, the contact-area hit test and the event order
 * come from the study and were tuned together.
 */
const HOLD_DURATION = 1200;
const SHOW_CONFIRMED = 1400;
let holdId = 0;

class HoldToConfirm extends HTMLElement {
  #controller?: AbortController;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const button = this.querySelector<HTMLButtonElement>("button");
    const progress = this.querySelector<HTMLElement>("[data-hold-progress]");
    const instructions = this.querySelector<HTMLElement>("[data-hold-instructions]");
    const status = this.querySelector<HTMLElement>('[role="status"]');
    const dialog = this.querySelector<HTMLDialogElement>("dialog");
    if (!button || !progress || !instructions || !status || !dialog) return;

    let activeInput: number | string | null = null;
    let spent = false;
    let pointerHold: AbortController | undefined;
    let holdStart = 0;
    let holdTimer = 0;
    let resetTimer = 0;
    let scrollStyle: { overflow: string; scrollbarGutter: string } | undefined;

    const unlockScroll = () => {
      if (!scrollStyle) return;
      Object.assign(document.documentElement.style, scrollStyle);
      scrollStyle = undefined;
    };

    button.style.setProperty("--hold-duration", `${HOLD_DURATION}ms`);
    instructions.id = `hold-instructions-${++holdId}`;
    instructions.textContent = `Press and hold for ${HOLD_DURATION / 1000} seconds. Release to cancel. Activate to open a confirmation dialog.`;
    button.setAttribute("aria-describedby", instructions.id);

    const reset = () => {
      button.dataset.state = "idle";
      button.removeAttribute("aria-disabled");
      status.textContent = "";
    };
    const confirmHold = () => {
      spent = true;
      button.dataset.state = "confirmed";
      button.setAttribute("aria-disabled", "true");
      status.textContent = "Cleared";
      resetTimer = window.setTimeout(reset, SHOW_CONFIRMED);
      button.dispatchEvent(new CustomEvent("holdconfirm", { bubbles: true }));
    };
    const startHold = (input: number | string, type: "pointer" | "keyboard") => {
      for (const a of progress.getAnimations()) a.finish();
      activeInput = input;
      holdStart = performance.now();
      status.textContent = "";
      button.dataset.input = type;
      button.dataset.state = "holding";
      holdTimer = window.setTimeout(confirmHold, HOLD_DURATION);
    };
    const disarm = () => {
      delete button.dataset.pressed;
      clearTimeout(holdTimer);
      if (button.dataset.state !== "holding") return;
      button.dataset.state = "idle";
      if (performance.now() - holdStart > 300) status.textContent = "Cancelled";
    };
    const cancelHold = () => {
      activeInput = null;
      pointerHold?.abort();
      pointerHold = undefined;
      disarm();
    };
    // The contact area: the button's rect grown by half the finger's size.
    const isOver = (e: PointerEvent) => {
      const rect = button.getBoundingClientRect();
      const x = e.width / 2;
      const y = e.height / 2;
      return e.clientX + x >= rect.left && e.clientX - x <= rect.right && e.clientY + y >= rect.top && e.clientY - y <= rect.bottom;
    };

    button.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || !e.isPrimary || button.disabled) return;
        e.preventDefault();
        button.dataset.pointerFocus = "";
        button.focus({ preventScroll: true });
        if (activeInput !== null || button.dataset.state === "confirmed") return;
        spent = false;
        button.setPointerCapture(e.pointerId);
        button.dataset.pressed = "";
        startHold(e.pointerId, "pointer");
        pointerHold = new AbortController();
        document.addEventListener(
          "scroll",
          (scroll) => {
            if (scroll.target instanceof Node && scroll.target.contains(button)) cancelHold();
          },
          { capture: true, signal: pointerHold.signal },
        );
      },
      { signal },
    );
    button.addEventListener(
      "pointermove",
      (e) => {
        if (activeInput !== e.pointerId) return;
        const armed = "pressed" in button.dataset;
        const over = isOver(e);
        if (armed && !over) disarm();
        else if (!armed && over && !spent && button.dataset.state === "idle") {
          button.dataset.pressed = "";
          startHold(e.pointerId, "pointer");
        }
      },
      { signal },
    );
    button.addEventListener("lostpointercapture", (e) => activeInput === e.pointerId && cancelHold(), { signal });
    button.addEventListener("contextmenu", (e) => button.dataset.state === "holding" && e.preventDefault(), { signal });
    button.addEventListener(
      "blur",
      () => {
        delete button.dataset.pointerFocus;
        cancelHold();
      },
      { signal },
    );
    window.addEventListener("blur", cancelHold, { signal });
    document.addEventListener("visibilitychange", () => document.hidden && cancelHold(), { signal });

    button.addEventListener(
      "keydown",
      (e) => {
        delete button.dataset.pointerFocus;
        // Consume Escape only during a hold, so a second press still closes the sheet.
        if (e.key === "Escape" && button.dataset.state === "holding") {
          e.preventDefault();
          e.stopPropagation();
          cancelHold();
          return;
        }
        if (e.key !== " " && e.key !== "Enter") return;
        if (e.metaKey || e.ctrlKey || e.altKey || button.disabled) return;
        e.preventDefault();
        if (e.repeat || activeInput !== null || button.dataset.state === "confirmed") return;
        startHold(e.key, "keyboard");
      },
      { signal },
    );
    button.addEventListener(
      "keyup",
      (e) => {
        if (e.key === " ") e.preventDefault();
        if (activeInput === e.key) cancelHold();
      },
      { signal },
    );

    button.addEventListener(
      "click",
      (e) => {
        if (e.detail !== 0 || activeInput !== null || button.dataset.state === "confirmed") return;
        status.textContent = "";
        dialog.returnValue = "";
        dialog.showModal();
        const { overflow, scrollbarGutter } = document.documentElement.style;
        scrollStyle = { overflow, scrollbarGutter };
        document.documentElement.style.scrollbarGutter = "stable";
        document.documentElement.style.overflow = "hidden";
      },
      { signal },
    );
    dialog.addEventListener(
      "click",
      (e) => {
        const choice = (e.target as Element).closest<HTMLButtonElement>("button[value]");
        if (choice) dialog.close(choice.value);
      },
      { signal },
    );
    // Escape in the dialog cancels it; keep it from also closing the sheet behind.
    dialog.addEventListener("keydown", (e) => e.key === "Escape" && e.stopPropagation(), { signal });
    dialog.addEventListener(
      "close",
      () => {
        unlockScroll();
        if (dialog.returnValue !== "confirm") {
          status.textContent = "Cancelled";
          return;
        }
        button.dataset.input = "virtual";
        confirmHold();
      },
      { signal },
    );

    signal.addEventListener("abort", () => {
      unlockScroll();
      cancelHold();
      clearTimeout(resetTimer);
      reset();
    });
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

if (!customElements.get("hold-to-confirm")) customElements.define("hold-to-confirm", HoldToConfirm);

export {};
