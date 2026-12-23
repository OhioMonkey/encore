"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
import { GRADES, type Answers, type YesNoUnsure } from "@/lib/types";

export type Draft = {
  age: string;
  grade: string;
  country: string;
  entry: "" | "solo" | "team";
  teamSize: string;
  teammatesMatch: "" | YesNoUnsure;
  enteredBefore: "" | YesNoUnsure;
};
export type Errors = Partial<Record<keyof Draft, string>>;

/** Returns the finished answers, or what still needs fixing. */
export function readDraft(d: Draft, hasProject: boolean): { answers: Answers } | { errors: Errors } {
  const errors: Errors = {};
  const age = Number(d.age);
  if (!/^\d+$/.test(d.age.trim()) || age < 1 || age > 99) errors.age = "Enter your age as a number, like 15.";
  else if (age < 13) errors.age = "Encore is for students 13 and older.";
  if (!d.grade) errors.grade = "Pick your grade, or say you're not sure.";
  if (!d.country) errors.country = "Pick the country you live in.";
  if (hasProject && !d.entry) errors.entry = "Pick solo or team.";
  const size = Number(d.teamSize);
  const team = hasProject && d.entry === "team";
  if (team) {
    if (!/^\d+$/.test(d.teamSize.trim()) || size < 2 || size > 50)
      errors.teamSize = "Enter how many people, counting you (2 to 50).";
    if (!d.teammatesMatch) errors.teammatesMatch = "Pick an answer about your teammates.";
  }
  if (hasProject && !d.enteredBefore) errors.enteredBefore = "Pick an answer about past entries.";
  if (Object.keys(errors).length > 0) return { errors };
  return {
    answers: {
      age,
      grade: d.grade as Answers["grade"],
      country: d.country,
      hasProject,
      teamSize: team ? size : 1,
      teammatesMatch: team ? (d.teammatesMatch as YesNoUnsure) : "yes",
      enteredBefore: hasProject ? (d.enteredBefore as YesNoUnsure) : "no",
    },
  };
}

export function QuestionsForm() {
  // Saved answers live in the browser, so wait for it before drawing the form.
  return useInBrowser() ? <Form /> : <p className="text-soft">Loading the questions…</p>;
}

