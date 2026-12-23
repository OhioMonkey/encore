import { describe, expect, it } from "vitest";
import { makeCalendarFile } from "@/lib/calendar";
import { mergeFits, rankByKeywords } from "@/lib/ranking";
import { makeCompetition, NOW } from "./helpers";

describe("keyword ranking", () => {
  const contest = makeCompetition();
  const score = (text: string) => rankByKeywords(text, [contest])[0].score;

  it("scores a project that mentions the topic above one that doesn't", () => {
    expect(score("I made an app for my club")).toBeGreaterThan(score("I knitted a scarf"));
    expect(score("I knitted a scarf")).toBe(0);
  });

  it("matches whole words and plurals only", () => {
    expect(score("two apps")).toBeGreaterThan(0);
    expect(score("I am happy with it")).toBe(0);
  });
});

describe("AI answers", () => {
  const backup = [{ id: "a", score: 10, reason: "Backup reason." }];

  it("ignores made-up ids and fills gaps", () => {
    expect(mergeFits([{ id: "invented", score: 99, reason: "Hi" }], backup)).toEqual(backup);
  });

  it("drops a reason that talks about who can enter or win", () => {
    for (const reason of ["You are eligible for this.", "You will win this.", "Your age is right."])
      expect(mergeFits([{ id: "a", score: 80, reason }], backup)[0]).toEqual({
        id: "a",
        score: 80,
        reason: "Backup reason.",
      });
  });

  it("keeps scores between 0 and 100", () => {
    expect(mergeFits([{ id: "a", score: 900, reason: "Your app helps clubs." }], backup)[0].score).toBe(100);
  });
});

describe("calendar file", () => {
  it("ends at the exact deadline and has two reminders", () => {
    const file = makeCalendarFile(makeCompetition(), NOW)!;
    expect(file).toContain("DTEND:20270201T220000Z");
    expect(file.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(file.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it("isn't offered when the exact time isn't known", () => {
    expect(
      makeCalendarFile(
        makeCompetition((c) => (c.deadline.timeZone = null)),
        NOW,
      ),
    ).toBeNull();
  });
});
