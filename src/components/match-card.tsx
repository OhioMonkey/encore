"use client";

import Link from "next/link";
import { useNow } from "@/lib/browser-store";
import {
  deadlineState,
  formatDate,
  formatDaysLeft,
  formatDeadline,
  formatDeadlineLocal,
  notOpenYet,
} from "@/lib/deadline";
import { pickQuote } from "@/lib/eligibility";
import { fitLabel, type Fit } from "@/lib/ranking";
import type { Competition } from "@/lib/schema";
import { KINDS, NEEDS, type Verdict } from "@/lib/types";
import { CompareButton, SaveButton } from "./actions";
import { ClosingSoonBadge, OpensBadge, SampleBadge, StatusBadge } from "./badges";
import { Icon } from "./icons";
import { QuickChecks } from "./quick-checks";

/** The deadline in the contest's time zone, then on the student's own clock. */
export function DeadlineText({ c }: { c: Competition }) {
  const now = useNow();
  const state = now && deadlineState(c.deadline, now);
  const local = now && formatDeadlineLocal(c.deadline);
  return (
    <>
      {/* The server and browser can word a date slightly differently. Both are right, so keep either. */}
      <span className="font-semibold" suppressHydrationWarning>
        {formatDeadline(c.deadline)}
      </span>
      {local && <span className="block text-soft">Your time: {local}</span>}
      {state?.state === "closed" && <span className="block font-semibold">Closed</span>}
      {state?.daysLeft != null && (
        <span className={`block ${state.closingSoon ? "font-semibold text-closing" : "text-soft"}`}>
          {state.state === "unsure" ? "At least " : ""}
          {state.state === "unsure"
            ? formatDaysLeft(state.daysLeft)?.toLowerCase()
            : formatDaysLeft(state.daysLeft)}
        </span>
      )}
      {state?.state === "closed" && c.deadline.next && <span className="block">{c.deadline.next}</span>}
      {c.deadline.then && <span className="block">{c.deadline.then}</span>}
    </>
  );
}

export function OfficialLink({ c }: { c: Competition }) {
  return (
    <a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="btn">
      Official page
      <Icon name="out" />
      <span className="sr-only"> for {c.name}, opens in a new tab</span>
    </a>
  );
}

export function MatchCard({ c, verdict, fit }: { c: Competition; verdict?: Verdict; fit?: Fit }) {
  const quote = pickQuote(c, verdict ?? null);
  const open = verdict?.checks.filter((k) => k.result === "unknown" && !k.question) ?? [];
  const now = useNow();
  const closing = verdict ? verdict.closingSoon : !!now && deadlineState(c.deadline, now).closingSoon;
  return (
    <article className="card flex flex-col gap-4 p-4 sm:p-5" aria-labelledby={`${c.id}-name`}>
      <div>
        <div className="mb-2 flex flex-wrap gap-2">
          {verdict && <StatusBadge status={verdict.status} />}
          {closing && <ClosingSoonBadge />}
          {c.opens && now && notOpenYet(c, now) && <OpensBadge date={c.opens.date} />}
          {c.sample && <SampleBadge />}
        </div>
        <h3 id={`${c.id}-name`} className="text-xl">
          <Link href={`/browse/${c.id}`} className="hover:underline">
            {c.name}
          </Link>
        </h3>
        <p className="text-soft">
          {KINDS[c.kind].one} by {c.organizer}
          {c.prize && ` · ${c.prize}`}
        </p>
        <p className="mt-2">
          <span className="font-semibold">{NEEDS[c.needs]}.</span> {c.task}
        </p>
      </div>

      {open.length > 0 && (
        <div className="rounded-input border-l-4 border-check bg-page p-3">
          <p className="font-semibold">Find out first:</p>
          <ul className="mt-1 list-disc pl-5">
            {open.map((k) => (
              <li key={k.id}>
                {k.label}: {k.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {verdict && <QuickChecks c={c} verdict={verdict} />}

      <dl className="grid gap-3">
        {fit ? (
          <div>
            <dt className="text-sm font-semibold text-soft">
              Why it fits ({fitLabel(fit.score).toLowerCase()})
            </dt>
            <dd>{fit.reason}</dd>
          </div>
        ) : (
          <div>
            <dt className="text-sm font-semibold text-soft">What it is</dt>
            <dd>{c.summary}</dd>
          </div>
        )}
        <div>
          <dt className="text-sm font-semibold text-soft">{c.deadline.label ?? "Deadline"}</dt>
          <dd>
            <DeadlineText c={c} />
          </dd>
        </div>
        {quote && (
          <div>
            <dt className="text-sm font-semibold text-soft">From the rules</dt>
            <dd>
              <q>{quote}</q>
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-auto flex flex-wrap gap-2">
        <OfficialLink c={c} />
        <SaveButton c={c} />
        <CompareButton c={c} />
      </div>
      <p className="text-sm text-soft">Rules last checked {formatDate(c.lastChecked)}</p>
    </article>
  );
}

export function SampleNotice() {
  return (
    <p className="panel mb-6">
      <strong>These are made up.</strong> Every contest here is a fake sample for testing the site. You
      can&apos;t enter them. They only show up while testing.
    </p>
  );
}
