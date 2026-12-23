"use client";

import Link from "next/link";
import { savedStore, useInBrowser, type SavedItem } from "@/lib/browser-store";
import { getCompetition } from "@/lib/competitions";
import { deadlineWindow } from "@/lib/deadline";
import type { Competition } from "@/lib/schema";
import { CalendarButton, SaveButton } from "./actions";
import { SampleBadge } from "./badges";
import { DeadlineText, OfficialLink } from "./match-card";

const TODO = [
  ["read", "Read the official rules"],
  ["confirm", "Find out anything marked Check first"],
  ["prepare", "Get everything they ask for ready"],
  ["proofread", "Ask someone to look it over"],
  ["submit", "Submit it and keep proof"],
] as const;

function update(id: string, change: Partial<SavedItem>) {
  savedStore.write(savedStore.read().map((s) => (s.id === id ? { ...s, ...change } : s)));
}

export function SavedView() {
  const saved = savedStore.use();
  if (!useInBrowser()) return <p className="text-soft">Opening your list…</p>;

  const items = saved
    .flatMap((item) => {
      const c = getCompetition(item.id);
      return c ? [{ item, c, closes: deadlineWindow(c.deadline)?.earliest ?? Infinity }] : [];
    })
    .sort((a, b) => a.closes - b.closes);

  if (items.length === 0)
    return (
      <div className="panel">
        <p>
          Nothing saved yet. Press Save on any contest and it&apos;ll show up here, soonest deadline first.
        </p>
        <Link href="/browse" className="btn btn-main mt-3">
          Browse everything
        </Link>
      </div>
    );

  const month = (c: Competition) =>
    c.deadline.date
      ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
          Date.parse(c.deadline.date),
        )
      : "No date yet";
  const months = [...new Set(items.map((i) => month(i.c)))];

  return (
    <div className="grid gap-8">
      {months.map((m) => (
        <section key={m} aria-label={m} className="border-l-4 border-quiet pl-4">
          <h2 className="mb-3">{m}</h2>
          <ul className="grid gap-4">
            {items
              .filter((i) => month(i.c) === m)
              .map(({ item, c }) => (
                <li key={c.id}>
                  <SavedCard item={item} c={c} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SavedCard({ item, c }: { item: SavedItem; c: Competition }) {
  const done = TODO.filter(([id]) => item.done.includes(id)).length;
  const next = TODO.find(([id]) => !item.done.includes(id));
  return (
    <article aria-labelledby={`${c.id}-saved`} className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
      <div className="grid content-start gap-3">
        <div>
          {c.sample && <SampleBadge />}
          <h3 id={`${c.id}-saved`} className="mt-2 text-xl">
            <Link href={`/browse/${c.id}`} className="hover:underline">
              {c.name}
            </Link>
          </h3>
        </div>
        <p>
          {c.deadline.label && (
            <span className="block text-sm font-semibold text-soft">{c.deadline.label}</span>
          )}
          <DeadlineText c={c} />
        </p>
        <div>
          <p className="font-semibold">
            {next ? (
              <>
                <span className="text-cyan">Next step:</span> {next[1]}
              </>
            ) : (
              <span className="text-enter">Done. Nice work.</span>
            )}
          </p>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-quiet">
            <div
              className="h-full rounded-full bg-cyan transition-[width] duration-300"
              style={{ width: `${(100 * done) / TODO.length}%` }}
            />
          </div>
        </div>
      </div>
      <fieldset>
        <legend className="font-semibold">
          To do ({done} of {TODO.length} done)
        </legend>
        {TODO.map(([id, text]) => (
          <label key={id} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-cyan"
              checked={item.done.includes(id)}
              onChange={(e) =>
                update(c.id, {
                  done: e.target.checked ? [...item.done, id] : item.done.filter((d) => d !== id),
                })
              }
            />
            {text}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <OfficialLink c={c} />
        <CalendarButton c={c} />
        <SaveButton c={c} />
      </div>
    </article>
  );
}
