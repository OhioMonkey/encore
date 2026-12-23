"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  answersStore,
  confirmedStore,
  descriptionStore,
  interestsStore,
  setRemember,
  useAnswers,
  useInBrowser,
  useNow,
  useRemember,
  winsStore,
} from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { COUNTRIES } from "@/lib/countries";
import { countryName, judge, worthWaitingFor } from "@/lib/eligibility";
import { combineFits, rankByInterests, rankByKeywords, type Fit } from "@/lib/ranking";
import { AREAS, builds, type Win } from "@/lib/resume";
import type { Competition } from "@/lib/schema";
import { GRADES, INTERESTS, KINDS, type Answers, type Grade, type Verdict } from "@/lib/types";
import { AddResume } from "./add-resume";
import { CompareTray } from "./compare-tray";
import { MatchCard } from "./match-card";
import { Field, readDraft, type Draft, type Errors } from "./questions-form";
import { QuickRound } from "./quick-round";
import { SchoolPicks } from "./school-picks";
import { toast } from "./toast";

type Match = { c: Competition; verdict: Verdict; fit: Fit };

/** The results, grouped by what they do for you. */
const GROUPS: { id: string; title: string; about: string; kinds: (keyof typeof KINDS)[] }[] = [
  { id: "money", title: "Get money", about: "Scholarships and grants", kinds: ["scholarship", "grant"] },
  {
    id: "experience",
    title: "Get experience",
    about: "Internships, programs and accelerators",
    kinds: ["internship", "program", "accelerator"],
  },
  {
    id: "stand-out",
    title: "Stand out",
    about: "Competitions, badges and awards",
    kinds: ["competition", "badge"],
  },
];

const STEP = 4;

export function ResumeView() {
  const wins = winsStore.use();
  const answers = useAnswers();
  const now = useNow();
  const [grade, setGrade] = useState<Grade | null>(null);
  if (!useInBrowser() || !now) return <p className="text-soft">Opening…</p>;

  if (wins.length === 0)
    return (
      <div className="mx-auto max-w-2xl">
        <h1>Start with your resume.</h1>
        <p className="mb-6 mt-3 text-lg text-soft">
          We&apos;ll find what you&apos;ve done, what you can apply for, and what to add next.
        </p>
        <AddResume onGrade={setGrade} />
      </div>
    );
  if (!answers)
    return (
      <div className="mx-auto max-w-2xl">
        <h1>Nice. Three quick questions.</h1>
        <p className="mb-6 mt-3 text-lg text-soft">
          Most rules are about age, grade and country, and a resume doesn&apos;t say.
        </p>
        <Basics grade={grade} />
        <h2 className="mb-3 mt-8">What we found</h2>
        <Wins wins={wins} />
      </div>
    );
  return <Page wins={wins} answers={answers} now={now} onGrade={setGrade} />;
}

