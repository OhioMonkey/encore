import { describe, expect, it } from "vitest";
import { deadlineState, deadlineWindow, formatDeadline, zonedTimeToInstant } from "@/lib/deadline";
import { judge } from "@/lib/eligibility";
import { makeAnswers, makeCompetition, NOW } from "./helpers";

const iso = (date: string, time: string, zone: string) =>
  new Date(zonedTimeToInstant(date, time, zone)).toISOString();
const at = (s: string) => new Date(s);
const exact = { date: "2027-02-01", time: "17:00", timeZone: "America/New_York", quote: "Closes Feb 1." };

describe("time zones", () => {
  it("turns local times into exact moments", () => {
    expect(iso("2027-01-18", "16:00", "America/Chicago")).toBe("2027-01-18T22:00:00.000Z");
    expect(iso("2027-07-01", "16:00", "America/Chicago")).toBe("2027-07-01T21:00:00.000Z"); // summer time
    expect(iso("2027-01-18", "23:59", "Asia/Kolkata")).toBe("2027-01-18T18:29:00.000Z"); // half-hour zone
    expect(iso("2027-01-01", "00:30", "Pacific/Auckland")).toBe("2026-12-31T11:30:00.000Z"); // previous day in UTC
  });

  it("is right on both sides of a daylight saving change", () => {
    // US clocks go forward at 2 AM on March 14, 2027.
    expect(iso("2027-03-14", "01:59", "America/New_York")).toBe("2027-03-14T06:59:00.000Z");
    expect(iso("2027-03-14", "03:00", "America/New_York")).toBe("2027-03-14T07:00:00.000Z");
    expect(iso("2027-03-14", "23:59", "America/New_York")).toBe("2027-03-15T03:59:00.000Z");
  });

  it("shows the deadline in the contest's own time zone", () => {
    expect(formatDeadline(exact)).toMatch(/Mon, Feb 1, 2027.* 5:00\sPM EST/);
  });
});

describe("open or closed", () => {
  it("closes at the exact moment", () => {
    expect(deadlineState(exact, at("2027-02-01T21:59:59Z")).state).toBe("open");
    expect(deadlineState(exact, at("2027-02-01T22:00:00Z")).state).toBe("closed");
  });

  it("a closed contest is never a match", () => {
    expect(judge(makeCompetition(), makeAnswers(), at("2027-02-01T22:00:00Z")).status).toBe("no");
  });

  it("adds closing soon at exactly 14 days, not before", () => {
    expect(deadlineState(exact, at("2027-01-18T21:59:59Z")).closingSoon).toBe(false);
    expect(deadlineState(exact, at("2027-01-18T22:00:00Z")).closingSoon).toBe(true);
    expect(deadlineState(exact, at("2027-02-01T22:00:00Z")).closingSoon).toBe(false);
  });
});

describe("unknown deadlines", () => {
  const noZone = { ...exact, timeZone: null };

  it.each([
    ["date", { ...exact, date: null }],
    ["time", { ...exact, time: null }],
    ["time zone", noZone],
  ])("a missing %s means check first", (_, deadline) => {
    const c = makeCompetition((c) => {
      c.deadline = deadline;
    });
    expect(judge(c, makeAnswers(), NOW).status).toBe("check");
  });

  it("without a time zone, only closes once it's over everywhere", () => {
    expect(deadlineState(noZone, at("2027-02-02T04:59:00Z")).state).toBe("unsure");
    expect(deadlineState(noZone, at("2027-02-02T05:00:00Z")).state).toBe("closed");
    expect(formatDeadline(noZone)).toBe(
      "Feb 1, 2027 at 5:00 PM (time zone not confirmed)".replace(" PM", " PM"),
    );
  });

  it("without a time, covers the whole day", () => {
    const w = deadlineWindow({ ...exact, time: null })!;
    expect(new Date(w.earliest).toISOString()).toBe("2027-02-01T05:00:00.000Z");
    expect(new Date(w.latest).toISOString()).toBe("2027-02-02T04:59:00.000Z");
  });
});
