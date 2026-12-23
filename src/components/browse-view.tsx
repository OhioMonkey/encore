"use client";

import { useState } from "react";
import { competitions } from "@/lib/competitions";
import { INTERESTS, KINDS } from "@/lib/types";
import { CompareTray } from "./compare-tray";
import { MatchCard, SampleNotice } from "./match-card";

export function BrowseView() {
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
      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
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
        <label className="font-semibold">
          Type
          <select className="input mt-1 font-normal" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="any">Everything</option>
            {Object.entries(KINDS).map(([id, k]) => (
              <option key={id} value={id}>
                {k.many}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="mb-4 text-soft">
        {shown.length === 0
          ? "Nothing matches that. Try a broader word."
          : `Showing ${shown.length} of ${competitions.length}`}
      </p>
      <h2 className="sr-only">Competitions and scholarships</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.map((c) => (
          <li key={c.id} className="grid">
            <MatchCard c={c} />
          </li>
        ))}
      </ul>
      <CompareTray />
    </>
  );
}