function Page(p: { wins: Win[]; answers: Answers; now: Date; onGrade: (g: Grade) => void }) {
  const { wins, answers, now } = p;
  const interests = interestsStore.use();
  const confirmed = confirmedStore.use();
  // Cards keep their places while you answer one, like on the results page.
  const [settled, setSettled] = useState(confirmed);

  const fits = useMemo(() => {
    const words = wins.map((w) => w.text).join("\n");
    return combineFits(rankByInterests(interests, competitions), rankByKeywords(words, competitions));
  }, [wins, interests]);

  const all = competitions.map((c, i) => ({ c, verdict: judge(c, answers, now, confirmed), fit: fits[i] }));
  const first = new Set(
    competitions.filter((c) => judge(c, answers, now, settled).status === "enter").map((c) => c.id),
  );
  const last = (m: Match) => Number(m.c.needs === "project" && !answers.hasProject);
  const matches = all
    .filter((m) => m.verdict.status !== "no" && m.fit.score > 0)
    .sort(
      (a, b) =>
        last(a) - last(b) ||
        Number(first.has(b.c.id)) - Number(first.has(a.c.id)) ||
        b.fit.score - a.fit.score,
    );
  const later = all.filter((m) => m.verdict.status === "no" && worthWaitingFor(m.c, answers, m.verdict));
  const ready = matches.filter((m) => m.verdict.status === "enter").length;
  const thin = AREAS.filter((a) => !wins.some((w) => w.area === a.id));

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
        Age {answers.age} · {GRADES.find((g) => g.id === answers.grade)?.label ?? "Grade not sure"} ·{" "}
        {countryName(answers.country)}{" "}
        <button className="link min-h-9 text-ink" onClick={() => answersStore.clear()}>
          Edit
        </button>
      </p>

      <nav aria-label="On this page" className="no-print mb-6 flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="btn px-3">
            {g.title} ({matches.filter((m) => g.kinds.includes(m.c.kind)).length})
          </a>
        ))}
        <a href="#schools" className="btn px-3">
          Schools
        </a>
      </nav>

      <QuickRound matches={matches} onAnswer={() => setSettled(confirmedStore.read())} />

      <details className="card mb-6 px-4 py-2">
        <summary className="flex min-h-11 items-center font-semibold">
          What you&apos;ve done ({wins.length})
        </summary>
        <div className="grid gap-5 pb-3">
          <Wins wins={wins} />
          <Interests />
          <h3>Add more</h3>
          <AddResume onGrade={p.onGrade} />
        </div>
      </details>

      {thin.length > 0 && <Thin thin={thin} matches={matches} />}

      {GROUPS.map((g) => (
        <Group key={g.id} {...g} matches={matches.filter((m) => g.kinds.includes(m.c.kind))} />
      ))}

      <section id="schools" aria-labelledby="schools-title" className="mt-10">
        <h2 id="schools-title" tabIndex={-1}>
          Find a school
        </h2>
        <p className="mb-4 text-soft">Four-year US colleges where the most students finish.</p>
        <SchoolPicks />
      </section>

      {later.length > 0 && (
        <details className="card mt-8 p-4">
          <summary className="min-h-8 font-semibold">Not yet, but plan for these ({later.length})</summary>
          <ul className="mt-3 grid gap-3">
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
        </details>
      )}
      <p className="mt-8 text-soft">
        This isn&apos;t everything out there. We only list what we&apos;ve checked on an official page.{" "}
        <Link href="/browse#more" className="link text-ink">
          More places to look
        </Link>
      </p>
      <CompareTray />
    </>
  );
}

