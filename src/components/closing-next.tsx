"use client";

import Link from "next/link";
import { useNow } from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { deadlineState, formatDate, formatDaysLeft } from "@/lib/deadline";
import { KINDS } from "@/lib/types";

/** The next five deadlines, so there's something real to look at before typing anything. */
export function ClosingNext() {
  const now = useNow();
  if (!now) return null;
  const next = competitions
    .filter((c) => c.deadline.date && deadlineState(c.deadline, now).state !== "closed")
    .sort((a, b) => a.deadline.date!.localeCompare(b.deadline.date!))
    .slice(0, 5);
  if (next.length === 0) return null;
  /** Without a known closing time the count is only a minimum, so the date alone is clearer. */
  const left = (c: (typeof next)[number]) => {
    const { state, daysLeft } = deadlineState(c.deadline, now);
    return state === "unsure" ? null : formatDaysLeft(daysLeft);
  };
  return (
    <section aria-labelledby="next">
      <h2 id="next">Closing next</h2>
      <ul className="card rows mt-3 overflow-hidden">
        {next.map((c) => (
          <li key={c.id} className="relative flex justify-between gap-4 px-4 py-3 hover:bg-quiet">
            <div className="min-w-0">
              <Link href={`/browse/${c.id}`} className="font-medium after:absolute after:inset-0">
                {c.name}
              </Link>
              <p className="text-sm text-soft">
                {KINDS[c.kind].one} · {c.deadline.label ?? "Due"} {formatDate(c.deadline.date!)}
              </p>
            </div>
            <p className="shrink-0 text-sm font-medium tabular-nums leading-6">{left(c)}</p>
          </li>
        ))}
      </ul>
      <Link href="/browse" className="link mt-2 inline-flex min-h-11 items-center">
        See all {competitions.length}
      </Link>
    </section>
  );
}
