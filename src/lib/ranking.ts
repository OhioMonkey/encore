import type { Competition } from "./schema";
import { INTERESTS, type Interest } from "./types";

/** How well a project suits a contest's theme. This never affects who can enter. */
export type Fit = { id: string; score: number; reason: string };

export const MAX_DESCRIPTION = 2000;

const words = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

/** True when the text has the keyword as a whole word, or its simple plural. */
function mentions(text: string, keyword: string) {
  const k = words(keyword).trim();
  return text.includes(` ${k} `) || text.includes(` ${k}s `);
}

const listWords = new Intl.ListFormat("en", { type: "conjunction" });

/** Ranking without AI: count which of a contest's topics the description mentions. */
export function rankByKeywords(description: string, competitions: Competition[]): Fit[] {
  const text = words(description);
  return competitions.map((c) => {
    const topics = c.topics
      .map((t) => ({ name: t.name, found: t.keywords.filter((k) => mentions(text, k)) }))
      .filter((t) => t.found.length > 0);
    const found = [...new Set(topics.flatMap((t) => t.found))];
    if (found.length === 0)
      return {
        id: c.id,
        score: 0,
        reason: "We didn't spot a clear link to your project. Read the theme before you decide.",
      };
    const coverage = topics.length / c.topics.length;
    const depth = Math.min(found.length, 4) / 4;
    return {
      id: c.id,
      score: Math.round(100 * (0.6 * coverage + 0.4 * depth)),
      reason: `You mentioned ${listWords.format(found.slice(0, 3).map((w) => `“${w}”`))}. This one is about ${listWords.format(topics.map((t) => t.name))}.`,
    };
  });
}

/** Ranking by what the student picked. A contest with none of their interests scores 0. */
export function rankByInterests(picked: Interest[], competitions: Competition[]): Fit[] {
  return competitions.map((c) => {
    const shared = INTERESTS.filter((i) => picked.includes(i.id) && c.interests.includes(i.id));
    if (shared.length === 0) return { id: c.id, score: 0, reason: "It isn't one of your interests." };
    return {
      id: c.id,
      score: Math.round(50 + 50 * (shared.length / c.interests.length)),
      reason: `You picked ${listWords.format(shared.map((i) => i.label.toLowerCase()))}.`,
    };
  });
}

/** Blends the interest scores with the project scores, when there's a project. */
export function combineFits(interests: Fit[], project: Fit[] | null): Fit[] {
  if (!project) return interests;
  const byId = new Map(project.map((f) => [f.id, f]));
  return interests.map((i) => {
    const p = byId.get(i.id);
    if (!p || p.score === 0) return i;
    return {
      id: i.id,
      score: Math.round(i.score ? 0.6 * i.score + 0.4 * p.score : p.score / 2),
      reason: i.score ? `${i.reason} ${p.reason}` : p.reason,
    };
  });
}

/** The AI is told not to talk about who can enter or who will win. This is the backstop. */
const OFF_LIMITS =
  /\b(eligib\w*|qualif\w*|you can enter|allowed to enter|win|wins|winner|winning|guarantee\w*|deadline|age|grade)\b/i;

/** Keeps only usable AI answers, and fills any gaps with keyword results. */
export function mergeFits(ai: Fit[], fallback: Fit[]): Fit[] {
  const byId = new Map(ai.map((fit) => [fit.id, fit]));
  return fallback.map((backup) => {
    const fit = byId.get(backup.id);
    if (!fit || !Number.isFinite(fit.score)) return backup;
    const reason = fit.reason.trim();
    return {
      id: backup.id,
      score: Math.min(100, Math.max(0, Math.round(fit.score))),
      reason: reason && reason.length <= 240 && !OFF_LIMITS.test(reason) ? reason : backup.reason,
    };
  });
}

export function fitLabel(score: number) {
  if (score >= 60) return "Strong fit";
  if (score >= 25) return "Some fit";
  return "Loose fit";
}
