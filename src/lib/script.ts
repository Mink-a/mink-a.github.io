/**
 * `lang="my"` for text written in Myanmar script, else undefined. Script-based
 * rather than from a post's `lang`, because a Burmese post can carry an English
 * title.
 */
export const burmeseLang = (s: string): "my" | undefined => (/[\u1000-\u109F\uA9E0-\uA9FF\uAA60-\uAA7F]/.test(s) ? "my" : undefined);