/** The empty parts of a resume, each with a first step and something real that would fill it. */
function Thin({ thin, matches }: { thin: readonly (typeof AREAS)[number][]; matches: Match[] }) {
  return (
    <section aria-labelledby="thin" className="card mb-8 p-4 sm:p-5">
      <h2 id="thin">What to add next</h2>
      <p className="mt-1 text-soft">
        We didn&apos;t see these on your resume. If you have them, write them in.
      </p>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2">
        {thin.map((a) => {
          const ideas = matches.filter((m) => builds(m.c).includes(a.id)).slice(0, 2);
          return (
            <li key={a.id}>
              <h3>{a.label}</h3>
              <p>{a.tip}</p>
              {ideas.length > 0 && (
                <p className="mt-1">
                  <span className="text-soft">Try: </span>
                  {ideas.map((m, i) => (
                    <span key={m.c.id}>
                      {i > 0 && " or "}
                      <Link href={`/browse/${m.c.id}`} className="link">
                        {m.c.name}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Group(p: { id: string; title: string; about: string; matches: Match[] }) {
  const [limit, setLimit] = useState(STEP);
  return (
    <section id={p.id} aria-labelledby={`${p.id}-title`} className="mt-10">
      <h2 id={`${p.id}-title`}>{p.title}</h2>
      <p className="mb-4 text-soft">{p.about}</p>
      {p.matches.length === 0 ? (
        <p className="panel">Nothing here fits right now. Check the plan-for-later list below.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {p.matches.slice(0, limit).map((m) => (
            <li key={m.c.id} className="grid">
              <MatchCard {...m} />
            </li>
          ))}
        </ul>
      )}
      {p.matches.length > limit && (
        <button className="btn mt-4 w-full" onClick={() => setLimit(limit + STEP * 2)}>
          Show {Math.min(STEP * 2, p.matches.length - limit)} more
          <span className="sr-only"> in {p.title}</span>
        </button>
      )}
    </section>
  );
}

function Wins({ wins }: { wins: Win[] }) {
  function remove(win: Win) {
    const before = winsStore.read();
    winsStore.write(before.filter((w) => w !== win));
    toast("Removed", () => winsStore.write(before));
  }
  return (
    <ul className="grid gap-4">
      {AREAS.filter((a) => wins.some((w) => w.area === a.id)).map((a) => (
        <li key={a.id}>
          <h3 className="text-cyan">{a.label}</h3>
          <ul>
            {wins
              .filter((w) => w.area === a.id)
              .map((w) => (
                <li
                  key={w.text}
                  className="flex items-start justify-between gap-3 border-b border-line/30 py-1"
                >
                  <span className="min-w-0 py-2 wrap-anywhere">{w.text}</span>
                  <button
                    className="min-h-11 shrink-0 px-2 font-semibold text-soft underline underline-offset-4 hover:text-ink"
                    onClick={() => remove(w)}
                  >
                    Remove<span className="sr-only"> {w.text}</span>
                  </button>
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function Interests() {
  const picked = interestsStore.use();
  return (
    <fieldset>
      <legend className="mb-2 font-head text-lg font-bold">What you&apos;re into</legend>
      <div className="flex flex-wrap gap-2">
        {INTERESTS.map((i) => (
          <label key={i.id} className="btn has-checked:border-cyan has-checked:bg-quiet">
            <input
              type="checkbox"
              className="size-4 accent-cyan"
              checked={picked.includes(i.id)}
              onChange={(e) =>
                interestsStore.write(
                  INTERESTS.map((x) => x.id).filter((x) =>
                    x === i.id ? e.target.checked : picked.includes(x),
                  ),
                )
              }
            />
            {i.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const BLANK: Draft = {
  age: "",
  grade: "",
  country: "",
  entry: "",
  teamSize: "",
  teammatesMatch: "",
  enteredBefore: "",
};

function Basics({ grade }: { grade: Grade | null }) {
  const remember = useRemember();
  const [draft, setDraft] = useState<Draft>({ ...BLANK, grade: grade ?? "" });
  const [errors, setErrors] = useState<Errors>({});
  const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = readDraft(draft, false);
    if ("errors" in result) {
      setErrors(result.errors);
      document.getElementById(Object.keys(result.errors)[0])?.focus();
      return;
    }
    // Project answers belong to the questions page, so start clean without an old description.
    descriptionStore.clear();
    answersStore.write(result.answers);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.getElementById("main")?.focus());
  }

  return (
    <form onSubmit={submit} noValidate className="card grid gap-5 p-4 sm:p-6">
      <Field id="age" label="How old are you today?" error={errors.age}>
        {(props) => (
          <input
            {...props}
            className="input max-w-28"
            inputMode="numeric"
            autoComplete="off"
            maxLength={2}
            value={draft.age}
            onChange={(e) => set({ age: e.target.value })}
          />
        )}
      </Field>
      <Field
        id="grade"
        label="What grade are you in?"
        hint={grade ? "We filled this in from your graduation year. Change it if it's wrong." : undefined}
        error={errors.grade}
      >
        {(props) => (
          <select
            {...props}
            className="input"
            value={draft.grade}
            onChange={(e) => set({ grade: e.target.value })}
          >
            <option value="">Pick one</option>
            {GRADES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
            <option value="unsure">My school doesn&apos;t use these grades, or I&apos;m not sure</option>
          </select>
        )}
      </Field>
      <Field id="country" label="What country do you live in?" error={errors.country}>
        {(props) => (
          <select
            {...props}
            className="input"
            value={draft.country}
            onChange={(e) => set({ country: e.target.value })}
          >
            <option value="">Pick one</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <label className="flex min-h-11 items-start gap-3">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-cyan"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        <span>
          <span className="font-semibold">Remember me on this device</span>
          <span className="block text-soft">
            This keeps what you&apos;ve done too. Leave it off on a shared computer.
          </span>
        </span>
      </label>
      <button className="btn btn-main text-lg sm:justify-self-start sm:px-6">Show my matches</button>
    </form>
  );
}
