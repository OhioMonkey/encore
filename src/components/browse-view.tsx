"use client";

import { useState } from "react";
import { competitions } from "@/lib/competitions";
import { INTERESTS, KINDS } from "@/lib/types";
import { CompareTray } from "./compare-tray";
import { FilterChips } from "./filter-chips";
import { Icon } from "./icons";
import { MatchCard, SampleNotice } from "./match-card";

const FIRST = 12;

export function BrowseView() {
  const [limit, setLimit] = useState(FIRST);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("any");
  const [interest, setInterest] = useState("any");
  const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = competitions.filter((c) => {
    const text = [c.name, c.organizer, c.summary, c.kind, ...c.topics.flatMap((t) => [t.name, ...t.keywords])]
      .join(" ")
      .toLowerCase();
    return (
      (interest === "any" || c.interests.includes(interest)) &&
      (kind === "any" || c.kind === kind) &&
      wanted.every((w) => text.includes(w))
    );
  });
  return (
    <>
      {competitions.some((c) => c.sample) && <SampleNotice />}
      <div
        role="group"
        aria-label="Type"
        className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {[
          ["any", "Everything"] as const,
          ...Object.entries(KINDS).map(([id, k]) => [id, k.many] as const),
        ].map(([id, text]) => (
          <button
            key={id}
            className="btn shrink-0 rounded-full"
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
          >
            <Icon name={id === "any" ? "spark" : (id as keyof typeof KINDS)} />
            {text}
          </button>
        ))}
      </div>
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="font-semibold">
          Search by name or topic
          <input
            type="search"
            className="input mt-1 font-normal"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="font-semibold">
          Interest
          <select
            className="input mt-1 font-normal"
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
          >
            <option value="any">Any</option>
            {INTERESTS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <FilterChips
        on={[
          ...(kind !== "any"
            ? [{ text: KINDS[kind as keyof typeof KINDS].many, off: () => setKind("any") }]
            : []),
          ...(interest !== "any"
            ? [{ text: INTERESTS.find((i) => i.id === interest)!.label, off: () => setInterest("any") }]
            : []),
          ...(query.trim() ? [{ text: `“${query.trim()}”`, off: () => setQuery("") }] : []),
        ]}
        onClear={() => {
          setKind("any");
          setInterest("any");
          setQuery("");
        }}
      />
      <p role="status" className="mb-4 text-soft">
        {shown.length === 0
          ? "Nothing matches that. Try a broader word."
          : `${shown.length} ${shown.length === 1 ? "opportunity" : "opportunities"}`}
      </p>
      <h2 className="sr-only">Competitions and scholarships</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.slice(0, limit).map((c) => (
          <li key={c.id} className="grid">
            <MatchCard c={c} />
          </li>
        ))}
      </ul>
      {shown.length > limit && (
        <button className="btn mt-4 w-full" onClick={() => setLimit(limit + FIRST)}>
          Show more
        </button>
      )}
      <CompareTray />
    </>
  );
}
