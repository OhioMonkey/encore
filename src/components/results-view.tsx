"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  answersStore,
  confirmedStore,
  descriptionStore,
  useAiStore,
  useInBrowser,
  useNow,
} from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { deadlineWindow } from "@/lib/deadline";
import { countryName, judge } from "@/lib/eligibility";
import { rankByKeywords, type Fit } from "@/lib/ranking";
import { GRADES, type Answers } from "@/lib/types";
import { CompareTray } from "./compare-tray";
import { MatchCard, SampleNotice } from "./match-card";

type Show = "all" | "enter" | "check" | "soon";
type AiState = { text: string; fits: Fit[] | null };

/** Remembers the last AI answer, so going back to this page doesn't ask again. */
let lastAi: AiState | null = null;

function useFits(description: string, aiOn: boolean) {
  const wantsAi = useAiStore.use() && aiOn && description.trim() !== "";
  const [ai, setAi] = useState<AiState | null>(lastAi);
  const byKeywords = useMemo(() => rankByKeywords(description, competitions), [description]);
  const ready = ai?.text === description;

  useEffect(() => {
    if (!wantsAi || lastAi?.text === description) return;
    const stop = new AbortController();
    fetch("/api/rank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
      signal: stop.signal,
    })
      .then(async (r) => (r.ok ? ((await r.json()) as { fits: Fit[] }).fits : null))
      .catch(() => null)
      .then((fits) => {
        if (stop.signal.aborted) return;
        // Remember only answers that worked, so a failed try can be repeated later.
        if (fits) lastAi = { text: description, fits };
        setAi({ text: description, fits });
      });
    return () => stop.abort();
  }, [wantsAi, description]);

  if (!wantsAi) return { fits: byKeywords, note: "Sorted by keywords in your description." };
  if (!ready) return { fits: byKeywords, note: "AI is reading your description. The order may change." };
  if (!ai.fits) return { fits: byKeywords, note: "AI ranking didn't work, so we matched keywords instead." };
  return {
    fits: ai.fits,
    note: "AI wrote the “why it fits” notes and set the order. It didn't decide who can enter.",
  };
}

export function ResultsView({ aiOn }: { aiOn: boolean }) {
  const answers = answersStore.use();
  const description = descriptionStore.use();
  const now = useNow();
  if (!useInBrowser() || !now) return <p className="text-soft">Checking the rules…</p>;
  if (!answers || !description.trim())
    return (
      <div className="panel">
        <p>There&apos;s nothing to show yet. Tell us about your project and answer a few quick questions.</p>
        <Link href={description.trim() ? "/questions" : "/"} className="btn btn-main mt-3">
          {description.trim() ? "Answer the questions" : "Describe my project"}
        </Link>
      </div>
    );
  return <Matches answers={answers} description={description} aiOn={aiOn} now={now} />;
}

function Matches(p: { answers: Answers; description: string; aiOn: boolean; now: Date }) {
  const { answers, description, now } = p;
  const { fits, note } = useFits(description, p.aiOn);
  const confirmed = confirmedStore.use();
  const [show, setShow] = useState<Show>("all");
  const [kind, setKind] = useState("any");
  const [sort, setSort] = useState("fit");

  const all = competitions.map((c) => ({
    c,
    verdict: judge(c, answers, now, confirmed),
    fit: fits.find((f) => f.id === c.id)!,
  }));
  const matches = all.filter((m) => m.verdict.status !== "no");
  const others = all.filter((m) => m.verdict.status === "no");
  const passes = {
    all: () => true,
    enter: (m) => m.verdict.status === "enter",
    check: (m) => m.verdict.status === "check",
    soon: (m) => m.verdict.closingSoon,
  } satisfies Record<Show, (m: (typeof all)[number]) => boolean>;

  const closes = (m: (typeof all)[number]) => deadlineWindow(m.c.deadline)?.earliest ?? Infinity;
  const shown = matches
    .filter((m) => passes[show](m) && (kind === "any" || m.c.kind === kind))
    .sort((a, b) =>
      sort === "deadline"
        ? closes(a) - closes(b)
        : Number(b.verdict.status === "enter") - Number(a.verdict.status === "enter") ||
          b.fit.score - a.fit.score,
    );

  const chips: [Show, string][] = [
    ["all", "All"],
    ["enter", "You can enter"],
    ["check", "Check first"],
    ["soon", "Closing soon"],
  ];
  const grade =
    answers.grade === "unsure" ? "Grade not sure" : GRADES.find((g) => g.id === answers.grade)?.label;
  const facts = [
    `Age ${answers.age}`,
    grade,
    countryName(answers.country),
    answers.teamSize === 1 ? "Solo" : `Team of ${answers.teamSize}`,
    { yes: "Entered before", no: "Not entered before", unsure: "Past entries not sure" }[
      answers.enteredBefore
    ],
  ];

  return (
    <>
      <div className="card mb-6 p-4">
        <p className="line-clamp-2">
          <span className="font-semibold">Your project:</span> {description}
        </p>
        <p className="mt-1 text-soft">{facts.join(" · ")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/" className="btn">
            Edit project
          </Link>
          <Link href="/questions" className="btn">
            Edit answers
          </Link>
        </div>
      </div>
      {all.some((m) => m.c.sample) && <SampleNotice />}

      <p className="mb-6">
        Answer the quick checks on a card and it turns into a yes or a no. Most take a few seconds.
      </p>

      <div className="no-print mb-3 flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {chips.map(([id, text]) => (
            <button key={id} className="btn" aria-pressed={show === id} onClick={() => setShow(id)}>
              {text} ({matches.filter(passes[id]).length})
            </button>
          ))}
        </div>
        <label className="text-sm font-semibold">
          Type
          <select className="input mt-1 font-normal" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="any">Everything</option>
            <option value="competition">Competitions</option>
            <option value="scholarship">Scholarships</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Sort by
          <select className="input mt-1 font-normal" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="fit">Best fit</option>
            <option value="deadline">Closing first</option>
          </select>
        </label>
      </div>
      <p role="status" id="results-count" tabIndex={-1} className="mb-4 text-soft">
        Showing {shown.length} of {matches.length}. {note}
      </p>

      <h2 className="sr-only">Matches</h2>
      {shown.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map((m) => (
            <li key={m.c.id} className="grid">
              <MatchCard {...m} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel">
          <p>
            {matches.length
              ? show === "enter"
                ? "Nothing here yet. Answer the quick checks on a card to settle it."
                : "Nothing fits those filters."
              : "None of these fit right now. The list below says why for each one."}
          </p>
          {matches.length > 0 && (
            <button
              className="btn mt-3"
              onClick={() => {
                setShow("all");
                setKind("any");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {others.length > 0 && (
        <details className="card mt-6 p-4" open={matches.length === 0}>
          <summary className="min-h-8 font-semibold">Not a match ({others.length})</summary>
          <ul className="mt-3 grid gap-3">
            {others.map(({ c, verdict }) => (
              <li key={c.id}>
                <Link href={`/browse/${c.id}`} className="link">
                  {c.name}
                </Link>
                <span className="block text-soft">
                  {verdict.checks
                    .filter((k) => k.result === "fail")
                    .map((k) => k.message)
                    .join(" ")}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <CompareTray />
    </>
  );
}
