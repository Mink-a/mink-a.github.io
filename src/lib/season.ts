/**
 * Which festival season the Bagan footer shows, by the month in Yangon:
 * Thingyan in April, Thadingyut in October, Tazaungdaing in November, and the
 * plain moonrise otherwise (docs/superpowers/doop/footer-burmese-brief.md §7C).
 * Thadingyut and Tazaungdaing follow the lunar calendar, so a whole month is a
 * deliberate simplification.
 */
export type Season = "moon" | "thingyan" | "thadingyut" | "tazaungdaing";

const BY_MONTH: Partial<Record<number, Season>> = { 4: "thingyan", 10: "thadingyut", 11: "tazaungdaing" };

export function seasonAt(date: Date = new Date()): Season {
  const month = Number(new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone: "Asia/Yangon" }).format(date));
  return BY_MONTH[month] ?? "moon";
}
