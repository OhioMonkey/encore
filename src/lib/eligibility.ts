import { deadlineState, notOpenYet, deadlineWindow, formatDate, formatDeadline, DAY } from "./deadline";
import type { Competition } from "./schema";
import { GRADES, type Answers, type Check, type Confirmed, type Verdict } from "./types";

/**
 * Decides who can enter what. Plain code only: no AI is involved here.
 *
 * Each rule gives "pass", "fail" or "unknown".
 *   any fail     -> not a match
 *   any unknown  -> check first
 *   all pass     -> you can enter
 */

/** After this many days, we stop trusting our own copy of the rules. */
export const STALE_AFTER_DAYS = 60;

type Rules = Competition["rules"];
type Outcome = Pick<Check, "result" | "message">;

const pass = (message: string): Outcome => ({ result: "pass", message });
const fail = (message: string): Outcome => ({ result: "fail", message });
const unknown = (message: string): Outcome => ({ result: "unknown", message });

function checkDeadline(c: Competition, now: Date): Outcome {
  const { state } = deadlineState(c.deadline, now);
  if (c.deadline.rolling) return pass("There's no deadline. You can start any time.");
  if (state === "closed")
    return fail(
      c.deadline.date ? `This closed on ${formatDate(c.deadline.date)}.` : "This has closed for now.",
    );
  if (!c.deadline.date) return unknown("We couldn't confirm the deadline.");
  if (state === "unsure")
    return unknown("We couldn't confirm the exact minute it closes. Enter at least a day early.");
  if (notOpenYet(c, now))
    return pass(`Opens ${formatDate(c.opens!.date)} and closes ${formatDeadline(c.deadline)}.`);
  return pass(`Open until ${formatDeadline(c.deadline)}.`);
}

/** Moves a date by whole years. */
function addYears(date: Date, years: number) {
  const copy = new Date(date);
  copy.setUTCFullYear(copy.getUTCFullYear() + years);
  return copy;
}

/**
 * We ask for an age, not a birthday, so on another day the student could be
 * one of two ages. This returns the youngest and oldest they could be.
 */
export function possibleAges(ageToday: number, today: Date, on: Date): [number, number] {
  const start = Date.parse(today.toISOString().slice(0, 10));
  const target = Date.parse(on.toISOString().slice(0, 10));
  const step = target >= start ? 1 : -1;
  let years = 0;
  while (step * (target - addYears(new Date(start), years + step).getTime()) >= 0) years += step;
  const exact = addYears(new Date(start), years).getTime() === target;
  const near = ageToday + years;
  if (exact) return [near, near];
  return step === 1 ? [near, near + 1] : [near - 1, near];
}

function describeAges(min: number | null, max: number | null) {
  if (min !== null && max !== null) return `ages ${min} to ${max}`;
  if (min !== null) return `ages ${min} and up`;
  return `ages ${max} and under`;
}

function checkAge(rule: Rules["age"], c: Competition, a: Answers, now: Date): Outcome {
  if (!rule.known) return unknown(rule.note);
  const { max, asOf } = rule;
  const min = rule.minByCountry?.[a.country] ?? rule.min;
  if (min === null && max === null) return pass("No age limit is listed.");
  if (rule.notIn?.includes(a.country)) return pass("The age limit doesn't apply in your country.");

  let youngest: number;
  let oldest: number;
  if (asOf) {
    [youngest, oldest] = possibleAges(a.age, now, new Date(`${asOf}T00:00:00Z`));
  } else {
    // The page doesn't say which day counts, so cover every day from now to the deadline.
    const window = deadlineWindow(c.deadline);
    youngest = a.age;
    oldest = window ? possibleAges(a.age, now, new Date(window.latest))[1] : a.age + 1;
  }

  const fits = (age: number) => (min === null || age >= min) && (max === null || age <= max);
  const ages = Array.from({ length: oldest - youngest + 1 }, (_, i) => youngest + i);
  const range = describeAges(min, max);
  if (ages.every(fits)) return pass(`Your age fits. It's for ${range}.`);
  if (!ages.some(fits)) return fail(`It's for ${range}${asOf ? ` on ${formatDate(asOf)}` : ""}.`);
  return unknown(
    asOf
      ? `It's for ${range} on ${formatDate(asOf)}. Check how old you are on that day.`
      : `It's for ${range}, and a birthday before the deadline could change that. Ask which day counts.`,
  );
}

