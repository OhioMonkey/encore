/** Every grade a student can pick, in order. */
export const GRADES = [
  { id: "6", label: "6th grade" },
  { id: "7", label: "7th grade" },
  { id: "8", label: "8th grade" },
  { id: "9", label: "9th grade" },
  { id: "10", label: "10th grade" },
  { id: "11", label: "11th grade" },
  { id: "12", label: "12th grade" },
  { id: "college", label: "College or university" },
  { id: "none", label: "Not in school right now" },
] as const;

/** What a student can say they're into. Every one has at least one contest behind it. */
export const INTERESTS = [
  { id: "coding", label: "Coding and tech" },
  { id: "science", label: "Science and engineering" },
  { id: "math", label: "Math" },
  { id: "nature", label: "The environment" },
  { id: "art", label: "Art and music" },
  { id: "writing", label: "Writing" },
  { id: "film", label: "Film and video" },
  { id: "civics", label: "Government and history" },
  { id: "business", label: "Business" },
  { id: "helping", label: "Helping people" },
  { id: "college", label: "Money for college" },
] as const;

export type Interest = (typeof INTERESTS)[number]["id"];

/** The kinds of things on the list, in the order the filters show them. */
export const KINDS = {
  scholarship: { one: "Scholarship", many: "Scholarships" },
  grant: { one: "Grant", many: "Grants" },
  competition: { one: "Competition", many: "Competitions" },
  internship: { one: "Internship", many: "Internships and research" },
  program: { one: "Program", many: "Programs" },
  accelerator: { one: "Accelerator", many: "Accelerators" },
  badge: { one: "Badge or award", many: "Badges and awards" },
} as const;

/** What a contest asks of you. Only "project" needs something you've already done. */
export const NEEDS = {
  apply: "Just apply",
  make: "Make something for it",
  project: "Bring a project",
  do: "Do it any time",
} as const;

export type Grade = (typeof GRADES)[number]["id"];
export type YesNoUnsure = "yes" | "no" | "unsure";

/** What the student tells us on the questions page. */
export type Answers = {
  age: number;
  /** "unsure" is for students whose school doesn't use US grades. */
  grade: Grade | "unsure";
  /** Two-letter country code, for example "US". */
  country: string;
  /** Did they describe a project? The three answers below are about it. */
  hasProject: boolean;
  /** 1 means solo. */
  teamSize: number;
  /** Do all teammates share the student's age, grade and country? Ignored when solo. */
  teammatesMatch: YesNoUnsure;
  enteredBefore: YesNoUnsure;
};

/** One rule we checked can pass, fail, or be something we can't confirm. */
export type CheckResult = "pass" | "fail" | "unknown";

export type RuleName =
  "deadline" | "age" | "grade" | "country" | "team" | "reuse" | "condition" | "freshness";

export type Check = {
  /** Unique within one contest. */
  id: string;
  rule: RuleName;
  label: string;
  result: CheckResult;
  /** A plain sentence the student can read. */
  message: string;
  /** Set when the student can settle this with a yes or no. */
  question?: { ask: string; quote: string };
};

/** Yes/no answers to a contest's own questions, keyed "contest-id.question-id". */
export type Confirmed = Record<string, "yes" | "no">;

export type Status = "enter" | "check" | "no";

export type Verdict = {
  status: Status;
  closingSoon: boolean;
  checks: Check[];
};
