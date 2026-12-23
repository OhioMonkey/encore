"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CONTROL,
  LEVEL,
  searchColleges,
  SORTS,
  toCollege,
  type College,
  type Filters,
  type Row,
  type Sort,
} from "@/lib/colleges";
import { Icon } from "./icons";

const PAGE = 24;
const places = new Intl.DisplayNames(["en"], { type: "region" });
/** Outlying areas have country codes. States don't, so they keep their postal code. */
const TERRITORIES = ["AS", "FM", "GU", "MH", "MP", "PR", "PW", "VI"];
export const stateName = (code: string) => (TERRITORIES.includes(code) ? (places.of(code) ?? code) : code);
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function CollegesView() {
  const [data, setData] = useState<{ updated: string; colleges: College[] } | "failed" | null>(null);
  const [filters, setFilters] = useState<Filters>({
    query: "",
    state: "",
    control: "",
    level: "",
    sort: "name",
  });
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/colleges.json", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
      .then((d: { updated: string; colleges: Row[] }) =>
        setData({ updated: d.updated, colleges: d.colleges.map(toCollege) }),
      )
      .catch(() => !stop.signal.aborted && setData("failed"));
    return () => stop.abort();
  }, []);

  const all = data && data !== "failed" ? data.colleges : null;
  const states = useMemo(() => [...new Set(all?.map((c) => c.state))].sort(), [all]);
  const found = useMemo(() => (all ? searchColleges(all, filters) : []), [all, filters]);

  if (data === "failed")
    return <p className="panel">The college list didn&apos;t load. Reload the page to try again.</p>;
  if (!data) return <p className="text-soft">Loading the colleges…</p>;

  const set = (change: Partial<Filters>) => {
    setFilters({ ...filters, ...change });
    setLimit(PAGE);
  };
  const pick = (label: string, key: "state" | "control" | "level", options: [string, string][]) => (
    <label className="font-semibold">
      {label}
      <select
        className="input mt-1 font-normal"
        value={filters[key]}
        onChange={(e) => set({ [key]: e.target.value })}
      >
        <option value="">Any</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <label className="font-semibold">
        Search by name or city
        <input
          type="search"
          className="input mt-1 font-normal"
          value={filters.query}
          onChange={(e) => set({ query: e.target.value })}
        />
      </label>
      <div className="mb-3 mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {pick(
          "State",
          "state",
          states.map((s) => [s, stateName(s)]),
        )}
        {pick("Type", "control", Object.entries(CONTROL))}
        {pick("Length", "level", Object.entries(LEVEL))}
        <label className="font-semibold">
          Sort by
          <select
            className="input mt-1 font-normal"
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as Sort })}
          >
            {Object.entries(SORTS).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="mb-4 text-soft">
        {found.length === 0
          ? "No college matches that. Try fewer filters."
          : `${found.length.toLocaleString("en-US")} ${found.length === 1 ? "college" : "colleges"}`}
      </p>

      <h2 className="sr-only">Colleges</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {found.slice(0, limit).map((c) => (
          <li key={c.id} className="card flex flex-col gap-3 p-4 sm:p-5">
            <div>
              <h3 className="text-xl">{c.name}</h3>
              <p className="text-soft">
                {c.city}, {stateName(c.state)} · {CONTROL[c.control]} · {LEVEL[c.level]}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <Fact name="Students who get in" value={c.admitted === null ? null : `${c.admitted}%`} />
              <Fact
                name="Average yearly cost after aid"
                value={c.netPrice === null ? null : dollars(c.netPrice)}
              />
              <Fact name="Students who finish" value={c.finished === null ? null : `${c.finished}%`} />
              <Fact
                name="Undergrads"
                value={c.students === null ? null : c.students.toLocaleString("en-US")}
              />
            </dl>
            <div className="mt-auto flex flex-wrap gap-2">
              {c.url && <Out href={c.url} text="College site" about={c.name} />}
              <Out
                href={`https://collegescorecard.ed.gov/school/?${c.id}`}
                text="Full details"
                about={c.name}
              />
            </div>
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <button className="btn mt-4" onClick={() => setLimit(limit + PAGE)}>
          Show more
        </button>
      )}
      <p className="mt-6 text-sm text-soft">
        From the US Department of Education&apos;s College Scorecard, updated {data.updated}. Some numbers are
        a few years old, and “not reported” means the college didn&apos;t give one.
      </p>
    </>
  );
}

function Fact({ name, value }: { name: string; value: string | null }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-soft">{name}</dt>
      <dd>{value ?? "Not reported"}</dd>
    </div>
  );
}

function Out({ href, text, about }: { href: string; text: string; about: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn">
      {text}
      <Icon name="out" />
      <span className="sr-only"> for {about}, opens in a new tab</span>
    </a>
  );
}
