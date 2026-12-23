import { describe, expect, it } from "vitest";
import { competitions } from "@/lib/competitions";
import { judge } from "@/lib/eligibility";
import { combineFits, rankByInterests } from "@/lib/ranking";
import { INTERESTS } from "@/lib/types";
import { makeAnswers, makeCompetition, NOW } from "./helpers";

const noProject = makeAnswers({ hasProject: false });

describe("students without a project", () => {
  it("can enter something they'd make for the contest", () => {
    const c = makeCompetition((c) => {
      c.needs = "make";
      c.rules.reuse = null;
    });
    expect(judge(c, noProject, NOW).status).toBe("enter");
  });

  it("never get a yes from a contest that needs a project", () => {
    const c = makeCompetition();
    expect(judge(c, makeAnswers(), NOW).status).toBe("enter");
    expect(judge(c, noProject, NOW).status).toBe("check");
  });

  it("aren't asked about a project they don't have", () => {
    const c = makeCompetition((c) => {
      c.conditions = [{ id: "helps", ask: "Does it help people?", quote: "Projects must help people." }];
    });
    expect(judge(c, noProject, NOW).checks.some((k) => k.question)).toBe(false);
    expect(judge(c, makeAnswers(), NOW).checks.some((k) => k.question)).toBe(true);
  });

  it("still need to settle a scholarship's own questions", () => {
    const c = makeCompetition((c) => {
      c.needs = "apply";
      c.rules.reuse = null;
      c.conditions = [{ id: "citizen", ask: "Are you a US citizen?", quote: "Be a United States citizen" }];
    });
    expect(judge(c, noProject, NOW).status).toBe("check");
    expect(judge(c, noProject, NOW, { [`${c.id}.citizen`]: "yes" }).status).toBe("enter");
    expect(judge(c, noProject, NOW, { [`${c.id}.citizen`]: "no" }).status).toBe("no");
  });
});

it("a project team doesn't stop someone applying for a solo scholarship", () => {
  const c = makeCompetition((c) => {
    c.needs = "apply";
    c.rules.reuse = null;
    c.rules.team = { known: true, quote: "Apply by yourself.", min: 1, max: 1 };
  });
  expect(judge(c, makeAnswers({ teamSize: 4 }), NOW).status).toBe("enter");
});

describe("matching by interest", () => {
  it("scores only contests that share an interest", () => {
    const fits = rankByInterests(["math"], competitions);
    const scored = fits.filter((f) => f.score > 0).map((f) => f.id);
    expect(scored).toContain("usamts-round-3");
    expect(scored).not.toContain("sejong-sijo-2027");
  });

  it("has at least two real options behind every interest", () => {
    for (const { id } of INTERESTS)
      expect(competitions.filter((c) => c.interests.includes(id)).length, id).toBeGreaterThanOrEqual(2);
  });

  it("adds the project match without hiding the interest match", () => {
    const interest = [{ id: "a", score: 100, reason: "You picked art." }];
    expect(combineFits(interest, null)).toEqual(interest);
    const [both] = combineFits(interest, [{ id: "a", score: 50, reason: "You mentioned “paint”." }]);
    expect(both).toEqual({ id: "a", score: 80, reason: "You picked art. You mentioned “paint”." });
  });
});
