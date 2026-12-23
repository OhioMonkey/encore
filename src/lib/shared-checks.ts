import type { Competition } from "./schema";
import type { Confirmed, Verdict } from "./types";

/**
 * Many contests ask the same thing in the same words. These find those questions,
 * so a student answers each one once and it counts everywhere.
 */

const CITIZEN = "Are you a US citizen?";
const CITIZEN_OR_RESIDENT = "Are you a US citizen or permanent resident?";

/**
 * When a yes to one question has to mean yes to others. Read the other way round,
 * a no to any of those has to mean no to the first. Nothing here is a guess.
 */
export const YES_MEANS_YES: Record<string, string[]> = {
  [CITIZEN]: [
    CITIZEN_OR_RESIDENT,
    "Are you a US citizen, national or permanent resident?",
    "Are you a US citizen, national, permanent resident or refugee?",
    "Are you a US citizen, or do you live in the US?",
    "Do you live in the US, or are you a US citizen living abroad?",
  ],
  [CITIZEN_OR_RESIDENT]: [
    "Are you a US citizen, national or permanent resident?",
    "Are you a US citizen, national, permanent resident or refugee?",
  ],
  "Is your GPA 3.0 or higher?": ["Is your GPA 2.5 or higher?"],
  "Does your family make $95,000 a year or less?": ["Does your family make $100,000 a year or less?"],
};

/** Every question this answer settles, including the one that was asked. */
export function settledBy(ask: string, said: "yes" | "no"): Set<string> {
  const settled = new Set([ask]);
  if (said === "yes") for (const other of YES_MEANS_YES[ask] ?? []) settled.add(other);
  else
    for (const [first, others] of Object.entries(YES_MEANS_YES)) if (others.includes(ask)) settled.add(first);
  return settled;
}

/** Saves one answer for every contest that asks it. */
export function applyAnswer(
  before: Confirmed,
  ask: string,
  said: "yes" | "no",
  competitions: Competition[],
): Confirmed {
  const settled = settledBy(ask, said);
  const after = { ...before };
  for (const c of competitions)
    for (const q of c.conditions) if (settled.has(q.ask)) after[`${c.id}.${q.id}`] = said;
  return after;
}

/** Open questions that matter to at least two matches, most useful first. */
export function sharedQuestions(matches: { c: Competition; verdict: Verdict }[]) {
  const open = matches.map((m) => ({
    c: m.c,
    asks: new Set(m.verdict.checks.filter((k) => k.question && k.result === "unknown").map((k) => k.label)),
  }));
  const asks = [...new Set(open.flatMap((o) => [...o.asks]))];
  return asks
    .map((ask) => {
      const settled = settledBy(ask, "yes");
      return { ask, helps: open.filter((o) => [...o.asks].some((a) => settled.has(a))).length };
    })
    .filter((q) => q.helps >= 2)
    .sort((a, b) => b.helps - a.helps);
}
