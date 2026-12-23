"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  answersStore,
  confirmedStore,
  descriptionStore,
  interestsStore,
  setRemember,
  useInBrowser,
  useRemember,
} from "@/lib/browser-store";
import { COUNTRIES } from "@/lib/countries";
import { GRADES, type Answers, type Grade, type YesNoUnsure } from "@/lib/types";

type Draft = Partial<Omit<Answers, "hasProject">> & { solo?: boolean };
type Step = "age" | "grade" | "country" | "solo" | "teamSize" | "teammatesMatch" | "enteredBefore";

const TITLES: Record<Step, string> = {
  age: "How old are you today?",
  grade: "What grade are you in?",
  country: "What country do you live in?",
  solo: "Did you make your project solo or as a team?",
  teamSize: "How many people, counting you?",
  teammatesMatch: "Do all your teammates have the same age, grade and country as you?",
  enteredBefore: "Have you entered this project anywhere before?",
};

const stepsFor = (d: Draft, hasProject: boolean): Step[] => [
  "age",
  "grade",
  "country",
  ...(hasProject ? (["solo"] as const) : []),
  ...(hasProject && d.solo === false ? (["teamSize", "teammatesMatch"] as const) : []),
  ...(hasProject ? (["enteredBefore"] as const) : []),
];

export function QuestionsForm() {
  const router = useRouter();
  const hasProject = descriptionStore.use().trim() !== "";
  const interests = interestsStore.use();
  // Saved answers live in the browser, so wait for it before drawing the form.
  if (!useInBrowser()) return <p className="text-soft">Loading the questions…</p>;
  if (!hasProject && interests.length === 0)
    return (
      <div className="panel">
        <p>Tell us what you&apos;re into first, so we know what to match.</p>
        <Link href="/" className="btn btn-main mt-3">
          Pick my interests
        </Link>
      </div>
    );
  return <Questions hasProject={hasProject} onDone={() => router.push("/results")} />;
}

