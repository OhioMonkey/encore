import { deadlineWindow } from "./deadline";
import type { Competition } from "./schema";

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapeText = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** Calendar files need lines of 75 bytes or less; longer ones continue after a space. */
function fold(line: string) {
  const out: string[] = [];
  let part = "";
  for (const char of line) {
    if (new TextEncoder().encode(part + char).length > 74) {
      out.push(part);
      part = " ";
    }
    part += char;
  }
  return [...out, part].join("\r\n");
}

/** A calendar file with reminders 7 days and 1 day ahead. null when the exact time isn't known. */
export function makeCalendarFile(c: Competition, now: Date): string | null {
  if (!c.deadline.date || !c.deadline.time || !c.deadline.timeZone) return null;
  const end = deadlineWindow(c.deadline)!.latest;
  const alarm = (days: number) => [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(`${c.name} closes in ${days === 1 ? "1 day" : `${days} days`}`)}`,
    `TRIGGER:-P${days}D`,
    "END:VALARM",
  ];
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Encore//Deadlines//EN",
      "BEGIN:VEVENT",
      `UID:${c.id}@encore`,
      `DTSTAMP:${stamp(now.getTime())}`,
      `DTSTART:${stamp(end - 30 * 60_000)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeText(`${c.deadline.label ?? "Due"}: ${c.name}`)}`,
      `DESCRIPTION:${escapeText(`Read the official rules before you enter: ${c.officialUrl}`)}`,
      `URL:${c.officialUrl}`,
      ...alarm(7),
      ...alarm(1),
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
