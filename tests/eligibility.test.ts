import { describe, expect, it } from "vitest";
import { judge, pickQuote, possibleAges } from "@/lib/eligibility";
import type { Competition } from "@/lib/schema";
import type { Answers, RuleName } from "@/lib/types";
import { makeAnswers, makeCompetition, NOW } from "./helpers";

const result = (rule: RuleName, c: Competition, a: Answers, now = NOW) =>
  judge(c, a, now).checks.find((k) => k.rule === rule)!.result;
const day = (d: string) => new Date(`${d}T12:00:00Z`);

describe("overall answer", () => {
  it("says you can enter only when every rule passes", () => {
    const v = judge(makeCompetition(), makeAnswers(), NOW);
    expect(v.status).toBe("enter");
    expect(v.checks.every((k) => k.result === "pass")).toBe(true);
  });

  it.each(["age", "grade", "country", "team", "reuse"] as const)(
    "an unknown %s rule means check first",
    (rule) => {
      const c = makeCompetition((c) => {
        c.rules[rule] = { known: false, note: "The page doesn't say." };
      });
      const v = judge(c, makeAnswers(), NOW);
      expect(v.status).toBe("check");
      expect(v.checks.filter((k) => k.result === "unknown").map((k) => k.rule)).toEqual([rule]);
    },
  );

  it("a broken rule beats an unknown one", () => {
    const c = makeCompetition((c) => {
      c.rules.age = { known: false, note: "The page doesn't say." };
    });
    expect(judge(c, makeAnswers({ country: "FR" }), NOW).status).toBe("no");
  });

  it("never says you can enter when our copy of the rules is over 60 days old", () => {
    const c = makeCompetition((c) => {
      c.lastChecked = "2026-10-23";
    });
    expect(judge(c, makeAnswers(), day("2026-12-22")).status).toBe("enter"); // day 60
    expect(judge(c, makeAnswers(), day("2026-12-23")).status).toBe("check"); // day 61
  });
});

describe("age", () => {
  it("works out the possible ages on another day", () => {
    expect(possibleAges(15, day("2026-12-22"), day("2026-12-22"))).toEqual([15, 15]);
    expect(possibleAges(15, day("2026-12-22"), day("2026-12-23"))).toEqual([15, 16]);
    expect(possibleAges(15, day("2026-12-22"), day("2027-12-22"))).toEqual([16, 16]);
    expect(possibleAges(15, day("2026-12-22"), day("2028-01-01"))).toEqual([16, 17]);
    expect(possibleAges(15, day("2026-12-22"), day("2026-09-01"))).toEqual([14, 15]);
    expect(possibleAges(15, day("2026-12-22"), day("2025-12-22"))).toEqual([14, 14]);
  });

  it.each([
    [11, "fail"], // 12 at most on the day
    [12, "unknown"], // might turn 13 in time
    [13, "pass"],
    [17, "pass"], // 18 at most on the day
    [18, "unknown"], // might turn 19 in time
    [19, "fail"],
  ])("age %i against 13 to 18 on the deadline: %s", (age, expected) => {
    expect(result("age", makeCompetition(), makeAnswers({ age }))).toBe(expected);
  });

  it("is certain when the cutoff is today", () => {
    const c = makeCompetition((c) => {
      c.rules.age = { known: true, quote: "Ages 13 to 18.", min: 13, max: 18, asOf: "2026-12-22" };
    });
    expect(result("age", c, makeAnswers({ age: 12 }))).toBe("fail");
    expect(result("age", c, makeAnswers({ age: 18 }))).toBe("pass");
  });

  it("covers every day until the deadline when no cutoff day is given", () => {
    const c = makeCompetition((c) => {
      c.rules.age = { known: true, quote: "Ages 13 to 18.", min: 13, max: 18, asOf: null };
    });
    expect(result("age", c, makeAnswers({ age: 17 }))).toBe("pass");
    expect(result("age", c, makeAnswers({ age: 18 }))).toBe("unknown");
    expect(result("age", c, makeAnswers({ age: 19 }))).toBe("fail");
  });

  it("passes everyone when there is no limit", () => {
    const c = makeCompetition((c) => {
      c.rules.age = { known: true, quote: "No age limit.", min: null, max: null, asOf: null };
    });
    expect(result("age", c, makeAnswers({ age: 40 }))).toBe("pass");
  });
});

describe("grade and country", () => {
  it("checks the grade", () => {
    expect(result("grade", makeCompetition(), makeAnswers({ grade: "9" }))).toBe("pass");
    expect(result("grade", makeCompetition(), makeAnswers({ grade: "8" }))).toBe("fail");
    expect(result("grade", makeCompetition(), makeAnswers({ grade: "unsure" }))).toBe("unknown");
  });

  it("checks the country, and exceptions win", () => {
    expect(result("country", makeCompetition(), makeAnswers({ country: "CA" }))).toBe("fail");
    const c = makeCompetition((c) => {
      c.rules.country = { known: true, quote: "Open worldwide except...", allowed: "any", except: ["BR"] };
    });
    expect(result("country", c, makeAnswers({ country: "JP" }))).toBe("pass");
    expect(result("country", c, makeAnswers({ country: "BR" }))).toBe("fail");
  });
});

