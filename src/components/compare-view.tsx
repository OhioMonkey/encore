"use client";

import Link from "next/link";
import { compareStore, confirmedStore, useAnswers, useInBrowser, useNow } from "@/lib/browser-store";
import { getCompetition } from "@/lib/competitions";
import { formatDate } from "@/lib/deadline";
import { judge } from "@/lib/eligibility";
import type { Competition } from "@/lib/schema";
import { CompareButton, SaveButton } from "./actions";
import { SampleBadge, StatusBadge } from "./badges";
import { DeadlineText, OfficialLink } from "./match-card";

const ruleText = (rule: Competition["rules"][keyof Competition["rules"]]) =>
  !rule ? (
    <>You don&apos;t need a project you&apos;ve already made.</>
  ) : rule.known ? (
    <q>{rule.quote}</q>
  ) : (
    <>Not confirmed. {rule.note}</>
  );

export function CompareView() {
  const ids = compareStore.use();
  const answers = useAnswers();
  const confirmed = confirmedStore.use();
  const now = useNow();
  if (!useInBrowser() || !now) return <p className="text-soft">Opening your picks…</p>;
  const picked = ids.flatMap((id) => getCompetition(id) ?? []);

  if (picked.length === 0)
    return (
      <div className="panel">
        <p>Press Compare on two or three contests to see them side by side.</p>
        <Link href="/browse" className="btn btn-main mt-3">
          Browse everything
        </Link>
      </div>
    );

  const rows: [string, (c: Competition) => React.ReactNode][] = [
    ...(answers
      ? ([
          ["Your answer", (c) => <StatusBadge status={judge(c, answers, now, confirmed).status} />],
        ] satisfies [string, (c: Competition) => React.ReactNode][])
      : []),
    ["What you do", (c) => c.task],
    ["Deadline", (c) => <DeadlineText c={c} />],
    ["Prize", (c) => c.prize ?? "Not stated"],
    ["Age", (c) => ruleText(c.rules.age)],
    ["Grade", (c) => ruleText(c.rules.grade)],
    ["Country", (c) => ruleText(c.rules.country)],
    ["Team size", (c) => ruleText(c.rules.team)],
    ["Your work", (c) => ruleText(c.rules.reuse)],
    ["Last checked", (c) => formatDate(c.lastChecked)],
    ["Official page", (c) => <OfficialLink c={c} />],
  ];

  return (
    <div role="region" aria-label="Comparison table" tabIndex={0} className="card relative overflow-x-auto">
      <table className="w-full border-collapse text-left align-top">
        <caption className="sr-only">Contests side by side</caption>
        <thead>
          <tr>
            <td className="min-w-24 p-3" />
            {picked.map((c) => (
              <th key={c.id} scope="col" className="min-w-56 p-3 align-top">
                {c.sample && <SampleBadge />}
                <Link href={`/browse/${c.id}`} className="my-2 block font-head text-lg hover:underline">
                  {c.name}
                </Link>
                <div className="flex flex-wrap gap-2">
                  <SaveButton c={c} />
                  <CompareButton c={c} />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, show]) => (
            <tr key={name} className="border-t border-line/40">
              <th scope="row" className="p-3 align-top text-sm text-soft">
                {name}
              </th>
              {picked.map((c) => (
                <td key={c.id} className="p-3 align-top">
                  {show(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
