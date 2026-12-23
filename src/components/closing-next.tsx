"use client";

import Link from "next/link";
import { useNow } from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { deadlineState, deadlineWindow, formatDate, formatDaysLeft } from "@/lib/deadline";

/** The next three deadlines, so there's something real to look at before typing anything. */
export function ClosingNext() {
  const now = useNow();
  if (!now) return null;
  const next = competitions
    .filter((c) => c.deadline.date && deadlineState(c.deadline, now).state !== "closed")
    .sort((a, b) => deadlineWindow(a.deadline)!.earliest - deadlineWindow(b.deadline)!.earliest)
    .slice(0, 3);
  if (next.length === 0) return null;
  return (
    <section aria-labelledby="next" className="mt-10">
      <h2 id="next">Closing next</h2>
      <ul className="mt-3 grid gap-3">
        {next.map((c) => (
          <li key={c.id} className="card relative flex items-center justify-between gap-4 p-4 hover:bg-quiet">
            <div>
              <Link href={`/browse/${c.id}`} className="font-semibold after:absolute after:inset-0">
                {c.name}
              </Link>
              <p className="text-soft">
                {c.deadline.label ?? "Due"} {formatDate(c.deadline.date!)}
              </p>
            </div>
            <p className="shrink-0 font-semibold text-tan">
              {formatDaysLeft(deadlineState(c.deadline, now).daysLeft)}
            </p>
          </li>
        ))}
      </ul>
      <Link href="/browse" className="link mt-2 inline-flex min-h-11 items-center">
        See all {competitions.length}
      </Link>
    </section>
  );
}