function checkGrade(rule: Rules["grade"], a: Answers): Outcome {
  if (!rule.known) return unknown(rule.note);
  if (rule.allowed === "any") return pass("No grade limit is listed.");
  const names = GRADES.filter((g) => rule.allowed.includes(g.id)).map((g) => g.label);
  const list = names.length > 2 ? `${names[0]} to ${names.at(-1)}` : names.join(" or ");
  // Only say "X to Y" when there's no gap in the middle.
  const positions = GRADES.flatMap((g, i) => (rule.allowed.includes(g.id) ? [i] : []));
  const noGaps = positions.at(-1)! - positions[0] === positions.length - 1;
  const text = noGaps ? list : names.join(", ");
  if (a.grade === "unsure") return unknown(`It's for ${text}. Check which US grade matches yours.`);
  return rule.allowed.includes(a.grade)
    ? pass(`Your grade fits. It's for ${text}.`)
    : fail(`It's for ${text}.`);
}

export function countryName(code: string) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

function checkCountry(rule: Rules["country"], a: Answers): Outcome {
  if (!rule.known) return unknown(rule.note);
  const name = countryName(a.country);
  if (rule.except.includes(a.country)) return fail(`It isn't open to your country (${name}).`);
  if (rule.unsure?.includes(a.country))
    return unknown(`The rules don't clearly say if your country or territory (${name}) counts. Ask them.`);
  if (rule.allowed === "any") return pass("It's open to students in your country.");
  if (rule.allowed.includes(a.country)) return pass(`It's open to your country (${name}).`);
  return fail(`It's only open to these countries: ${rule.allowed.map(countryName).join(", ")}.`);
}

function checkTeam(rule: Rules["team"], a: Answers): Outcome {
  if (!rule.known) return unknown(rule.note);
  const { min, max } = rule;
  if (a.teamSize < min) return fail(`You need at least ${min} people. You said ${a.teamSize}.`);
  if (max !== null && a.teamSize > max)
    return fail(
      max === 1
        ? "It's for solo entries only."
        : `Teams can have up to ${max} people. You said ${a.teamSize}.`,
    );
  if (rule.unsureAbove !== undefined && a.teamSize > rule.unsureAbove)
    return unknown("The page only talks about one person entering. Ask if a team can.");
  return pass(a.teamSize === 1 ? "You can enter solo." : `A team of ${a.teamSize} is fine.`);
}

function checkReuse(c: Competition, a: Answers): Outcome {
  const rule = c.rules.reuse;
  if (c.needs === "apply" || !rule) return pass("You don't need a project you've already made.");
  if (c.needs === "make") {
    // Anyone can make something new for these, so old work can only help.
    const oldWorkFits =
      a.hasProject &&
      rule.known &&
      rule.existingProject === "yes" &&
      (a.enteredBefore === "no" || rule.enteredBefore === "yes");
    return pass(
      oldWorkFits
        ? "You can make something new, or use old work that fits the theme."
        : "You can make something new for it.",
    );
  }
  if (!a.hasProject) return unknown("This one needs a project you've made. Add yours to check it.");
  if (!rule.known) return unknown(rule.note);
  if (rule.existingProject === "no") return fail("It only takes projects made during the event.");
  if (rule.enteredBefore === "no" && a.enteredBefore === "yes")
    return fail("It doesn't take projects that were entered somewhere else.");
  if (rule.existingProject === "unknown")
    return unknown("We couldn't confirm that it takes projects you already made.");
  if (a.enteredBefore === "no") return pass("You can enter a project you already made.");
  if (rule.enteredBefore === "yes") return pass("It takes projects that were entered somewhere else.");
  if (rule.enteredBefore === "no")
    return unknown("It doesn't take projects that were entered somewhere else. Find out if yours was.");
  return unknown("We couldn't confirm that it takes projects entered somewhere else.");
}

/** For teams, one person's answers can't prove that everyone fits. */
function forWholeTeam(outcome: Outcome, hasLimit: boolean, a: Answers): Outcome {
  if (a.teamSize === 1 || !hasLimit || outcome.result !== "pass" || a.teammatesMatch === "yes")
    return outcome;
  return unknown(`${outcome.message} Check that every teammate fits too.`);
}

function checkFreshness(c: Competition, now: Date): Outcome {
  const days = Math.floor((now.getTime() - Date.parse(`${c.lastChecked}T00:00:00Z`)) / DAY);
  if (days > STALE_AFTER_DAYS)
    return unknown(`We last read these rules ${days} days ago. They may have changed.`);
  return pass(`We read these rules on ${formatDate(c.lastChecked)}.`);
}

