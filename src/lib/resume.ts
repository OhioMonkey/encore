import type { Competition } from "./schema";
import { GRADES, type Grade, type Interest } from "./types";

/**
 * Reads the words of a resume with plain code, in the browser. No AI, and nothing is sent anywhere.
 * It never decides who can enter: it only suggests, and the student can fix what it got wrong.
 */

/** The parts of a strong resume, and an easy first step for each one that's empty. */
export const AREAS = [
  { id: "leadership", label: "Leadership", tip: "Run one event for a club you're already in." },
  {
    id: "service",
    label: "Helping others",
    tip: "Pick one cause and keep showing up. Write down your hours.",
  },
  {
    id: "work",
    label: "Work and internships",
    tip: "Part-time jobs, babysitting and helping a family business count too.",
  },
  { id: "awards", label: "Awards", tip: "You can't win what you don't enter. Start with one." },
  { id: "projects", label: "Projects", tip: "Make something small and finish it." },
  {
    id: "skills",
    label: "Skills and certificates",
    tip: "A free course with a certificate is a quick way to start.",
  },
] as const;

export type Area = (typeof AREAS)[number]["id"];
export type Win = { area: Area; text: string };

const MAX_PER_AREA = 8;

/** Section titles, matched against a whole short line. "skip" means don't collect from it. */
const SECTIONS: [RegExp, Area | "skip"][] = [
  [
    /^(honou?rs?|awards?|achievements?|accomplishments|scholarships|honou?rs?[\s-]*(and|&)?[\s-]*awards?)( (and|&) .+)?$/,
    "awards",
  ],
  [
    /^(community service|service|community involvement|volunteer(ing)?)( (work|experience))?( (and|&) .+)?$/,
    "service",
  ],
  [
    /^(leadership|activities|extra-?curriculars?|clubs|involvement|organizations)( (experience|activities|roles))?( (and|&) .+)?$/,
    "leadership",
  ],
  [
    /^(work |professional |relevant |research )?(experience|employment|work history|internships?|jobs)( history)?( (and|&) .+)?$/,
    "work",
  ],
  [
    /^(personal |academic |selected |school )?(projects|publications|portfolio|research)( (and|&) .+)?$/,
    "projects",
  ],
  [
    /^(top |technical |computer )?(skills|certifications?|certificates|licenses|languages|courses|training)( (and|&) .+)?$/,
    "skills",
  ],
  [
    /^(education|contact( information| info)?|summary|profile|objective|about( me)?|references|interests|hobbies)$/,
    "skip",
  ],
];

/** Words that say more than the section they're in. The first match wins. */
const SIGNS: [RegExp, Area][] = [
  [
    /\b(award(ed)?|winner|won|1st|2nd|3rd|first place|second place|third place|finalist|honou?r roll|dean's list|valedictorian|salutatorian|national merit|medal(ist)?|scholarship recipient|eagle scout|ap scholar)\b/i,
    "awards",
  ],
  [
    /\b(volunteer(ed|ing)?|community service|food (bank|drive|pantry)|service hours|fundrais\w+|donat\w+|nonprofit|mission trip)\b/i,
    "service",
  ],
  [
    /\b(president|vice president|captain|founder|founded|co-?founder|chair|treasurer|secretary|team lead(er)?|editor-in-chief|drum major|student council|organized)\b/i,
    "leadership",
  ],
  [
    /\b(intern(ship)?|cashier|barista|lifeguard|babysitt\w+|part-time|employee|research assistant|shift)\b/i,
    "work",
  ],
  [/\b(certified|certificate|certification)\b/i, "skills"],
];

/** Anything that could identify or reach the student. These lines are dropped. */
const PRIVATE =
  /\S+@\S+\.\w+|(\+?\d[\s().-]*){9,}\d|https?:|www\.|\b\S+\.(com|org|net|io|me|dev|edu)\b|linkedin|github\.com|\b\d+ [\w. ]+\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|blvd|way)\b\.?|\b[A-Z]{2} \d{5}\b|date of birth|\bdob\b/i;

const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
/** A line that's only dates, a page number or a length of time. */
const ONLY_DATES = new RegExp(
  `^(${MONTH}|spring|summer|fall|winter|present|current|now|page|of|to|years?|yrs?|months?|mos?|\\d+|[\\s()·|,./–—-])+$`,
  "i",
);

const clean = (line: string) =>
  line
    .replace(/^[\s•●▪◦‣·*○■–—-]+/u, "")
    .replace(/\s+/g, " ")
    .trim();

function sectionOf(line: string) {
  if (line.length > 48) return null;
  const title = line
    .toLowerCase()
    .replace(/[:.]+$/, "")
    .trim();
  return SECTIONS.find(([pattern]) => pattern.test(title))?.[1] ?? null;
}

