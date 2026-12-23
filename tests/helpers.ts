import type { Competition } from "@/lib/schema";
import type { Answers } from "@/lib/types";

export const NOW = new Date("2026-12-22T20:00:00Z");

/** A contest anyone in the US aged 13 to 18 can enter. Tests change one thing at a time. */
export function makeCompetition(change: (c: Competition) => void = () => {}): Competition {
  const c: Competition = {
    id: "test-contest",
    sample: true,
    name: "Sample: Test contest",
    organizer: "Test",
    kind: "competition",
    summary: "A made-up contest used only by the tests.",
    prize: null,
    interests: ["coding"],
    needs: "project",
    task: "Send in an app you made.",
    topics: [{ name: "coding", keywords: ["code", "app"] }],
    officialUrl: "https://example.com/test",
    lastChecked: "2026-12-20",
    deadline: {
      date: "2027-02-01",
      time: "17:00",
      timeZone: "America/New_York",
      quote: "Closes Feb 1 at 5 PM ET.",
    },
    opens: null,
    conditions: [],
    rules: {
      age: { known: true, quote: "Ages 13 to 18.", min: 13, max: 18, asOf: "2027-02-01" },
      grade: { known: true, quote: "Grades 9 to 12.", allowed: ["9", "10", "11", "12"] },
      country: { known: true, quote: "US students only.", allowed: ["US"], except: [] },
      team: { known: true, quote: "Teams of 1 to 4.", min: 1, max: 4 },
      reuse: { known: true, quote: "Past projects are fine.", existingProject: "yes", enteredBefore: "yes" },
    },
  };
  change(c);
  return c;
}

export function makeAnswers(change: Partial<Answers> = {}): Answers {
  return {
    age: 15,
    grade: "10",
    country: "US",
    hasProject: true,
    teamSize: 1,
    teammatesMatch: "yes",
    enteredBefore: "no",
    ...change,
  };
}
