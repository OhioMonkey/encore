import { describe, expect, it } from "vitest";
import data from "@/data/competitions.json";
import { findDataProblems, type Competition } from "@/lib/schema";
import { makeCompetition, NOW } from "./helpers";

/** A correct entry marked as real. The link is only a stand-in for the test. */
const real = (change: (c: Competition) => void = () => {}) =>
  makeCompetition((c) => {
    c.sample = false;
    c.name = "Test contest";
    c.officialUrl = "https://contest.example-school.edu/rules";
    change(c);
  });
const problems = (entry: unknown) => findDataProblems([entry], NOW).join("\n");

describe("the data file", () => {
  it("has no problems", () => {
    expect(findDataProblems(data, new Date())).toEqual([]);
  });

  it("accepts a complete real entry", () => {
    expect(problems(real())).toBe("");
  });

  it.each(["officialUrl", "lastChecked"])("rejects a real entry with no %s", (key) => {
    const entry: Record<string, unknown> = { ...real() };
    delete entry[key];
    expect(problems(entry)).toContain(key);
  });

  it("rejects a placeholder or non-https link", () => {
    expect(problems(real((c) => (c.officialUrl = "https://example.com/x")))).toContain("real official link");
    expect(problems(real((c) => (c.officialUrl = "http://contest.edu")))).toContain("officialUrl");
  });

  it("rejects a known rule or a deadline without its quote", () => {
    const noRuleQuote = structuredClone(real()) as unknown as { rules: { age: { quote?: string } } };
    delete noRuleQuote.rules.age.quote;
    expect(problems(noRuleQuote)).toContain("rules.age.quote");
    expect(problems(real((c) => (c.deadline.quote = null)))).toContain("deadline.quote");
  });

  it("rejects a real entry where nothing is quoted", () => {
    const entry = real((c) => {
      for (const key of ["age", "grade", "country", "team", "reuse"] as const)
        c.rules[key] = { known: false, note: "Not stated." };
    });
    expect(problems(entry)).toContain("at least one quoted rule");
  });

  it("rejects dates that don't exist or are in the future", () => {
    expect(problems(real((c) => (c.lastChecked = "2026-02-30")))).toContain("does not exist");
    expect(problems(real((c) => (c.lastChecked = "2027-06-01")))).toContain("in the future");
  });

  it("rejects vague time zones like EST", () => {
    expect(problems(real((c) => (c.deadline.timeZone = "EST")))).toContain("America/New_York");
  });

  it("makes samples look fake", () => {
    expect(problems(makeCompetition((c) => (c.name = "Real sounding contest")))).toContain("Sample:");
    expect(problems(makeCompetition((c) => (c.officialUrl = "https://contest.edu")))).toContain(
      "example.com",
    );
  });

  it("rejects a repeated id", () => {
    expect(findDataProblems([real(), real()], NOW).join()).toContain("used twice");
  });
});
