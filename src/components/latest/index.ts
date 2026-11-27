import LinuxTerminal from "./LinuxTerminal.astro";

/** Bespoke visuals for Writing's Latest card, keyed by post id. Posts without one use their cover, then a typographic stage. */
export const latestStages: Record<string, any> = {
  "2026-06-09-linux-terminal-guide": LinuxTerminal,
};