describe("teams", () => {
  it.each([
    [1, "pass"],
    [4, "pass"],
    [5, "fail"],
  ])("team of %i against 1 to 4: %s", (teamSize, expected) => {
    expect(result("team", makeCompetition(), makeAnswers({ teamSize }))).toBe(expected);
  });

  it("fails a solo entry when a team is required", () => {
    const c = makeCompetition((c) => {
      c.rules.team = { known: true, quote: "Teams of 2 or more.", min: 2, max: null };
    });
    expect(result("team", c, makeAnswers())).toBe("fail");
    expect(result("team", c, makeAnswers({ teamSize: 12 }))).toBe("pass");
  });

  it.each(["no", "unsure"] as const)("says check first when teammates matching is '%s'", (teammatesMatch) => {
    const a = makeAnswers({ teamSize: 3, teammatesMatch });
    expect(judge(makeCompetition(), a, NOW).status).toBe("check");
  });

  it("doesn't nag about teammates when a rule has no limit", () => {
    const c = makeCompetition((c) => {
      c.rules.country = { known: true, quote: "Open worldwide.", allowed: "any", except: [] };
    });
    expect(result("country", c, makeAnswers({ teamSize: 3, teammatesMatch: "no" }))).toBe("pass");
  });
});

describe("reusing work", () => {
  type Answer = "yes" | "no" | "unknown";
  const withRule = (existingProject: Answer, enteredBefore: Answer) =>
    makeCompetition((c) => {
      c.rules.reuse = { known: true, quote: "A rule about old work.", existingProject, enteredBefore };
    });

  it.each([
    // contest: existing, entered before | student: entered before | expected
    ["no", "yes", "no", "fail"],
    ["yes", "no", "no", "pass"],
    ["yes", "no", "yes", "fail"],
    ["yes", "no", "unsure", "unknown"],
    ["yes", "yes", "unsure", "pass"],
    ["yes", "unknown", "no", "pass"],
    ["yes", "unknown", "yes", "unknown"],
    ["unknown", "yes", "no", "unknown"],
    ["unknown", "no", "yes", "fail"],
  ] as const)("existing=%s entered=%s, student says %s: %s", (existing, entered, enteredBefore, expected) => {
    expect(result("reuse", withRule(existing, entered), makeAnswers({ enteredBefore }))).toBe(expected);
  });
});

describe("the quote on the card", () => {
  it("shows the rule that isn't settled", () => {
    const c = makeCompetition();
    expect(pickQuote(c, judge(c, makeAnswers({ age: 18 }), NOW))).toBe("Ages 13 to 18.");
  });
});

describe("a contest's own questions", () => {
  const withQuestion = (onlyIfEnteredBefore?: boolean) =>
    makeCompetition((c) => {
      c.conditions = [
        {
          id: "sponsor",
          ask: "Can a teacher sponsor you?",
          quote: "A teacher must sponsor you.",
          onlyIfEnteredBefore,
        },
      ];
    });
  const key = (c: { id: string }) => `${c.id}.sponsor`;

  it("says check first until the student answers", () => {
    const c = withQuestion();
    expect(judge(c, makeAnswers(), NOW).status).toBe("check");
    expect(judge(c, makeAnswers(), NOW, { [key(c)]: "yes" }).status).toBe("enter");
    expect(judge(c, makeAnswers(), NOW, { [key(c)]: "no" }).status).toBe("no");
  });

  it("ignores an answer meant for another contest", () => {
    expect(judge(withQuestion(), makeAnswers(), NOW, { "other.sponsor": "yes" }).status).toBe("check");
  });

  it("only asks about past entries when there might be one", () => {
    const asked = (enteredBefore: "yes" | "no" | "unsure") =>
      judge(withQuestion(true), makeAnswers({ enteredBefore }), NOW).checks.some((k) => k.question);
    expect([asked("yes"), asked("unsure"), asked("no")]).toEqual([true, true, false]);
  });

  it("a yes can't rescue a rule that fails", () => {
    const c = withQuestion();
    expect(judge(c, makeAnswers({ age: 30 }), NOW, { [key(c)]: "yes" }).status).toBe("no");
  });
});

describe("rules that differ by place", () => {
  it("uses a country's own lowest age", () => {
    const c = makeCompetition((c) => {
      c.rules.country = { known: true, quote: "Open worldwide.", allowed: "any", except: [] };
      c.rules.age = {
        known: true,
        quote: "13, or 16 in Germany.",
        min: 13,
        max: null,
        asOf: null,
        minByCountry: { DE: 16 },
      };
    });
    expect(result("age", c, makeAnswers({ age: 14, country: "DE" }))).toBe("fail");
    expect(result("age", c, makeAnswers({ age: 14, country: "US" }))).toBe("pass");
  });

  it("says check first where the rule isn't clear", () => {
    const c = makeCompetition((c) => {
      c.rules.country = {
        known: true,
        quote: "Residents of the US.",
        allowed: ["US"],
        except: [],
        unsure: ["PR"],
      };
      c.rules.team = { known: true, quote: "One applicant.", min: 1, max: null, unsureAbove: 1 };
    });
    expect(result("country", c, makeAnswers({ country: "PR" }))).toBe("unknown");
    expect(result("team", c, makeAnswers({ teamSize: 2 }))).toBe("unknown");
    expect(result("team", c, makeAnswers())).toBe("pass");
  });
});
