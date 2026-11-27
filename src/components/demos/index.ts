import MeeeetupCheckin from "./MeeeetupCheckin.astro";
import CoworkingBooking from "./CoworkingBooking.astro";
import CoBudgetSplit from "./CoBudgetSplit.astro";
import AiDocsSearch from "./AiDocsSearch.astro";

/** Projects-collection id → the live demo shown on its Home card. */
export const demos: Record<string, typeof MeeeetupCheckin> = {
  "01-event-recognition": MeeeetupCheckin,
  "02-coworking-platform": CoworkingBooking,
  "04-cobudget": CoBudgetSplit,
  "14-ai-document-management": AiDocsSearch,
};
