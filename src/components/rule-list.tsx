"use client";

import Link from "next/link";
import { answersStore, confirmedStore, useInBrowser, useNow } from "@/lib/browser-store";
import { judge } from "@/lib/eligibility";
import type { Competition } from "@/lib/schema";
import { ClosingSoonBadge, StatusBadge } from "./badges";
import { Icon } from "./icons";
import { YesNo } from "./quick-checks";

const RESULT = {
  pass: { icon: "check", color: "text-enter", text: "Fits" },
  unknown: { icon: "question", color: "text-check", text: "Not confirmed" },
  fail: { icon: "cross", color: "text-closing", text: "Doesn't fit" },
} as const;

/** Every rule we checked against the student's answers, one by one. */
export function RuleList({ c }: { c: Competition }) {
  const answers = answersStore.use();
  const confirmed = confirmedStore.use();
  const now = useNow();
  if (!useInBrowser() || !now) return <p className="text-soft">Checking the rules…</p>;
  if (!answers)
    return (
      <div className="panel">
        <p>Want to know if you can enter? Tell us about your project and answer a few quick questions.</p>
        <Link href="/" className="btn btn-main mt-3">
          Check my project
        </Link>
      </div>
    );
  const verdict = judge(c, answers, now, confirmed);
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        <StatusBadge status={verdict.status} />
        {verdict.closingSoon && <ClosingSoonBadge />}
      </div>
      <ul className="grid gap-3">
        {verdict.checks.map((k) => (
          <li key={k.id} className="flex gap-2">
            <span className={RESULT[k.result].color}>
              <Icon name={RESULT[k.result].icon} />
            </span>
            <span>
              <strong>{k.label}</strong> <span className="sr-only">({RESULT[k.result].text})</span>
              {k.question ? (
                <span className="mt-1 grid gap-2">
                  <span>
                    The rules say: <q>{k.question.quote}</q>
                  </span>
                  <YesNo c={c} id={k.id} ask={k.label} said={confirmed[`${c.id}.${k.id}`]} />
                </span>
              ) : (
                <span className="block">{k.message}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
