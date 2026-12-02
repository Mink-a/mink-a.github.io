// Full-page fit for the printed résumé. `resumeCSS` exposes vertical
// whitespace as `calc(<value> * var(--density))`; this measures the rendered
// document against the real printed page and picks the highest density that
// fits `FILL_HEIGHT_MM`. Font sizes and line heights stay fixed.
// `fitResumeDocument` is the single entry point: /resume calls it live and
// scripts/resume-pdf.ts bundles this module into its headless page and calls
// the same function before printing, so screen and PDF cannot disagree.
//
// Geometry: an A4 page with `@page { margin: 0 }` and the sheet itself padded
// by `PAGE_MARGIN_Y_MM` / `PAGE_MARGIN_X_MM` (see `resumeCSS`). The margins live
// in the sheet, not in `@page`, because the browser print dialog draws its
// header/footer (date, title, URL, page number) inside the `@page` margin —
// with no margin there is nowhere to draw them.
// This module must stay import-free: the PDF script transpiles it standalone.

export const PX_PER_MM = 96 / 25.4;
const A4_HEIGHT_MM = 297;
const A4_WIDTH_MM = 210;
export const PAGE_MARGIN_Y_MM = 13;
export const PAGE_MARGIN_X_MM = 14;
/** A4 height minus the sheet's top/bottom padding: 271mm. */
export const PRINTABLE_HEIGHT_MM = A4_HEIGHT_MM - PAGE_MARGIN_Y_MM * 2;
/**
 * A4 width minus the sheet's left/right padding: 182mm — the column width text
 * actually wraps against when printed. Measuring at a browser viewport width
 * instead understates height by ~15%, because narrower columns wrap more.
 */
export const CONTENT_WIDTH_MM = A4_WIDTH_MM - PAGE_MARGIN_X_MM * 2;
/**
 * Height the sheet is fitted to and pinned at in print. 1mm under the
 * printable height: a sheet exactly 271mm tall can round onto a second page.
 */
export const FILL_HEIGHT_MM = PRINTABLE_HEIGHT_MM - 1;
const FILL_HEIGHT_PX = FILL_HEIGHT_MM * PX_PER_MM;

/** Lowest gap scale, to keep neighbouring blocks visibly separate. */
export const DENSITY_FLOOR = 0.78;
/** Highest document density; past this short content reads as padded. */
export const DENSITY_CEILING = 1.5;
/** Bisection rounds: brackets the answer to under 0.0001 density. */
const SEARCH_ROUNDS = 14;

export interface FitResult {
  /** Density of the whole sheet. */
  density: number;
  /** Natural height of the fitted sheet, before the print pin. */
  heightPx: number;
  heightMm: number;
  /** False only when the content overflows one page even at the floor. */
  fits: boolean;
}

/**
 * Largest `d` in `[lo, hi]` with `measure(d) <= limit`, assuming `measure`
 * grows with `d` (more leading and margin never makes content shorter).
 * Returns `lo` when even `lo` exceeds the limit. Bounded loop.
 */
export async function maxDensityWithin(
  measure: (density: number) => number | Promise<number>,
  lo: number,
  hi: number,
  limitPx: number,
): Promise<number> {
  if ((await measure(hi)) <= limitPx) return hi;
  if ((await measure(lo)) > limitPx) return lo;
  for (let i = 0; i < SEARCH_ROUNDS; i++) {
    const mid = (lo + hi) / 2;
    if ((await measure(mid)) <= limitPx) lo = mid;
    else hi = mid;
  }
  // Round DOWN: rounding to nearest can land a hair above the limit.
  return Math.floor(lo * 1e4) / 1e4;
}

/** The résumé's font face, served from a URL ending in `/`. */
export const resumeFontFaces = (fontBase: string): string =>
  `@font-face{font-family:"Geist";font-style:normal;font-weight:100 900;font-display:block;src:url("${fontBase}geist-variable.woff2") format("woff2")}`;

/**
 * Measures the résumé as it would print, independent of the on-screen
 * viewport, and returns the fitted density.
 *
 * The live `.resume-doc` can't be measured in place: on screen it's a full
 * A4 sheet (`min-height: 297mm`, possibly scaled down by the page), so its
 * height says nothing about its content. Instead the résumé is rebuilt inside
 * an off-screen same-origin iframe, with `.resume-doc` pinned to the 182mm
 * print content width, with its natural height and the printed font metrics.
 */
async function fitResumeInBrowser(
  bodyHtml: string,
  css: string,
  fontBase: string,
): Promise<FitResult> {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.cssText =
    "position:fixed;top:0;left:-99999px;width:900px;height:50px;border:0;visibility:hidden;";
  document.body.appendChild(iframe);
  try {
    const doc = iframe.contentDocument;
    if (!doc || !doc.head || !doc.body) {
      return { density: 1, heightPx: 0, heightMm: 0, fits: true };
    }
    const style = doc.createElement("style");
    style.textContent = `${resumeFontFaces(fontBase)}html,body{margin:0;padding:0}${css}`;
    doc.head.appendChild(style);

    const sheet = doc.createElement("div");
    sheet.className = "resume-doc";
    sheet.innerHTML = bodyHtml;
    doc.body.appendChild(sheet);

    await Promise.all([
      doc.fonts.load('400 11.5px "Geist"'),
      doc.fonts.load('600 11.5px "Geist"'),
    ]);
    await doc.fonts.ready;

    const sheetHeight = (density: number): number => {
      sheet.setAttribute(
        "style",
        `--density:${density};width:${CONTENT_WIDTH_MM}mm;max-width:${CONTENT_WIDTH_MM}mm;` +
          "min-height:0;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;box-sizing:border-box;",
      );
      return sheet.getBoundingClientRect().height;
    };

    const density = await maxDensityWithin(sheetHeight, DENSITY_FLOOR, DENSITY_CEILING, FILL_HEIGHT_PX);
    const heightPx = sheetHeight(density);

    return {
      density,
      heightPx,
      heightMm: heightPx / PX_PER_MM,
      fits: heightPx <= FILL_HEIGHT_PX,
    };
  } finally {
    iframe.remove();
  }
}

/**
 * Fits a résumé sheet (by default the page's `[data-resume-doc]` element)
 * using the résumé styles in `#resume-css`, then applies the result:
 * `--density`, `data-density`, and `data-print-height-mm` on the sheet.
 * Returns `undefined` when there is no résumé to fit.
 * Pass the sheet explicitly when its content can be swapped during a fit
 * (the admin preview), so a stale result lands on the measured element.
 */
export async function fitResumeDocument(
  fontBase: string,
  docEl: HTMLElement | null = document.querySelector<HTMLElement>("[data-resume-doc]"),
): Promise<FitResult | undefined> {
  const css = document.getElementById("resume-css")?.textContent;
  if (!docEl || !css) return undefined;
  const result = await fitResumeInBrowser(docEl.innerHTML, css, fontBase);
  docEl.style.setProperty("--density", String(result.density));
  docEl.dataset.density = String(result.density);
  docEl.dataset.printHeightMm = result.heightMm.toFixed(1);
  return result;
}