function Form() {
  const router = useRouter();
  const hasProject = descriptionStore.use().trim() !== "";
  const interests = interestsStore.use();
  const remember = useRemember();
  const summary = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [attempts, setAttempts] = useState(0);
  const [draft, setDraft] = useState<Draft>(() => {
    const a = answersStore.read();
    if (!a)
      return {
        age: "",
        grade: "",
        country: "",
        entry: "",
        teamSize: "",
        teammatesMatch: "",
        enteredBefore: "",
      };
    const team = a.teamSize > 1;
    return {
      age: String(a.age),
      grade: a.grade,
      country: a.country,
      entry: !a.hasProject ? "" : team ? "team" : "solo",
      teamSize: team ? String(a.teamSize) : "",
      teammatesMatch: team ? a.teammatesMatch : "",
      enteredBefore: a.hasProject ? a.enteredBefore : "",
    };
  });

  useEffect(() => {
    if (attempts > 0) summary.current?.focus();
  }, [attempts]);

  const set = (change: Partial<Draft>) => {
    setDraft({ ...draft, ...change });
    const left = { ...errors };
    for (const key of Object.keys(change)) delete left[key as keyof Draft];
    setErrors(left);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = readDraft(draft, hasProject);
    if ("errors" in result) {
      setErrors(result.errors);
      setAttempts(attempts + 1);
      return;
    }
    // "Is everyone a US citizen?" and the like need asking again if the people changed.
    if (JSON.stringify(answersStore.read()) !== JSON.stringify(result.answers)) confirmedStore.clear();
    answersStore.write(result.answers);
    router.push("/results");
  }

  if (!hasProject && interests.length === 0)
    return (
      <div className="panel">
        <p>Tell us what you&apos;re into first, so we know what to match.</p>
        <Link href="/" className="btn btn-main mt-3">
          Pick my interests
        </Link>
      </div>
    );

  const errorList = Object.entries(errors);
  return (
    <form onSubmit={submit} noValidate className="card grid gap-7 p-4 sm:p-6">
      {errorList.length > 0 && (
        <div ref={summary} tabIndex={-1} role="alert" className="rounded-input border-2 border-closing p-3">
          <p className="font-semibold">
            {errorList.length === 1 ? "One answer needs a fix:" : "A few answers need a fix:"}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {errorList.map(([key, message]) => (
              <li key={key}>
                <a className="link" href={`#${key}`}>
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Field
        id="age"
        label="How old are you today?"
        hint="We ask for your age, not your birthday."
        error={errors.age}
      >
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

      <Field id="grade" label="What grade are you in?" error={errors.grade}>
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

      {hasProject && (
        <Choices
          id="entry"
          label="Did you make your project solo or as a team?"
          error={errors.entry}
          value={draft.entry}
          onPick={(entry) => set({ entry })}
          options={[
            ["solo", "Solo"],
            ["team", "Team"],
          ]}
        />
      )}

      {hasProject && draft.entry === "team" && (
        <div className="grid gap-7 border-l-4 border-quiet pl-4">
          <Field id="teamSize" label="How many people, counting you?" error={errors.teamSize}>
            {(props) => (
              <input
                {...props}
                className="input max-w-28"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                value={draft.teamSize}
                onChange={(e) => set({ teamSize: e.target.value })}
              />
            )}
          </Field>
          <Choices
            id="teammatesMatch"
            label="Do all your teammates have the same age, grade and country as you?"
            error={errors.teammatesMatch}
            value={draft.teammatesMatch}
            onPick={(teammatesMatch) => set({ teammatesMatch })}
            options={YES_NO}
          />
        </div>
      )}

      {hasProject && (
        <Choices
          id="enteredBefore"
          label="Have you entered this project anywhere before?"
          hint="Count any contest, fair or scholarship, even if you didn't win."
          error={errors.enteredBefore}
          value={draft.enteredBefore}
          onPick={(enteredBefore) => set({ enteredBefore })}
          options={YES_NO}
        />
      )}

      <label className="flex min-h-11 items-start gap-3">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-cyan"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        <span>
          <span className="font-semibold">Remember me on this device</span>
          <span className="block text-soft">Skip this next time. Leave it off on a shared computer.</span>
        </span>
      </label>

      <div>
        <button className="btn btn-main w-full text-lg sm:w-auto sm:px-6">Show my matches</button>
        <p className="mt-3 text-sm text-soft">
          {remember
            ? "Your answers stay on this device until you clear them."
            : "Your answers are forgotten when you close this tab."}{" "}
          They&apos;re never sent to us or to AI.
        </p>
      </div>
    </form>
  );
}

const YES_NO: [YesNoUnsure, string][] = [
  ["yes", "Yes"],
  ["no", "No"],
  ["unsure", "Not sure"],
];

type FieldProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

export function Field(p: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (props: FieldProps) => React.ReactNode;
}) {
  const described = [p.error && `${p.id}-error`, p.hint && `${p.id}-hint`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={p.id} className="mb-1.5 block text-lg font-semibold">
        {p.label}
      </label>
      {p.hint && (
        <p id={`${p.id}-hint`} className="-mt-1 mb-1.5 text-soft">
          {p.hint}
        </p>
      )}
      {p.children({
        id: p.id,
        "aria-describedby": described || undefined,
        "aria-invalid": p.error ? true : undefined,
      })}
      <FieldError id={p.id} error={p.error} />
    </div>
  );
}

function Choices<T extends string>(p: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: T | "";
  onPick: (value: T) => void;
  options: [T, string][];
}) {
  const described = [p.error && `${p.id}-error`, p.hint && `${p.id}-hint`].filter(Boolean).join(" ");
  return (
    <fieldset aria-describedby={described || undefined}>
      <legend className="mb-1.5 text-lg font-semibold">{p.label}</legend>
      {p.hint && (
        <p id={`${p.id}-hint`} className="-mt-1 mb-1.5 text-soft">
          {p.hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {p.options.map(([value, text], i) => (
          <label key={value} className="btn has-checked:border-cyan has-checked:bg-quiet">
            <input
              type="radio"
              id={i === 0 ? p.id : undefined}
              name={p.id}
              value={value}
              className="size-4 accent-cyan"
              checked={p.value === value}
              onChange={() => p.onPick(value)}
            />
            {text}
          </label>
        ))}
      </div>
      <FieldError id={p.id} error={p.error} />
    </fieldset>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 font-semibold text-closing">
      {error}
    </p>
  );
}
