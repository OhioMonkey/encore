"use client";

import { useRef, useState } from "react";
import { competitions } from "@/lib/competitions";
import type { Competition } from "@/lib/schema";
import { sharedQuestions } from "@/lib/shared-checks";
import type { Verdict } from "@/lib/types";
import { saveAnswer } from "./quick-checks";

/** Asks the questions that several matches share, one at a time, at the top of the results. */
export function QuickRound({
  matches,
  onAnswer,
}: {
  matches: { c: Competition; verdict: Verdict }[];
  onAnswer: () => void;
}) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const box = useRef<HTMLElement>(null);
  const next = sharedQuestions(matches).find((q) => !skipped.includes(q.ask));
  if (!next) return null;

  function done() {
    onAnswer();
    // The last answer removes this box, so don't leave the keyboard nowhere.
    requestAnimationFrame(() => {
      if (!box.current) document.getElementById("results-count")?.focus();
    });
  }

  return (
    <section
      ref={box}
      aria-labelledby="round"
      className="card mb-6 gap-x-8 p-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:px-5"
    >
      <div className="max-sm:mb-3">
        <h2 id="round" aria-live="polite" className="text-lg">
          {next.ask}
        </h2>
        <p className="text-sm text-soft">Settles {next.helps} of your matches at once.</p>
      </div>
      <div className="flex gap-2">
        {(["yes", "no"] as const).map((said) => (
          <button
            key={said}
            className="btn flex-1 sm:min-w-24 sm:flex-none"
            onClick={() => {
              saveAnswer(
                next.ask,
                said,
                competitions,
                matches.map((m) => m.c.id),
              );
              done();
            }}
          >
            {said === "yes" ? "Yes" : "No"}
          </button>
        ))}
        <button
          className="btn whitespace-nowrap border-transparent bg-transparent px-3"
          onClick={() => {
            setSkipped([...skipped, next.ask]);
            done();
          }}
        >
          Not sure
        </button>
      </div>
    </section>
  );
}
