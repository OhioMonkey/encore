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
      className="mb-6 rounded-card border-2 border-cyan bg-card p-4 sm:p-5"
    >
      <p className="text-sm font-semibold text-cyan">Answer once, and it counts for {next.helps} matches</p>
      <h2 id="round" aria-live="polite" className="mb-3 mt-1">
        {next.ask}
      </h2>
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
