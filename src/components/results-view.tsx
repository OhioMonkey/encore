"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  confirmedStore,
  descriptionStore,
  interestsStore,
  useAnswers,
  useAiStore,
  useInBrowser,
  useNow,
} from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { deadlineWindow } from "@/lib/deadline";
import { countryName, judge, worthWaitingFor } from "@/lib/eligibility";
import { combineFits, rankByInterests, rankByKeywords, type Fit } from "@/lib/ranking";
import { GRADES, INTERESTS, KINDS, NEEDS, type Answers } from "@/lib/types";
import { CompareTray } from "./compare-tray";
import { FilterChips } from "./filter-chips";
import { MatchCard, SampleNotice } from "./match-card";
import { QuickRound } from "./quick-round";

/** Below this, a contest has nothing to do with what the student picked or made. */
const MIN_FIT = 15;

/** How many cards to show before "Show more". */
const FIRST = 8;

type Show = "all" | "enter" | "check" | "soon";
type AiState = { text: string; fits: Fit[] | null };

/** Remembers the last AI answer, so going back to this page doesn't ask again. */
let lastAi: AiState | null = null;

function useFits(description: string, aiOn: boolean) {
  const wantsAi = useAiStore.use() && aiOn && description.trim() !== "";
  const [ai, setAi] = useState<AiState | null>(lastAi);
  const picked = interestsStore.use();
  const hasProject = description.trim() !== "";
  const byInterests = useMemo(() => rankByInterests(picked, competitions), [picked]);
  const byKeywords = useMemo(
    () => combineFits(byInterests, hasProject ? rankByKeywords(description, competitions) : null),
    [byInterests, hasProject, description],
  );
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

  if (!hasProject) return { fits: byKeywords, note: "Sorted by what you picked." };
  if (!wantsAi)
    return { fits: byKeywords, note: "Sorted by what you picked and keywords in your description." };
  if (!ready) return { fits: byKeywords, note: "AI is reading your description. The order may change." };
  if (!ai.fits) return { fits: byKeywords, note: "AI ranking didn't work, so we matched keywords instead." };
  return {
    fits: combineFits(byInterests, ai.fits),
    note: "AI compared your project with each theme, which can change the order. It didn't decide who can enter.",
  };
}

export function ResultsView({ aiOn }: { aiOn: boolean }) {
  const answers = useAnswers();
  const interests = interestsStore.use();
  const description = descriptionStore.use();
  const now = useNow();
  if (!useInBrowser() || !now) return <p className="text-soft">Checking the rules…</p>;
  const hasProject = description.trim() !== "";
  const started = hasProject || interests.length > 0;
  // A project that was added later still needs its own questions answered.
  if (!answers || !started || (hasProject && !answers.hasProject))
    return (
      <div className="panel">
        <p>
          {started
            ? "A few quick questions are left before we can check the rules."
            : "There's nothing to show yet. Tell us what you're into and answer a few quick questions."}
        </p>
        <Link href={started ? "/questions" : "/"} className="btn btn-main mt-3">
          {started ? "Answer the questions" : "Pick my interests"}
        </Link>
      </div>
    );
  return <Matches answers={answers} description={description} aiOn={aiOn} now={now} />;
}

