"use client";

import { useRef } from "react";
import { answersStore, confirmedStore } from "@/lib/browser-store";
import { judge } from "@/lib/eligibility";
import type { Competition } from "@/lib/schema";
import type { Verdict } from "@/lib/types";
import { toast } from "./toast";

/** Saves one yes or no, and tells the student if it changed their result. */
export function answerCheck(c: Competition, id: string, said: "yes" | "no") {
  const before = confirmedStore.read();
  const after = { ...before, [`${c.id}.${id}`]: said };
  confirmedStore.write(after);
  const answers = answersStore.read();
  if (!answers) return;
  const was = judge(c, answers, new Date(), before).status;
  const is = judge(c, answers, new Date(), after).status;
  const undo = () => confirmedStore.write(before);
  if (is === "enter" && was !== "enter") toast(`Every rule fits. You can enter ${c.name}.`, undo);
  else if (is === "no" && was !== "no") toast(`${c.name} moved to Not a match.`, undo);
  else toast(`Got it: ${said}`, undo);
}

export function YesNo(p: { c: Competition; id: string; ask: string; said?: "yes" | "no" }) {
  return (
    <div role="group" aria-label={p.ask} className="flex gap-2">
      {(["yes", "no"] as const).map((value) => (
        <button
          key={value}
          className="btn min-w-20"
          aria-pressed={p.said === value}
          onClick={() => answerCheck(p.c, p.id, value)}
        >
          {value === "yes" ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}

/** Asks the contest's own questions one at a time, right on the card. */
export function QuickChecks({ c, verdict }: { c: Competition; verdict: Verdict }) {
  const box = useRef<HTMLDivElement>(null);
  const all = verdict.checks.filter((k) => k.question);
  const left = all.filter((k) => k.result === "unknown");
  if (all.length === 0) return null;
  const next = left[0];
  /** The last answer removes the buttons and can move the card, so keep the keyboard in a sensible place. */
  function keepFocus() {
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      (box.current ?? document.getElementById("results-count"))?.focus();
    });
  }
  return (
    <div
      ref={box}
      tabIndex={-1}
      onClick={keepFocus}
      className="rounded-input border-l-4 border-cyan bg-page p-3"
    >
      {next ? (
        <>
          <p className="text-sm font-semibold text-cyan">
            Quick check {all.length - left.length + 1} of {all.length}
          </p>
          <p aria-live="polite" className="mb-2 mt-1 font-semibold">
            {next.label}
          </p>
          <YesNo c={c} id={next.id} ask={next.label} />
        </>
      ) : (
        <p className="font-semibold text-enter">Quick checks done</p>
      )}
    </div>
  );
}