/** One question at a time. Most are a single tap, and the tap moves you on. */
export function Questions(p: { hasProject: boolean; grade?: Grade | null; onDone?: () => void }) {
  const remember = useRemember();
  const [draft, setDraft] = useState<Draft>(() => {
    const a = answersStore.read();
    if (!a) return p.grade ? { grade: p.grade } : {};
    if (!a.hasProject) return { age: a.age, grade: a.grade, country: a.country };
    return { ...a, solo: a.teamSize === 1 };
  });
  const [step, setStep] = useState<Step>("age");
  const [error, setError] = useState("");
  const [older, setOlder] = useState(() => (draft.age ?? 0) > 18);
  const steps = stepsFor(draft, p.hasProject);
  const at = steps.indexOf(step);

  function goTo(next: Step) {
    setStep(next);
    setError("");
    window.scrollTo(0, 0);
    // Move the keyboard and screen readers to the new question.
    requestAnimationFrame(() => document.getElementById("question")?.focus());
  }

  function answer(change: Draft) {
    const now = { ...draft, ...change };
    setDraft(now);
    const all = stepsFor(now, p.hasProject);
    const next = all[all.indexOf(step) + 1];
    if (next) return goTo(next);
    const team = p.hasProject && now.solo === false;
    const answers: Answers = {
      age: now.age!,
      grade: now.grade!,
      country: now.country!,
      hasProject: p.hasProject,
      teamSize: team ? now.teamSize! : 1,
      teammatesMatch: team ? now.teammatesMatch! : "yes",
      enteredBefore: p.hasProject ? now.enteredBefore! : "no",
    };
    // "Is everyone a US citizen?" and the like need asking again if the people changed.
    if (JSON.stringify(answersStore.read()) !== JSON.stringify(answers)) confirmedStore.clear();
    answersStore.write(answers);
    p.onDone?.();
  }

  const tile = (text: string, on: boolean, pick: () => void, wide = false) => (
    <button
      key={text}
      type="button"
      className={`btn min-h-12 ${wide ? "col-span-full" : ""}`}
      aria-pressed={on}
      onClick={pick}
    >
      {text}
    </button>
  );
  const yesNo = (key: "teammatesMatch" | "enteredBefore") => (
    <div className="grid gap-3">
      {YES_NO.map(([value, text]) => tile(text, draft[key] === value, () => answer({ [key]: value })))}
    </div>
  );

  return (
    <div>
      <p className="text-sm text-soft">
        Question {at + 1} of {steps.length}
      </p>
      <div aria-hidden="true" className="mb-8 mt-2 h-0.5 bg-quiet">
        <div
          className="h-full bg-ink transition-[width]"
          style={{ width: `${((at + 1) / steps.length) * 100}%` }}
        />
      </div>
      <h1 id="question" tabIndex={-1} className="mb-5 text-2xl">
        {TITLES[step]}
      </h1>

      {step === "age" && (
        <>
          <div className="grid grid-cols-3 gap-2">
            {[13, 14, 15, 16, 17, 18].map((n) =>
              tile(String(n), draft.age === n && !older, () => {
                setOlder(false);
                answer({ age: n });
              }),
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {tile("12 or younger", false, () => {
              setOlder(false);
              setError("Encore is for students 13 and older. Come back when you're 13.");
            })}
            {tile("19 or older", older, () => {
              setOlder(true);
              setError("");
            })}
          </div>
          {older && (
            <NumberAnswer
              label="Your age"
              min={19}
              max={99}
              value={(draft.age ?? 0) > 18 ? draft.age : undefined}
              problem="Enter your age as a number, 19 or higher."
              onAnswer={(age) => answer({ age })}
            />
          )}
        </>
      )}

      {step === "grade" && (
        <>
          {p.grade && !answersStore.read() && (
            <p className="-mt-2 mb-4 text-soft">
              Your graduation year says {GRADES.find((g) => g.id === p.grade)?.label}. Tap the right one.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {GRADES.map((g) =>
              tile(g.label, draft.grade === g.id, () => answer({ grade: g.id }), g.id === "none"),
            )}
            {tile(
              "My school doesn't use these, or I'm not sure",
              draft.grade === "unsure",
              () => answer({ grade: "unsure" }),
              true,
            )}
          </div>
        </>
      )}

      {step === "country" && (
        <CountryAnswer value={draft.country} onAnswer={(country) => answer({ country })} tile={tile} />
      )}

      {step === "solo" && (
        <div className="grid grid-cols-2 gap-2">
          {tile("Solo", draft.solo === true, () => answer({ solo: true }))}
          {tile("Team", draft.solo === false, () => answer({ solo: false }))}
        </div>
      )}
      {step === "teamSize" && (
        <NumberAnswer
          label="People on your team"
          min={2}
          max={50}
          value={draft.teamSize && draft.teamSize > 1 ? draft.teamSize : undefined}
          problem="Enter how many people, counting you (2 to 50)."
          onAnswer={(teamSize) => answer({ teamSize })}
        />
      )}
      {step === "teammatesMatch" && yesNo("teammatesMatch")}
      {step === "enteredBefore" && (
        <>
          <p className="-mt-2 mb-4 text-soft">
            Count any contest, fair or scholarship, even if you didn&apos;t win.
          </p>
          {yesNo("enteredBefore")}
        </>
      )}

      <p role="alert" className="mt-4 font-semibold text-closing empty:hidden">
        {error}
      </p>
      {at > 0 && (
        <button type="button" className="link mt-4 min-h-11" onClick={() => goTo(steps[at - 1])}>
          Back
        </button>
      )}

      <div className="mt-6 border-t border-line/40 pt-4">
        <label className="flex min-h-11 items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-cyan"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <span>
            <span className="font-semibold">Remember me on this device</span>
            <span className="block text-soft">Leave it off on a shared computer.</span>
          </span>
        </label>
        <p className="mt-2 text-sm text-soft">
          {remember
            ? "Your answers stay on this device until you clear them."
            : "Your answers are forgotten when you close this tab."}{" "}
          They&apos;re never sent to us or to AI.
        </p>
      </div>
    </div>
  );
}

const YES_NO: [YesNoUnsure, string][] = [
  ["yes", "Yes"],
  ["no", "No"],
  ["unsure", "Not sure"],
];

function NumberAnswer(p: {
  label: string;
  min: number;
  max: number;
  value?: number;
  problem: string;
  onAnswer: (n: number) => void;
}) {
  const [text, setText] = useState(p.value ? String(p.value) : "");
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      noValidate
      className="mt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(text);
        if (/^\d+$/.test(text.trim()) && n >= p.min && n <= p.max) return p.onAnswer(n);
        setBad(true);
        input.current?.focus();
      }}
    >
      <label htmlFor="number" className="mb-1.5 block font-semibold">
        {p.label}
      </label>
      <div className="flex gap-3">
        <input
          ref={input}
          id="number"
          className="input max-w-28"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? "number-error" : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setBad(false);
          }}
        />
        <button className="btn btn-main">Next</button>
      </div>
      {bad && (
        <p id="number-error" role="alert" className="mt-1.5 font-semibold text-closing">
          {p.problem}
        </p>
      )}
    </form>
  );
}

function CountryAnswer(p: {
  value?: string;
  onAnswer: (code: string) => void;
  tile: (text: string, on: boolean, pick: () => void) => React.ReactNode;
}) {
  const [other, setOther] = useState(p.value && p.value !== "US" ? p.value : "");
  return (
    <>
      <div className="grid">{p.tile("United States", p.value === "US", () => p.onAnswer("US"))}</div>
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (other) p.onAnswer(other);
        }}
      >
        <label htmlFor="country" className="mb-1.5 block font-semibold">
          Somewhere else
        </label>
        <div className="flex gap-3">
          <select
            id="country"
            className="input min-w-0"
            value={other}
            onChange={(e) => setOther(e.target.value)}
          >
            <option value="">Pick a country</option>
            {COUNTRIES.filter((c) => c.code !== "US").map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <button className="btn btn-main" disabled={!other}>
            Next
          </button>
        </div>
      </form>
    </>
  );
}
