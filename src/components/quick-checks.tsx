"use client";

import { useRef } from "react";
import { confirmedStore, readAnswers } from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { judge } from "@/lib/eligibility";
import type { Competition } from "@/lib/schema";
import { applyAnswer } from "@/lib/shared-checks";
import type { Verdict } from "@/lib/types";
import { toast } from "./toast";

/** Saves a yes or no for every contest that asks the same thing, and says what it changed. */
export function saveAnswer(ask: string, said: "yes" | "no", all: Competition[], onScreen?: string[]) {
  const before = confirmedStore.read();
  const after = applyAnswer(before, ask, said, all);
  confirmedStore.write(after);
  const undo = () => confirmedStore.write(before);
  const answers = readAnswers();
  if (!answers) return toast(`Got it: ${said}`, undo);
  const now = new Date();
  const moved = all.flatMap((c) => {
    // Only count what the student can see, so the message agrees with the page.
    if (onScreen && !onScreen.includes(c.id)) return [];
    const is = judge(c, answers, now, after).status;
    return is === judge(c, answers, now, before).status ? [] : [{ c, is }];
  });
  const enter = moved.filter((m) => m.is === "enter");
  const out = moved.filter((m) => m.is === "no");
  if (enter.length === 1) toast(`You can enter ${enter[0].c.name}.`, undo);
  else if (enter.length > 1) toast(`Nice. You can enter ${enter.length} more.`, undo);
  else if (out.length === 1) toast(`${out[0].c.name} isn't a match, so we moved it down.`, undo);
  else if (out.length > 1) toast(`${out.length} aren't a match, so we moved them down.`, undo);
  else toast(`Got it: ${said}`, undo);
}

export function YesNo(p: { ask: string; said?: "yes" | "no" }) {
  return (
    <div role="group" aria-label={p.ask} className="flex gap-2">
      {(["yes", "no"] as const).map((value) => (
        <button
          key={value}
          className="btn min-w-20"
          aria-pressed={p.said === value}
          onClick={() => saveAnswer(p.ask, value, competitions)}
        >
          {value === "yes" ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}

/** Asks the contest's own questions one at a time, right on the card. */
export function QuickChecks({ verdict }: { verdict: Verdict }) {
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
          <YesNo ask={next.label} />
        </>
      ) : (
        <p className="font-semibold text-enter">Quick checks done</p>
      )}
    </div>
  );
}
