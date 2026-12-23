import { z } from "zod";
import { GRADES, INTERESTS, KINDS, NEEDS } from "./types";

/**
 * The shape of one entry in src/data/competitions.json, and the checks that
 * stop a badly researched entry from reaching the site.
 */

const interestIds = INTERESTS.map((i) => i.id) as [string, ...string[]];
const kinds = Object.keys(KINDS) as [keyof typeof KINDS, ...(keyof typeof KINDS)[]];
const needs = Object.keys(NEEDS) as [keyof typeof NEEDS, ...(keyof typeof NEEDS)[]];
const gradeIds = GRADES.map((g) => g.id) as [string, ...string[]];

function isRealDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value.includes("/") || value === "UTC";
  } catch {
    return false;
  }
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the form 2027-01-31")
  .refine(isRealDate, "That date does not exist");

/** The exact words from the official page. */
const quote = z.string().trim().min(8, "Copy the rule's exact words").max(300, "Keep the quote short");

/** Only needed when the quote is on a different page from officialUrl. */
const url = z.url({ protocol: /^https$/ }).optional();

/** Used for any rule the official page doesn't settle. */
const unknownRule = z.strictObject({ known: z.literal(false), note: z.string().trim().min(5) });

const ageRule = z.strictObject({
  known: z.literal(true),
  quote,
  url,
  /** null for both means the page lists no age limit. */
  min: z.number().int().nullable(),
  max: z.number().int().nullable(),
  /** A different lowest age in some countries. */
  minByCountry: z.record(z.string().regex(/^[A-Z]{2}$/), z.number().int()).optional(),
  /** Countries where the age limit doesn't apply. */
  notIn: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
  /** The day your age is measured. null means the official page doesn't say. */
  asOf: isoDate.nullable(),
});

const gradeRule = z.strictObject({
  known: z.literal(true),
  quote,
  url,
  allowed: z.union([z.literal("any"), z.array(z.enum(gradeIds)).min(1)]),
});

const countryRule = z.strictObject({
  known: z.literal(true),
  quote,
  url,
  allowed: z.union([z.literal("any"), z.array(z.string().regex(/^[A-Z]{2}$/)).min(1)]),
  except: z.array(z.string().regex(/^[A-Z]{2}$/)),
  /** Places the rule doesn't clearly cover, such as US territories. */
  unsure: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
});

const teamRule = z.strictObject({
  known: z.literal(true),
  quote,
  url,
  min: z.number().int().min(1),
  max: z.number().int().min(1).nullable(),
  /** Teams bigger than this aren't clearly allowed or banned. */
  unsureAbove: z.number().int().min(1).optional(),
});

const reuseRule = z.strictObject({
  known: z.literal(true),
  quote,
  url,
  /** Can you enter something you had already made? */
  existingProject: z.enum(["yes", "no", "unknown"]),
  /** Can you enter something that was already in another competition? */
  enteredBefore: z.enum(["yes", "no", "unknown"]),
});

/** A rule our questions page doesn't cover, so the card asks the student. "Yes" must mean it fits. */
const condition = z.strictObject({
  id: z.string().regex(/^[a-z-]+$/),
  ask: z.string().trim().min(10).endsWith("?"),
  quote,
  url,
  /** Only ask students who may have entered the project before. */
  onlyIfEnteredBefore: z.boolean().optional(),
});

const rule = <T extends z.ZodObject>(known: T) => z.discriminatedUnion("known", [known, unknownRule]);

