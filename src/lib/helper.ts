import { deadlineState, deadlineWindow, formatDeadline, notOpenYet, formatDate } from "./deadline";
import { judge } from "./eligibility";
import { rankByKeywords } from "./ranking";
import type { Competition } from "./schema";
import type { Answers, Confirmed } from "./types";

/** What the owl says, plus links to the pages it's talking about. */
export type Reply = { text: string; links: { href: string; label: string }[] };

/** Everything the owl can look up. It all stays in the browser. */
export type Known = {
  competitions: Competition[];
  answers: Answers | null;
  confirmed: Confirmed;
  now: Date;
  aiOn: boolean;
};

export const MAX_QUESTION = 300;
export const STARTERS = [
  "What closes next?",
  "What can I enter?",
  "What does “Check first” mean?",
  "Who sees what I type?",
];

const link = (c: Competition) => ({ href: `/browse/${c.id}`, label: c.name });

/** Words too common to tell one contest from another. */
const COMMON = new Set(
  "2027 student students national challenge competition contest award awards prize scholarship youth young project projects online community environmental the for and institute foundation agency protection education rights bill heroes entrepreneur".split(
    " ",
  ),
);
const split = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Contests the question names, using only words that belong to a single contest. */
export function namedIn(question: string, competitions: Competition[]) {
  const asked = new Set(split(question));
  const wordsOf = competitions.map((c) => new Set(split(`${c.name} ${c.organizer}`)));
  return competitions.filter((_, i) =>
    [...wordsOf[i]].some(
      (w) =>
        w.length > 3 &&
        !COMMON.has(w) &&
        asked.has(w) &&
        wordsOf.filter((other) => other.has(w)).length === 1,
    ),
  );
}

/** Questions about whether someone can enter always go to plain code, never to AI. */
export const asksIfTheyCanEnter = (question: string) =>
  /\b(can|could|may|am|are|do|does|is)\b.*\b(enter|apply|join|eligible|qualify|allowed|too (old|young))\b/i.test(
    question,
  );

function canEnter(picked: Competition[], k: Known): Reply {
  if (!k.answers)
    return {
      text: "Tell me what you're into and answer a few quick questions first. Then I can check the rules for you.",
      links: [{ href: "/", label: "Pick my interests" }],
    };
  const judged = picked.map((c) => ({ c, status: judge(c, k.answers!, k.now, k.confirmed).status }));
  if (judged.length === 1) {
    const [{ c, status }] = judged;
    const text = {
      enter: `Going by your answers, you can enter ${c.name}. Read the official page before you do.`,
      check: `Not sure yet. ${c.name} still has something to check. Its page shows what.`,
      no: `${c.name} isn't a match. Its page shows which rule doesn't fit.`,
    }[status];
    return { text, links: [link(c)] };
  }
  const enter = judged.filter((j) => j.status === "enter").map((j) => j.c);
  const check = judged.filter((j) => j.status === "check").length;
  return {
    text: enter.length
      ? `Going by your answers, you can enter ${enter.length === 1 ? "this one" : `these ${enter.length}`}. ${check} more ${check === 1 ? "needs" : "need"} a check first.`
      : check
        ? `Nothing is settled yet, but ${check} could still work. Answer the quick checks on their cards.`
        : "None of these fit right now. Your results say why for each one.",
    links: [...enter.map(link), { href: "/results", label: "My results" }],
  };
}

function closingNext(k: Known): Reply {
  const next = k.competitions
    .filter((c) => c.deadline.date && deadlineState(c.deadline, k.now).state !== "closed")
    .sort((a, b) => deadlineWindow(a.deadline)!.earliest - deadlineWindow(b.deadline)!.earliest)
    .slice(0, 3);
  if (next.length === 0) return { text: "No open contest has a confirmed deadline right now.", links: [] };
  const lines = next.map(
    (c) => `${c.name}: ${(c.deadline.label ?? "due").toLowerCase()} ${formatDate(c.deadline.date!)}`,
  );
  return { text: `These close next.\n${lines.join("\n")}`, links: next.map(link) };
}

function about(c: Competition, now: Date): Reply {
  const when = c.deadline.date
    ? `${c.deadline.label ?? "Deadline"}: ${formatDeadline(c.deadline)}.`
    : "We couldn't confirm the deadline.";
  const opens = c.opens && notOpenYet(c, now) ? ` It opens ${formatDate(c.opens.date)}.` : "";
  return { text: `${c.summary}\n${when}${opens}`, links: [link(c)] };
}

/** The owl's answers without AI. Every fact comes from the contest list or the student's own answers. */
export function answerFromSite(question: string, k: Known): Reply {
  const named = namedIn(question, k.competitions);
  const has = (pattern: RegExp) => pattern.test(question);

  if (has(/check first|quick check|mark(s)? mean/i))
    return {
      text: "“Check first” means at least one rule isn't settled. Answer the quick checks on the card, or read what it says to find out. Once every rule fits, it turns into “You can enter”.",
      links: [{ href: "/results", label: "My results" }],
    };
  if (has(/privacy|private|who sees|what i type|my (data|info)|store|safe/i))
    return {
      text: k.aiOn
        ? "Your answers and saved list stay in this browser. Your project description and the questions you type here go to Claude, an AI service by Anthropic, only while the AI boxes are checked."
        : "Nobody at Encore. What you type stays in this browser, and AI is off right now.",
      links: [{ href: "/how-it-works", label: "How it works and privacy" }],
    };
  if (asksIfTheyCanEnter(question)) return canEnter(named.length ? named : k.competitions, k);
  if (named.length === 1) return about(named[0], k.now);
  if (named.length > 1) return { text: "Did you mean one of these?", links: named.map(link) };
  if (has(/clos|deadline|due|soon|next/i)) return closingNext(k);
  if (has(/how (do|does|to)|start|begin|help|work/i))
    return {
      text: "Pick what you're into, answer a few quick questions, and you'll see which scholarships and contests fit. Save the ones you like to get a to-do list.",
      links: [{ href: "/", label: "Pick my interests" }],
    };

  const topics = rankByKeywords(question, k.competitions)
    .filter((f) => f.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((f) => link(k.competitions.find((c) => c.id === f.id)!));
  if (topics.length) return { text: "These match what you typed. Open one to see its rules.", links: topics };
  return {
    text: "I don't know that one. Try a contest's name, a topic like “film” or “robot”, or one of the questions below.",
    links: [{ href: "/browse", label: "Browse everything" }],
  };
}

/** AI is told not to say who can enter or who will win. This throws the answer away if it does. */
const OFF_LIMITS =
  /\b(eligib\w*|qualif\w*|you(['’]re| are| can|['’]ll| will)( \w+)? (enter|allowed|apply|win)|guarantee\w*)\b/i;

/** Turns AI output into a reply, or null if it can't be trusted. Made-up contests are dropped. */
export function cleanAiReply(ai: { text: string; ids: string[] }, competitions: Competition[]): Reply | null {
  const text = ai.text.trim();
  if (!text || text.length > 700 || OFF_LIMITS.test(text) || /https?:|www\./i.test(text)) return null;
  const links = [...new Set(ai.ids)].flatMap((id) => competitions.find((c) => c.id === id) ?? []);
  return { text, links: links.slice(0, 3).map(link) };
}