/** Puts back together lines that a PDF broke in the middle of a sentence. */
function joinWrapped(raw: string[]) {
  const lines: string[] = [];
  for (const line of raw) {
    const text = clean(line);
    if (!text) continue;
    const last = lines.at(-1);
    if (
      last &&
      !PRIVATE.test(text) &&
      /^[a-z(&]/.test(text) &&
      !/^[\s]*[•●▪◦‣*○■-]/u.test(line) &&
      !sectionOf(last) &&
      !sectionOf(text)
    )
      lines[lines.length - 1] = `${last} ${text}`;
    else lines.push(text);
  }
  return lines;
}

export function findWins(text: string): Win[] {
  const wins: Win[] = [];
  let section: Area | "skip" = "skip";
  for (const line of joinWrapped(text.split(/\r?\n/))) {
    const title = sectionOf(line);
    if (title) {
      section = title;
      continue;
    }
    if (line.length < 4 || PRIVATE.test(line) || ONLY_DATES.test(line)) continue;
    const area = SIGNS.find(([pattern]) => pattern.test(line))?.[1] ?? (section === "skip" ? null : section);
    if (area) wins.push({ area, text: shorten(line) });
  }
  return addWins([], wins);
}

const shorten = (text: string) => (text.length <= 160 ? text : `${text.slice(0, 157).trimEnd()}…`);

/** Adds new ones without repeats, and stops before any part gets too long. */
export function addWins(before: Win[], more: Win[]): Win[] {
  const all = [...before];
  for (const win of more) {
    if (all.some((w) => w.text.toLowerCase() === win.text.toLowerCase())) continue;
    if (all.filter((w) => w.area === win.area).length >= MAX_PER_AREA) continue;
    all.push(win);
  }
  return all;
}

/** Where a line the student types belongs. */
export const areaFor = (text: string): Area => SIGNS.find(([p]) => p.test(text))?.[1] ?? "projects";

const CLUES: [Interest, RegExp][] = [
  [
    "coding",
    /\b(python|java(script)?|typescript|c\+\+|html|css|coding|programm(ing|er)|software|web(site)? develop\w*|robotics|hackathon|app|computer science|github|cybersecurity)\b/i,
  ],
  [
    "science",
    /\b(science|biology|chemistry|physics|laboratory|lab|research|engineering|robotics|stem|medical|hospital)\b/i,
  ],
  ["math", /\b(math|mathematics|mathletes|calculus|statistics|amc|mathcounts)\b/i],
  ["nature", /\b(environment(al)?|climate|recycling|sustainability|garden(ing)?|conservation|wildlife)\b/i],
  [
    "art",
    /\b(art|music|band|orchestra|choir|theat(er|re)|painting|drawing|photography|dance|graphic design)\b/i,
  ],
  ["writing", /\b(writing|writer|newspaper|journalism|poetry|essay|editor|yearbook|blog)\b/i],
  ["film", /\b(film|video (editing|production)|videography|documentary|youtube)\b/i],
  ["civics", /\b(debate|model un|mock trial|government|politics|history|student council|civics|speech)\b/i],
  ["business", /\b(business|deca|fbla|entrepreneur\w*|startup|marketing|sales|founder|finance|investing)\b/i],
  [
    "helping",
    /\b(volunteer\w*|community service|tutor\w*|nonprofit|food bank|mentor\w*|key club|fundrais\w+)\b/i,
  ],
];

/** Everyone gets "Money for college", because a resume can't show that. */
export function guessInterests(text: string): Interest[] {
  return [...CLUES.filter(([, clue]) => clue.test(text)).map(([id]) => id), "college"];
}

/** Uses a graduation year to fill in the grade. The student still sees it and can change it. */
export function guessGrade(text: string, now: Date): Grade | null {
  if (!/high school|\bclass of\b/i.test(text)) return null;
  // On a college student's resume, one year could belong to either school.
  if (/\b(university|college of|bachelor|b\.?s\.?c?\.? in|sophomore at)\b/i.test(text)) return null;
  const found = [
    ...text.matchAll(/(?:class of|graduat\w*(?: date)?:?(?: in)?(?: [a-z]+\.?)?) *,? *(20\d\d)/gi),
  ];
  const years = new Set(found.map((m) => Number(m[1])));
  if (years.size !== 1) return null;
  const schoolYearEnds = now.getUTCFullYear() + (now.getUTCMonth() >= 6 ? 1 : 0);
  const grade = String(12 - ([...years][0] - schoolYearEnds));
  return Number(grade) <= 12 ? (GRADES.find((g) => g.id === grade)?.id ?? null) : null;
}

/** Which empty parts of a resume something on the list would fill. */
export function builds(c: Competition): Area[] {
  const areas = new Set<Area>();
  const helps = c.interests.includes("helping");
  if (c.kind === "internship") areas.add("work");
  if (c.kind === "competition" || c.kind === "scholarship") areas.add("awards");
  if (c.kind === "badge" && !helps) areas.add("skills");
  if (helps && (c.kind === "grant" || c.kind === "badge" || c.kind === "program")) areas.add("service");
  if (c.kind === "grant" || c.kind === "accelerator" || (c.kind === "program" && helps))
    areas.add("leadership");
  if (c.kind === "grant" || c.kind === "accelerator" || c.needs === "make") areas.add("projects");
  return [...areas];
}
