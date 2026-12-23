import { describe, expect, it } from "vitest";
import { competitions } from "@/lib/competitions";
import { judge } from "@/lib/eligibility";
import { applyAnswer, settledBy, sharedQuestions, YES_MEANS_YES } from "@/lib/shared-checks";
import { makeAnswers, NOW } from "./helpers";

const CITIZEN = "Are you a US citizen?";
const EITHER = "Are you a US citizen or permanent resident?";
const answers = makeAnswers({ age: 17, grade: "12", hasProject: false });
const matches = (confirmed = {}) =>
  competitions
    .map((c) => ({ c, verdict: judge(c, answers, NOW, confirmed) }))
    .filter((m) => m.verdict.status !== "no");

describe("answering once", () => {
  it("only links questions that are really in the list", () => {
    const asks = new Set(competitions.flatMap((c) => c.conditions.map((q) => q.ask)));
    for (const ask of Object.entries(YES_MEANS_YES).flatMap(([a, b]) => [a, ...b]))
      expect(asks, ask).toContain(ask);
  });

  it("settles only what has to follow", () => {
    expect(settledBy(CITIZEN, "yes")).toContain(EITHER);
    expect(settledBy(EITHER, "yes")).not.toContain(CITIZEN);
    // Not being a citizen doesn't mean you aren't a permanent resident.
    expect([...settledBy(CITIZEN, "no")]).toEqual([CITIZEN]);
    expect(settledBy(EITHER, "no")).toContain(CITIZEN);
    expect(settledBy("Is your GPA 2.5 or higher?", "no")).toContain("Is your GPA 3.0 or higher?");
  });

  it("saves the answer for every contest that asks, and nothing else", () => {
    const after = applyAnswer({}, CITIZEN, "yes", competitions);
    for (const c of competitions)
      for (const q of c.conditions)
        expect(after[`${c.id}.${q.id}`]).toBe(settledBy(CITIZEN, "yes").has(q.ask) ? "yes" : undefined);
  });

  it("asks the most useful question first, and never one that's settled", () => {
    const before = sharedQuestions(matches());
    expect(before[0].ask).toBe(CITIZEN);
    expect(before[0].helps).toBeGreaterThan(2);
    const after = sharedQuestions(matches(applyAnswer({}, CITIZEN, "yes", competitions)));
    expect(after.map((q) => q.ask)).not.toContain(CITIZEN);
    expect(after.map((q) => q.ask)).not.toContain(EITHER);
  });
});
