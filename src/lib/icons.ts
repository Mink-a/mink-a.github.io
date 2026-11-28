/**
 * Iconsax Linear icons (iconsax.io) as SVG bodies on a 24 grid, for markup
 * built outside Astro components: runtime scripts and the résumé renderer that
 * the PDF script also runs. Components use the same shapes through astro-icon
 * (src/icons/isx/*.svg, `<Icon name="isx/…" />`). global.css pins the stroke
 * to 1.4px ([data-isx]).
 */
export const ISX = {
  "arrow-right": "<path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-miterlimit=\"10\" stroke-width=\"1.5\" d=\"M14.43 5.93L20.5 12l-6.07 6.07M3.5 12h16.83\"/>",
  "arrow-up-right": "<g transform=\"rotate(-45 12 12)\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-miterlimit=\"10\" stroke-width=\"1.5\" d=\"M14.43 5.93L20.5 12l-6.07 6.07M3.5 12h16.83\"/></g>",
  "copy": "<path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M16 12.9v4.2c0 3.5-1.4 4.9-4.9 4.9H6.9C3.4 22 2 20.6 2 17.1v-4.2C2 9.4 3.4 8 6.9 8h4.2c3.5 0 4.9 1.4 4.9 4.9z\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M22 6.9v4.2c0 3.5-1.4 4.9-4.9 4.9H16v-3.1C16 9.4 14.6 8 11.1 8H8V6.9C8 3.4 9.4 2 12.9 2h4.2C20.6 2 22 3.4 22 6.9z\"/>",
  "copy-success": "<path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M22 11.1V6.9C22 3.4 20.6 2 17.1 2h-4.2C9.4 2 8 3.4 8 6.9V8h3.1c3.5 0 4.9 1.4 4.9 4.9V16h1.1c3.5 0 4.9-1.4 4.9-4.9z\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M16 17.1v-4.2C16 9.4 14.6 8 11.1 8H6.9C3.4 8 2 9.4 2 12.9v4.2C2 20.6 3.4 22 6.9 22h4.2c3.5 0 4.9-1.4 4.9-4.9z\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M6.08 15l1.95 1.95 3.89-3.9\"/>",
  "global": "<path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M8 3h1a28.424 28.424 0 000 18H8M15 3a28.424 28.424 0 010 18\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\" d=\"M3 16v-1a28.424 28.424 0 0018 0v1M3 9a28.424 28.424 0 0118 0\"/>",
  "location": "<path stroke-width=\"1.5\" d=\"M12 13.43a3.12 3.12 0 100-6.24 3.12 3.12 0 000 6.24z\"/><path stroke-width=\"1.5\" d=\"M3.62 8.49c1.97-8.66 14.8-8.65 16.76.01 1.15 5.08-2.01 9.38-4.78 12.04a5.193 5.193 0 01-7.21 0c-2.76-2.66-5.92-6.97-4.77-12.05z\"/>",
  "mail": "<path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-miterlimit=\"10\" stroke-width=\"1.5\" d=\"M17 20.5H7c-3 0-5-1.5-5-5v-7c0-3.5 2-5 5-5h10c3 0 5 1.5 5 5v7c0 3.5-2 5-5 5z\"/><path stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-miterlimit=\"10\" stroke-width=\"1.5\" d=\"M17 9l-3.13 2.5c-1.03.82-2.72.82-3.75 0L7 9\"/>",
} as const;

export type IsxName = keyof typeof ISX;

/** An inline, decorative <svg> for `name` at `size` px. */
export const isxSvg = (name: IsxName, size = 16): string =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" data-isx="${name}">${ISX[name]}</svg>`;
