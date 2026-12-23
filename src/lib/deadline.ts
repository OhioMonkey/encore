import type { Competition } from "./schema";

export const DAY = 24 * 60 * 60 * 1000;
export const CLOSING_SOON_DAYS = 14;

type Deadline = Competition["deadline"];

/** How far a time zone's clock is ahead of UTC at one moment, in milliseconds. */
function offsetAt(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const clock = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return clock - instant;
}

/** Turns "11:59 PM on January 30 in Chicago" into one exact moment. */
export function zonedTimeToInstant(date: string, time: string, timeZone: string) {
  const asIfUtc = Date.parse(`${date}T${time}:00Z`);
  // The first try can use the wrong offset near a daylight saving change; the second fixes it.
  const firstTry = asIfUtc - offsetAt(asIfUtc, timeZone);
  return asIfUtc - offsetAt(firstTry, timeZone);
}

/**
 * The earliest and latest moments a deadline could mean.
 * They are the same moment when the date, time and time zone are all known.
 */
export function deadlineWindow(d: Deadline): { earliest: number; latest: number } | null {
  if (!d.date) return null;
  if (d.time && d.timeZone) {
    const instant = zonedTimeToInstant(d.date, d.time, d.timeZone);
    return { earliest: instant, latest: instant };
  }
  // With no time, the deadline could be the first or the last moment of that day.
  const start = d.time ?? "00:00";
  const end = d.time ?? "23:59";
  if (d.timeZone)
    return {
      earliest: zonedTimeToInstant(d.date, start, d.timeZone),
      latest: zonedTimeToInstant(d.date, end, d.timeZone),
    };
  // With no time zone, a day starts first at UTC+14 and ends last at UTC-12.
  return {
    earliest: Date.parse(`${d.date}T${start}:00+14:00`),
    latest: Date.parse(`${d.date}T${end}:00-12:00`),
  };
}

export type DeadlineState = {
  state: "open" | "closed" | "unsure";
  closingSoon: boolean;
  /** Whole days left, counting to the earliest possible moment. null when unknown or over. */
  daysLeft: number | null;
};

export function deadlineState(d: Deadline, now: Date): DeadlineState {
  if (d.closed) return { state: "closed", closingSoon: false, daysLeft: null };
  if (d.rolling) return { state: "open", closingSoon: false, daysLeft: null };
  const window = deadlineWindow(d);
  if (!window) return { state: "unsure", closingSoon: false, daysLeft: null };
  const time = now.getTime();
  if (time >= window.latest) return { state: "closed", closingSoon: false, daysLeft: null };
  const left = window.earliest - time;
  return {
    state: d.time && d.timeZone ? "open" : "unsure",
    closingSoon: left <= CLOSING_SOON_DAYS * DAY,
    daysLeft: Math.max(0, Math.floor(left / DAY)),
  };
}

/** True until the day entries open. */
export const notOpenYet = (c: Competition, now: Date) =>
  !!c.opens && now.getTime() < Date.parse(`${c.opens.date}T00:00:00Z`);

/** "Saturday, January 30, 2027 at 11:59 PM CST", in the contest's own time zone. */
export function formatDeadline(d: Deadline) {
  if (d.closed) return "Closed for now";
  if (d.rolling) return "No deadline. Start any time.";
  if (!d.date) return "Deadline not confirmed";
  const window = deadlineWindow(d)!;
  if (d.time && d.timeZone)
    return new Intl.DateTimeFormat("en-US", {
      timeZone: d.timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(window.latest);
  const missing = !d.time && !d.timeZone ? "time and time zone" : d.time ? "time zone" : "time";
  const at = d.time ? ` at ${formatClock(d.time)}` : "";
  return `${formatDate(d.date)}${at} (${missing} not confirmed)`;
}

/** The same deadline on the student's own clock, or null when that wouldn't help. */
export function formatDeadlineLocal(d: Deadline) {
  if (!d.date || !d.time || !d.timeZone) return null;
  const instant = zonedTimeToInstant(d.date, d.time, d.timeZone);
  const localOffset = -new Date(instant).getTimezoneOffset() * 60_000;
  if (localOffset === offsetAt(instant, d.timeZone)) return null;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(instant);
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(Date.parse(`${date}T00:00:00Z`));
}

function formatClock(time: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(
    Date.parse(`2000-01-01T${time}:00Z`),
  );
}

export function formatDaysLeft(days: number | null) {
  if (days === null) return null;
  if (days === 0) return "Less than a day left";
  return days === 1 ? "1 day left" : `${days} days left`;
}
