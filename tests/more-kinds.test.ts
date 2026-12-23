import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { searchColleges, toCollege, type Filters, type Row } from "@/lib/colleges";
import { competitions } from "@/lib/competitions";
import { deadlineState, formatDeadline } from "@/lib/deadline";
import { judge, worthWaitingFor } from "@/lib/eligibility";
import { KINDS } from "@/lib/types";
import { makeAnswers, makeCompetition, NOW } from "./helpers";

const none = { date: null, time: null, timeZone: null };
const seniorsOnly = (closed: boolean) =>
  makeCompetition((c) => {
    c.rules.grade = { known: true, quote: "High school seniors only", allowed: ["12"] };
    if (closed) c.deadline = { ...none, closed: true, quote: "Applications are closed." };
  });
const waits = (c: ReturnType<typeof makeCompetition>, change: Parameters<typeof makeAnswers>[0]) => {
  const a = makeAnswers(change);
  return worthWaitingFor(c, a, judge(c, a, NOW));
};

it("lists every kind of opportunity", () => {
  for (const kind of Object.keys(KINDS))
    expect(competitions.filter((c) => c.kind === kind).length).toBeGreaterThan(4);
});

describe("deadlines without a date", () => {
  it("can be open any time", () => {
    const c = makeCompetition(
      (c) => (c.deadline = { ...none, rolling: true, quote: "Go at your own pace." }),
    );
    expect(deadlineState(c.deadline, NOW).state).toBe("open");
    expect(formatDeadline(c.deadline)).toContain("No deadline");
    expect(judge(c, makeAnswers(), NOW).status).toBe("enter");
  });

  it("can be closed", () => {
    const c = makeCompetition(
      (c) => (c.deadline = { ...none, closed: true, quote: "Applications are closed." }),
    );
    expect(judge(c, makeAnswers(), NOW).status).toBe("no");
  });
});

describe("things to plan for", () => {
  it("includes ones for older students", () => {
    expect(waits(seniorsOnly(false), { grade: "10" })).toBe(true);
    expect(waits(seniorsOnly(true), { grade: "11" })).toBe(true);
  });

  it("leaves out ones a student won't fit next time", () => {
    expect(waits(seniorsOnly(true), { grade: "12" })).toBe(false);
    expect(waits(seniorsOnly(false), { grade: "college" })).toBe(false);
  });

  it("leaves out ones that fail for another reason", () => {
    const c = seniorsOnly(false);
    c.rules.country = { known: true, quote: "Canada only", allowed: ["CA"], except: [] };
    expect(waits(c, { grade: "10" })).toBe(false);
  });
});

describe("colleges", () => {
  const all = (JSON.parse(readFileSync("public/colleges.json", "utf8")).colleges as Row[]).map(toCollege);
  const filters: Filters = { query: "", state: "", control: "", level: "", sort: "name" };

  it("has the whole list, with sensible numbers", () => {
    expect(all.length).toBeGreaterThan(6000);
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    for (const c of all)
      for (const n of [c.admitted, c.finished]) expect(n === null || (n >= 0 && n <= 100)).toBe(true);
  });

  it("filters, and puts missing numbers last", () => {
    const ohio = searchColleges(all, { ...filters, state: "OH", level: "1", sort: "price" });
    expect(ohio.every((c) => c.state === "OH" && c.level === 1)).toBe(true);
    const prices = ohio.map((c) => c.netPrice);
    const known = prices.filter((p) => p !== null);
    expect(prices.slice(0, known.length)).toEqual([...known].sort((a, b) => a - b));
    expect(searchColleges(all, { ...filters, query: "ohio state main" }).length).toBeGreaterThan(0);
  });
});
