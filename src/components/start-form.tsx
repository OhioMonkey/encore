"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  confirmedStore,
  descriptionStore,
  interestsStore,
  useAiStore,
  useHasResults,
} from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { MAX_DESCRIPTION } from "@/lib/ranking";
import { INTERESTS, type Interest } from "@/lib/types";

const EXAMPLES: { picked: Interest[]; project: string }[] = [
  { picked: ["writing", "civics"], project: "" },
  {
    picked: ["coding", "helping"],
    project:
      "I built a website that shows which food banks near my school are open today. Volunteers update it from their phones. I made it with JavaScript.",
  },
  { picked: ["art", "nature", "college"], project: "" },
];

export function StartForm({ aiOn }: { aiOn: boolean }) {
  const router = useRouter();
  const first = useRef<HTMLInputElement>(null);
  const picked = interestsStore.use();
  const text = descriptionStore.use();
  const hasResults = useHasResults();
  const useAi = useAiStore.use();
  const [error, setError] = useState("");
  const [example, setExample] = useState(0);
  const [open, setOpen] = useState(false);

  function toggle(id: Interest) {
    interestsStore.write(picked.includes(id) ? picked.filter((i) => i !== id) : [...picked, id]);
    setError("");
  }

  function describe(description: string) {
    descriptionStore.write(description);
    // A different project needs its own yes and no answers. Answers about the student stay.
    const own = competitions.filter((c) => c.needs === "apply" || c.needs === "do").map((c) => c.id);
    const kept = Object.entries(confirmedStore.read()).filter(([key]) => own.includes(key.split(".")[0]));
    confirmedStore.write(Object.fromEntries(kept));
    setError("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (picked.length === 0 && !text.trim()) {
      setError("Pick at least one thing you're into.");
      first.current?.focus();
      return;
    }
    router.push("/questions");
  }

  function tryExample() {
    const next = EXAMPLES[example % EXAMPLES.length];
    interestsStore.write(next.picked);
    describe(next.project);
    setExample(example + 1);
  }

  return (
    <>
      {hasResults && (
        <p className="mb-4 flex flex-wrap items-center justify-between gap-3 card p-3 pl-4">
          <span className="font-semibold">Your matches are ready.</span>
          <Link href="/results" className="btn btn-main">
            See my matches
          </Link>
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <fieldset aria-describedby={error ? "interests-error" : "interests-hint"}>
          <legend className="text-lg font-semibold">What are you into?</legend>
          <p id="interests-hint" className="mt-1 text-soft">
            Pick as many as you like.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {INTERESTS.map((i, n) => (
              <label
                key={i.id}
                className="btn relative px-3.5 has-checked:border-ink has-checked:bg-ink has-checked:text-page has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan"
              >
                <input
                  ref={n === 0 ? first : undefined}
                  type="checkbox"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  checked={picked.includes(i.id)}
                  onChange={() => toggle(i.id)}
                />
                {i.label}
              </label>
            ))}
          </div>
          {error && (
            <p id="interests-error" role="alert" className="mt-2 font-semibold text-closing">
              {error}
            </p>
          )}
        </fieldset>

        <details
          className="mt-6 border-y border-line/30 py-2.5"
          open={open || text !== ""}
          onToggle={(e) => setOpen(e.currentTarget.open)}
        >
          <summary className="min-h-8 font-semibold">Already made something? Add it</summary>
          <label htmlFor="project" className="mt-2 block font-semibold">
            What did you make?
          </label>
          <p id="project-hint" className="text-soft">
            What it does, who it helps and what you used. Leave out names, contact details and your school.
          </p>
          <textarea
            id="project"
            rows={5}
            maxLength={MAX_DESCRIPTION}
            className="input mt-2"
            aria-describedby="project-hint project-privacy"
            value={text}
            onChange={(e) => describe(e.target.value)}
          />
          {text.length > MAX_DESCRIPTION - 200 && (
            <p className="mt-1 text-sm text-soft">{MAX_DESCRIPTION - text.length} characters left</p>
          )}
          <div id="project-privacy" className="mt-2 text-sm text-soft">
            {aiOn
              ? "If the box below is checked, your description (and nothing else) is sent to an AI service, Claude by Anthropic, to compare it with each theme. AI never decides if you can enter."
              : "Your description stays in this browser tab. We match it by keywords, right on your device."}
          </div>
          {aiOn && (
            <label className="mt-2 flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-cyan"
                checked={useAi}
                onChange={(e) => useAiStore.write(e.target.checked)}
              />
              Let AI read my description
            </label>
          )}
        </details>

        {/* Stays in reach on phones once something's picked. */}
        <div
          className={`-mx-4 mt-3 flex items-center gap-4 bg-page px-4 py-3 sm:static sm:mx-0 sm:px-0 ${picked.length > 0 ? "sticky bottom-14 z-10" : ""}`}
        >
          <button className="btn btn-main px-8 max-sm:flex-1">Next</button>
          <button type="button" className="link min-h-11 text-soft" onClick={tryExample}>
            {example === 0 ? "Try an example" : "Try another example"}
          </button>
          <p role="status" className="sr-only">
            {picked.length > 0 && `${picked.length} picked`}
          </p>
        </div>
      </form>
    </>
  );
}
