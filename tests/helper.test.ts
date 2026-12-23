import { describe, expect, it } from "vitest";
import { competitions } from "@/lib/competitions";
import { answerFromSite, asksIfTheyCanEnter, cleanAiReply, namedIn, type Known } from "@/lib/helper";
import { makeAnswers, NOW } from "./helpers";

const known = (change: Partial<Known> = {}): Known => ({
  competitions,
  answers: null,
  confirmed: {},
  now: NOW,
  aiOn: false,
  ...change,
});
const hrefs = (q: string, k = known()) => answerFromSite(q, k).links.map((l) => l.href);

describe("the owl without AI", () => {
  it("lists the next deadlines, soonest first", () => {
    expect(hrefs("What closes next?")[0]).toBe("/browse/live-mas-scholarship-2027");
  });

  it("finds a contest by name", () => {
    expect(namedIn("when is studentcam due", competitions).map((c) => c.id)).toEqual(["studentcam-2027"]);
    expect(answerFromSite("when is studentcam due", known()).text).toContain("Jan 20, 2027");
    expect(namedIn("a student project competition", competitions)).toEqual([]);
  });

  it("asks for answers before saying who can enter", () => {
    expect(hrefs("What can I enter?")).toEqual(["/"]);
  });

  it("uses the same rules as the cards", () => {
    const k = known({ answers: makeAnswers() });
    const q = "Can I enter Science Without Borders?";
    expect(answerFromSite(q, k).text).toContain("Not sure yet");
    const confirmed = { "science-without-borders-2027.teacher": "yes" } as const;
    expect(answerFromSite(q, { ...k, confirmed }).text).toContain("you can enter");
    expect(answerFromSite(q, { ...k, answers: makeAnswers({ grade: "college" }) }).text).toContain(
      "isn't a match",
    );
  });

  it("admits when it doesn't know", () => {
    expect(answerFromSite("zebra", known()).text).toContain("I don't know");
  });
});

describe("AI answers from the owl", () => {
  it("sends questions about who can enter to plain code", () => {
    for (const q of ["Can I enter StudentCam?", "am I eligible", "Am I too old for this?"])
      expect(asksIfTheyCanEnter(q)).toBe(true);
    expect(asksIfTheyCanEnter("How do I describe my robot?")).toBe(false);
  });

  it("throws away promises, verdicts and links", () => {
    for (const text of ["You can enter this.", "You're eligible.", "You will win.", "See https://x.com", ""])
      expect(cleanAiReply({ text, ids: [] }, competitions)).toBeNull();
  });

  it("drops contests that don't exist", () => {
    const reply = cleanAiReply(
      { text: "Try this film contest.", ids: ["studentcam-2027", "fake"] },
      competitions,
    );
    expect(reply?.links.map((l) => l.href)).toEqual(["/browse/studentcam-2027"]);
  });
});