export const competitionSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
    /** true for made-up entries that only exist to build the screens. */
    sample: z.boolean(),
    name: z.string().trim().min(3),
    organizer: z.string().trim().min(2),
    kind: z.enum(kinds),
    summary: z.string().trim().min(20),
    prize: z.string().trim().min(2).nullable(),
    topics: z
      .array(z.strictObject({ name: z.string().min(2), keywords: z.array(z.string().min(2)).min(1) }))
      .min(1),
    /** Which interests lead here. */
    interests: z.array(z.enum(interestIds)).min(1),
    needs: z.enum(needs),
    /** What you actually do to enter, in one plain sentence. */
    task: z.string().trim().min(10),
    officialUrl: z.url({ protocol: /^https$/, error: "An official https link is required" }),
    /** The day the official page was last read. */
    lastChecked: isoDate,
    deadline: z.strictObject({
      date: isoDate.nullable(),
      time: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, for example 23:59")
        .nullable(),
      timeZone: z.string().refine(isTimeZone, "Use a name like America/New_York").nullable(),
      quote: quote.nullable(),
      url,
      /** True when the page makes clear you can start any day. The quote has to show it. */
      rolling: z.literal(true).optional(),
      /** True when the page says it has closed but gives no date. */
      closed: z.literal(true).optional(),
      /** When it's likely to open again, for one that has closed or that's for older students. */
      next: z.string().min(10).optional(),
      /** What has to be done by then, if it isn't the full entry. */
      label: z.string().min(3).optional(),
      /** Any later step, in plain words. */
      then: z.string().min(10).optional(),
    }),
    /** The day entries open, if that's still ahead. */
    opens: z.strictObject({ date: isoDate, quote, url }).nullable(),
    conditions: z.array(condition),
    rules: z.strictObject({
      age: rule(ageRule),
      grade: rule(gradeRule),
      country: rule(countryRule),
      team: rule(teamRule),
      /** null when old work never comes into it, like an application or a brand new essay. */
      reuse: rule(reuseRule).nullable(),
    }),
  })
  .superRefine((entry, ctx) => {
    const fail = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    const host = URL.canParse(entry.officialUrl) ? new URL(entry.officialUrl).hostname : "";
    const isPlaceholder = /(^|\.)example\.(com|org|net)$|\.(test|invalid|example)$|^localhost$/.test(host);

    if (entry.sample) {
      // Fake entries have to look fake, so nobody mistakes one for a real contest.
      if (!isPlaceholder) fail(["officialUrl"], "A sample must link to example.com");
      if (!entry.name.startsWith("Sample:")) fail(["name"], 'A sample\'s name must start with "Sample:"');
    } else {
      if (isPlaceholder) fail(["officialUrl"], "A real entry needs its real official link");
      if (/sample|fake/i.test(entry.name)) fail(["name"], "A real entry can't be named like a sample");
      const quotes = Object.values(entry.rules).filter((r) => r?.known);
      if (quotes.length === 0) fail(["rules"], "A real entry needs at least one quoted rule");
    }

    if (entry.deadline.date && !entry.deadline.quote)
      fail(["deadline", "quote"], "Quote the words that give the deadline");

    if (entry.deadline.closed && (entry.deadline.date || entry.deadline.rolling || !entry.deadline.quote))
      fail(["deadline"], "Closed with no date needs a quote and can't have a date");
    if (entry.deadline.rolling && (entry.deadline.date || !entry.deadline.quote))
      fail(["deadline"], "No deadline needs a quote and can't have a date");

    if (entry.needs === "project" && !entry.rules.reuse)
      fail(["rules", "reuse"], "Say what the page says about projects you already made");

    const { age, team } = entry.rules;
    if (age.known && age.min !== null && age.max !== null && age.min > age.max)
      fail(["rules", "age"], "The lowest age is above the highest age");
    if (team.known && team.max !== null && team.min > team.max)
      fail(["rules", "team"], "The smallest team is above the largest team");
  });

export type Competition = z.infer<typeof competitionSchema>;

/** Checks the whole file. Returns readable problems, or an empty list when it's fine. */
export function findDataProblems(data: unknown, now: Date): string[] {
  if (!Array.isArray(data)) return ["The file must hold a list of competitions."];
  const problems: string[] = [];
  const seen = new Set<string>();
  // Tomorrow in UTC, because "today" may already have started in another time zone.
  const latestCheck = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  data.forEach((entry, index) => {
    const name = typeof entry?.id === "string" ? entry.id : `entry ${index + 1}`;
    const result = competitionSchema.safeParse(entry);
    if (!result.success) {
      for (const issue of result.error.issues)
        problems.push(`${name}: ${issue.path.join(".") || "entry"}: ${issue.message}`);
      return;
    }
    if (seen.has(name)) problems.push(`${name}: this id is used twice`);
    seen.add(name);
    if (result.data.lastChecked > latestCheck) problems.push(`${name}: lastChecked is in the future`);
  });
  return problems;
}