/** The contest's own questions. No answer yet means unknown, so it can't turn into "You can enter". */
function checkConditions(c: Competition, a: Answers, confirmed: Confirmed): Check[] {
  return (
    c.conditions
      // Questions about "it" make no sense until there's a project to ask about.
      .filter(() => c.needs !== "project" || a.hasProject)
      .filter((q) => !q.onlyIfEnteredBefore || (a.hasProject && a.enteredBefore !== "no"))
      .map((q) => {
        const said = confirmed[`${c.id}.${q.id}`];
        const outcome =
          said === "yes"
            ? pass("You said yes.")
            : said === "no"
              ? fail("You said no.")
              : unknown("Only you can answer this.");
        return {
          id: q.id,
          rule: "condition",
          label: q.ask,
          question: { ask: q.ask, quote: q.quote },
          ...outcome,
        };
      })
  );
}

export function judge(c: Competition, answers: Answers, now: Date, confirmed: Confirmed = {}): Verdict {
  // Team answers are about the student's project. For anything else, they'd enter by themselves.
  const a = c.needs === "project" && answers.hasProject ? answers : { ...answers, teamSize: 1 };
  const { age, grade, country, team } = c.rules;
  const ageLimited = age.known && (age.min !== null || age.max !== null);
  const gradeLimited = grade.known && grade.allowed !== "any";
  const countryLimited = country.known && (country.allowed !== "any" || country.except.length > 0);

  const basics: Omit<Check, "id">[] = [
    { rule: "deadline", label: "Deadline", ...checkDeadline(c, now) },
    { rule: "age", label: "Age", ...forWholeTeam(checkAge(age, c, a, now), ageLimited, a) },
    { rule: "grade", label: "Grade", ...forWholeTeam(checkGrade(grade, a), gradeLimited, a) },
    { rule: "country", label: "Country", ...forWholeTeam(checkCountry(country, a), countryLimited, a) },
    { rule: "team", label: "Team size", ...checkTeam(team, a) },
    { rule: "reuse", label: "Your work", ...checkReuse(c, a) },
    { rule: "freshness", label: "Last checked", ...checkFreshness(c, now) },
  ];
  const checks: Check[] = [...basics.map((k) => ({ id: k.rule, ...k })), ...checkConditions(c, a, confirmed)];

  const status = checks.some((k) => k.result === "fail")
    ? "no"
    : checks.some((k) => k.result === "unknown")
      ? "check"
      : "enter";

  return { status, closingSoon: status !== "no" && deadlineState(c.deadline, now).closingSoon, checks };
}

/**
 * True when nothing rules the student out except time, and there's still a chance ahead:
 * they're too young or in too low a grade, or it has closed and they'd still fit next year.
 */
export function worthWaitingFor(c: Competition, a: Answers, verdict: Verdict) {
  const { age, grade } = c.rules;
  const failed = verdict.checks.filter((k) => k.result === "fail").map((k) => k.rule);
  if (failed.length === 0 || failed.some((r) => !["deadline", "age", "grade"].includes(r))) return false;

  const minAge = age.known ? (age.minByCountry?.[a.country] ?? age.min) : null;
  if (failed.includes("age") && (minAge === null || a.age >= minAge)) return false;
  if (failed.includes("deadline") && age.known && age.max !== null && a.age + 1 > age.max) return false;

  // "none" isn't a step after college, so it can't count as a later grade.
  const steps = GRADES.map((g) => g.id).filter((g) => g !== "none");
  const mine = steps.findIndex((g) => g === a.grade);
  const limited = grade.known && grade.allowed !== "any" ? grade.allowed : null;
  if (!limited) return true;
  return mine >= 0 && steps.slice(mine + 1).some((g) => limited.includes(g));
}

/** The most useful official quote to show: the first rule that fails or isn't settled. */
export function pickQuote(c: Competition, verdict: Verdict | null): string | null {
  const quoteFor = (rule: "deadline" | keyof Rules) => {
    if (rule === "deadline") return c.deadline.quote;
    const r = c.rules[rule];
    return r?.known ? r.quote : null;
  };
  const checks = verdict?.checks ?? [];
  for (const k of [
    ...checks.filter((k) => k.result === "fail"),
    ...checks.filter((k) => k.result === "unknown"),
  ]) {
    if (k.rule === "freshness") continue;
    const found = k.rule === "condition" ? k.question!.quote : quoteFor(k.rule);
    if (found) return found;
  }
  for (const rule of ["reuse", "age", "grade", "country", "team", "deadline"] as const) {
    const found = quoteFor(rule);
    if (found) return found;
  }
  return null;
}
