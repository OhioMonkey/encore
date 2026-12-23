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
import { KINDS, type Verdict } from "@/lib/types";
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

export function OfficialLink({ c, main = false }: { c: Competition; main?: boolean }) {
  return (
    <a
      href={c.officialUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={main ? "btn btn-main" : "btn"}
    >
      Official page
      <Icon name="out" />
      <span className="sr-only"> for {c.name}, opens in a new tab</span>
    </a>
  );
}

/** One row in a list. Short on purpose: what it is, when it closes and what to do next. The rest is one tap away. */
export function MatchCard({ c, verdict, fit }: { c: Competition; verdict?: Verdict; fit?: Fit }) {
  const quote = pickQuote(c, verdict ?? null);
  const open = verdict?.checks.filter((k) => k.result === "unknown" && !k.question) ?? [];
  const now = useNow();
  const closing = verdict ? verdict.closingSoon : !!now && deadlineState(c.deadline, now).closingSoon;
  return (
    <article className="grid gap-3 px-4 py-4 sm:px-5" aria-labelledby={`${c.id}-name`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_15rem_auto]">
        <div className="min-w-0">
          <h3 id={`${c.id}-name`} className="text-lg">
            <Link href={`/browse/${c.id}`} className="hover:underline">
              {c.name}
            </Link>
          </h3>
          <p className="text-soft">
            {KINDS[c.kind].one}
            {c.prize && (
              <>
                {" · "}
                <span className="font-medium text-ink">{c.prize}</span>
              </>
            )}
          </p>
        </div>
        <div className="text-sm max-md:order-1 max-md:col-span-2 md:row-span-2">
          <div className="mb-0.5 flex flex-wrap gap-x-4 gap-y-0.5 empty:hidden">
            {verdict && <StatusBadge status={verdict.status} />}
            {closing && <ClosingSoonBadge />}
            {c.opens && now && notOpenYet(c, now) && <OpensBadge date={c.opens.date} />}
            {c.sample && <SampleBadge />}
          </div>
          <ShortDeadline c={c} />
        </div>
        <SaveButton c={c} small />
        <p className="max-w-2xl max-md:order-2 max-md:col-span-2">{c.task}</p>
      </div>

      {verdict && <QuickChecks verdict={verdict} />}

      <details className="-my-2">
        <summary className="flex min-h-11 items-center text-sm font-medium text-soft">
          {open.length > 0 ? `${open.length} to find out, and more` : "Rules and details"}
          <span className="sr-only"> for {c.name}</span>
        </summary>
        <div className="grid max-w-2xl gap-3 pb-3 pt-1">
          {open.length > 0 && (
            <div className="rounded-input bg-page p-3">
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
          <dl className="grid gap-3">
            {fit && <Row name={`Why it fits (${fitLabel(fit.score).toLowerCase()})`}>{fit.reason}</Row>}
            <Row name="What it is">
              {c.summary} It&apos;s run by {c.organizer}.
            </Row>
            <Row name={c.deadline.label ?? "Deadline"}>
              <DeadlineText c={c} />
            </Row>
            {quote && (
              <Row name="From the rules">
                <q>{quote}</q>
              </Row>
            )}
          </dl>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/browse/${c.id}`} className="btn">
              All the rules<span className="sr-only"> for {c.name}</span>
            </Link>
            <OfficialLink c={c} />
            <CompareButton c={c} />
          </div>
          <p className="text-sm text-soft">Rules last checked {formatDate(c.lastChecked)}</p>
        </div>
      </details>
    </article>
  );
}

const Row = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-sm font-semibold text-soft">{name}</dt>
    <dd>{children}</dd>
  </div>
);

/** The shortest useful answer to "how long have I got?" */
export function TimeLeft({ c }: { c: Competition }) {
  const now = useNow();
  const state = now && deadlineState(c.deadline, now);
  if (c.deadline.rolling) return <span className="font-semibold">Start any time</span>;
  if (state?.state === "closed") return <span className="font-semibold">Closed for now</span>;
  if (state?.daysLeft == null) return <span className="font-semibold">Check the deadline</span>;
  return (
    <span className={`font-semibold ${state.closingSoon ? "text-closing" : "text-ink"}`}>
      {formatDaysLeft(state.daysLeft)}
    </span>
  );
}

/** One line: the deadline with its time zone, and how long is left. */
function ShortDeadline({ c }: { c: Competition }) {
  const now = useNow();
  const state = now && deadlineState(c.deadline, now);
  const left = state?.daysLeft != null ? formatDaysLeft(state.daysLeft) : null;
  return (
    <p className="text-soft">
      {left && (
        <span className={`font-medium ${state?.closingSoon ? "text-closing" : "text-ink"}`}>
          {state?.state === "unsure" ? `At least ${left.toLowerCase()}` : left}
          <br className="max-md:hidden" />
          <span className="md:hidden"> · </span>
        </span>
      )}
      {c.deadline.label && `${c.deadline.label}: `}
      <span suppressHydrationWarning>{formatDeadline(c.deadline)}</span>
      {state?.state === "closed" && c.deadline.date && <span className="font-medium"> Closed</span>}
    </p>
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
