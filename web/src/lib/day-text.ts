// A date in words, as Today, Progress and a week's checklist name it
// ("Monday 4 January"), from the string table. Shared by the server's pages
// and the browser's bundle (docs/decisions.md E67).
import { weekday, type CivilDate } from "#lib/domain/index.ts";
import { text } from "#lib/strings.ts";

const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

const months = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;

/** "Monday 4 January": a date as a week's checklist names it. */
export function dayText(date: CivilDate): string {
  return text(`date.${months[date.month - 1] ?? "january"}`, {
    weekday: text(`weekday.${weekdays[weekday(date) - 1] ?? "monday"}`),
    day: String(date.day),
  });
}
