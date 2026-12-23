import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarButton, CompareButton, SaveButton, ShareButton } from "@/components/actions";
import { SampleBadge } from "@/components/badges";
import { CompareTray } from "@/components/compare-tray";
import { DeadlineText, OfficialLink, TimeLeft } from "@/components/match-card";
import { RuleList } from "@/components/rule-list";
import { competitions, getCompetition } from "@/lib/competitions";
import { formatDate } from "@/lib/deadline";
import { KINDS, NEEDS } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => competitions.map((c) => ({ id: c.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCompetition((await params).id);
  return c ? { title: c.name, description: c.summary } : {};
}

const RULE_NAMES = {
  age: "Age",
  grade: "Grade",
  country: "Country",
  team: "Team size",
  reuse: "Projects you already made",
} as const;

/** Exact words from the rules, with a link when they're on a different page from the main one. */
function Quote({ text, url }: { text: string; url?: string }) {
  return (
    <>
      <q>{text}</q>
      {url && (
        <>
          {" "}
          <a href={url} target="_blank" rel="noopener noreferrer" className="link">
            Where it says this<span className="sr-only">, opens in a new tab</span>
          </a>
        </>
      )}
    </>
  );
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-sm text-soft">{name}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
);

export default async function CompetitionPage({ params }: Props) {
  const c = getCompetition((await params).id);
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/browse" className="link inline-flex min-h-11 items-center">
        Browse everything
      </Link>
      <div className="mb-2 mt-2">{c.sample && <SampleBadge />}</div>
      <h1>{c.name}</h1>
      <p className="mt-2 text-soft">Run by {c.organizer}</p>
      <dl className="mt-6 grid gap-x-8 gap-y-4 border-y border-line/30 py-4 sm:grid-cols-3">
        <Fact name={c.deadline.label ?? "Deadline"}>
          <DeadlineText c={c} />
        </Fact>
        {c.prize && <Fact name="What you get">{c.prize}</Fact>}
        <Fact name="Type">{KINDS[c.kind].one}</Fact>
        {c.opens && <Fact name="Entries open">{formatDate(c.opens.date)}</Fact>}
      </dl>
      <p className="mt-6 text-lg">{c.summary}</p>
      <p className="mt-3">
        <span className="font-semibold">{NEEDS[c.needs]}.</span> {c.task}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <CalendarButton c={c} />
        <CompareButton c={c} />
        <ShareButton c={c} />
      </div>

      <section aria-labelledby="you" className="card mt-8 p-4 sm:p-6">
        <h2 id="you" className="mb-3">
          Can you enter?
        </h2>
        <RuleList c={c} />
      </section>

      <section aria-labelledby="rules" className="card mt-4 p-4 sm:p-6">
        <h2 id="rules" className="mb-3">
          What the rules say
        </h2>
        <dl className="grid gap-4">
          {c.deadline.quote && (
            <div>
              <dt className="font-semibold">Deadline</dt>
              <dd>
                <Quote text={c.deadline.quote} url={c.deadline.url} />
              </dd>
            </div>
          )}
          {Object.entries(RULE_NAMES).map(([key, name]) => {
            const rule = c.rules[key as keyof typeof RULE_NAMES];
            if (!rule) return null;
            return (
              <div key={key}>
                <dt className="font-semibold">{name}</dt>
                <dd>
                  {rule.known ? <Quote text={rule.quote} url={rule.url} /> : <>Not confirmed. {rule.note}</>}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="mt-4 text-sm text-soft">Rules last checked {formatDate(c.lastChecked)}</p>
      </section>
      <div className="no-print sticky bottom-[4.5rem] z-20 mt-6 sm:bottom-4">
        {/* Two bars would cover a third of a phone, so there the compare one waits on the list pages. */}
        <div className="max-sm:hidden">
          <CompareTray />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 rounded-card border border-line/45 bg-quiet p-2 pl-3">
          <p className="min-w-0 pl-1 text-sm">
            <TimeLeft c={c} />
          </p>
          <div className="flex shrink-0 gap-2">
            <SaveButton c={c} small />
            <OfficialLink c={c} main />
          </div>
        </div>
      </div>
    </div>
  );
}