function Matches(p: { answers: Answers; description: string; aiOn: boolean; now: Date }) {
  const { answers, description, now } = p;
  const { fits, note } = useFits(description, p.aiOn);
  const confirmed = confirmedStore.use();
  const interests = interestsStore.use();
  const [show, setShow] = useState<Show>("all");
  const [kind, setKind] = useState("any");
  const [needs, setNeeds] = useState("any");
  const [sort, setSort] = useState("fit");
  const [limit, setLimit] = useState(FIRST);
  // Cards keep their places while you answer one, so it doesn't jump away from under your thumb.
  const [settled, setSettled] = useState(confirmed);
  const resort = () => {
    setSettled(confirmedStore.read());
    setLimit(FIRST);
  };

  const all = competitions.map((c) => ({
    c,
    verdict: judge(c, answers, now, confirmed),
    first: judge(c, answers, now, settled).status === "enter",
    fit: fits.find((f) => f.id === c.id)!,
  }));
  const possible = all.filter((m) => m.verdict.status !== "no");
  // Someone who picked "writing" shouldn't have to scroll past every math contest.
  const related = possible.filter((m) => m.fit.score >= MIN_FIT);
  const matches = related.length ? related : possible;
  const unrelated = related.length ? possible.filter((m) => m.fit.score < MIN_FIT) : [];
  const notNow = all.filter((m) => m.verdict.status === "no");
  // Closed for this year, or for older students: still worth knowing about.
  const later = notNow.filter((m) => m.fit.score >= MIN_FIT && worthWaitingFor(m.c, answers, m.verdict));
  const others = notNow.filter((m) => !later.includes(m));
  const passes = {
    all: () => true,
    enter: (m) => m.verdict.status === "enter",
    check: (m) => m.verdict.status === "check",
    soon: (m) => m.verdict.closingSoon,
  } satisfies Record<Show, (m: (typeof all)[number]) => boolean>;

  /** Without a project, contests that need one go last. */
  const needsMissingProject = (m: (typeof all)[number]) => m.c.needs === "project" && !answers.hasProject;
  const closes = (m: (typeof all)[number]) => deadlineWindow(m.c.deadline)?.earliest ?? Infinity;
  const shown = matches
    .filter(
      (m) =>
        passes[show](m) && (kind === "any" || m.c.kind === kind) && (needs === "any" || m.c.needs === needs),
    )
    .sort((a, b) =>
      sort === "deadline"
        ? closes(a) - closes(b)
        : Number(needsMissingProject(a)) - Number(needsMissingProject(b)) ||
          Number(b.first) - Number(a.first) ||
          b.fit.score - a.fit.score,
    );

  const ready = matches.filter(passes.enter).length;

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
    ...(answers.hasProject
      ? [
          answers.teamSize === 1 ? "Solo project" : `Team of ${answers.teamSize}`,
          { yes: "Entered before", no: "Not entered before", unsure: "Past entries not sure" }[
            answers.enteredBefore
          ],
        ]
      : []),
  ];

  return (
    <>
      <h1>
        {ready > 0
          ? `You can go for ${ready} right now`
          : matches.length > 0
            ? `${matches.length} could fit you`
            : "Nothing fits right now"}
      </h1>
      <p className="mb-5 mt-2 text-soft">
        {[
          ...INTERESTS.filter((i) => interests.includes(i.id)).map((i) => i.label),
          ...(answers.hasProject ? ["Your project"] : []),
          ...facts,
        ].join(" · ")}{" "}
        <span className="whitespace-nowrap">
          <Link href="/" className="link inline-flex min-h-9 items-center text-ink">
            Edit interests
          </Link>{" "}
          <Link href="/questions" className="link ml-2 inline-flex min-h-9 items-center text-ink">
            Edit answers
          </Link>
        </span>
      </p>
      {all.some((m) => m.c.sample) && <SampleNotice />}
      <QuickRound matches={matches} onAnswer={resort} />

      <div role="group" aria-label="Show" className="no-print mb-3 flex flex-wrap gap-2">
        {chips
          .filter(([id]) => id === "all" || id === show || matches.some(passes[id]))
          .map(([id, text]) => (
            <button
              key={id}
              className="btn px-3"
              aria-pressed={show === id}
              onClick={() => {
                setShow(id);
                resort();
              }}
            >
              {text} ({matches.filter(passes[id]).length})
            </button>
          ))}
      </div>
      <details className="no-print mb-3">
        <summary className="flex min-h-11 items-center font-semibold">Filter and sort</summary>
        <div className="grid gap-3 pt-1 sm:grid-cols-3">
          <label className="text-sm font-semibold">
            Type
            <select className="input mt-1 font-normal" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="any">Everything</option>
              {Object.entries(KINDS).map(([id, k]) => (
                <option key={id} value={id}>
                  {k.many}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            What it takes
            <select
              className="input mt-1 font-normal"
              value={needs}
              onChange={(e) => setNeeds(e.target.value)}
            >
              <option value="any">Anything</option>
              {Object.entries(NEEDS).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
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
      </details>
      <FilterChips
        on={[
          ...(kind !== "any"
            ? [{ text: KINDS[kind as keyof typeof KINDS].many, off: () => setKind("any") }]
            : []),
          ...(needs !== "any"
            ? [{ text: NEEDS[needs as keyof typeof NEEDS], off: () => setNeeds("any") }]
            : []),
          ...(sort !== "fit" ? [{ text: "Closing first", off: () => setSort("fit") }] : []),
        ]}
        onClear={() => {
          setKind("any");
          setNeeds("any");
          setSort("fit");
        }}
      />
      <p role="status" id="results-count" tabIndex={-1} className="mb-4 text-soft">
        Showing {Math.min(limit, shown.length)} of {shown.length}. {note}
      </p>

      <h2 className="sr-only">Matches</h2>
      {shown.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.slice(0, limit).map((m) => (
            <li key={m.c.id} className="grid">
              <MatchCard c={m.c} verdict={m.verdict} fit={m.fit} />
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
                setNeeds("any");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {shown.length > limit && (
        <button className="btn mt-4 w-full" onClick={() => setLimit(limit + FIRST)}>
          Show {Math.min(FIRST, shown.length - limit)} more
        </button>
      )}

      {later.length > 0 && (
        <section aria-labelledby="later" className="card mt-6 p-4">
          <h2 id="later">Not yet, but plan for these</h2>
          <p className="mt-1 text-soft">
            They&apos;ve closed for now, or they&apos;re for students older than you.
          </p>
          <ul className="mt-3 grid gap-4">
            {later.map(({ c, verdict }) => (
              <li key={c.id}>
                <Link href={`/browse/${c.id}`} className="link">
                  {c.name}
                </Link>
                <span className="block text-soft">
                  {verdict.checks
                    .filter((k) => k.result === "fail")
                    .map((k) => k.message)
                    .join(" ")}{" "}
                  {c.deadline.next}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {unrelated.length > 0 && (
        <details className="card mt-6 p-4">
          <summary className="min-h-8 font-semibold">Outside your interests ({unrelated.length})</summary>
          <ul className="mt-3 grid gap-3">
            {unrelated.map(({ c }) => (
              <li key={c.id}>
                <Link href={`/browse/${c.id}`} className="link">
                  {c.name}
                </Link>
                <span className="block text-soft">{c.summary}</span>
              </li>
            ))}
          </ul>
        </details>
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
