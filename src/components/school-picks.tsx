"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { searchColleges, toCollege, type College, type Row } from "@/lib/colleges";
import { stateName } from "./colleges-view";

/** A short list of colleges for one state. The full search is on its own page. */
export function SchoolPicks() {
  const [all, setAll] = useState<College[] | "failed" | null>(null);
  const [state, setState] = useState("");

  useEffect(() => {
    const stop = new AbortController();
    fetch("/colleges.json", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
      .then((d: { colleges: Row[] }) => setAll(d.colleges.map(toCollege)))
      .catch(() => !stop.signal.aborted && setAll("failed"));
    return () => stop.abort();
  }, []);

  const states = useMemo(
    () => (Array.isArray(all) ? [...new Set(all.map((c) => c.state))].sort() : []),
    [all],
  );
  const found = useMemo(
    () =>
      Array.isArray(all) && state
        ? searchColleges(all, { query: "", state, control: "", level: "1", sort: "finished" }).slice(0, 5)
        : [],
    [all, state],
  );

  if (all === "failed")
    return <p className="panel">The college list didn&apos;t load. Reload the page to try again.</p>;
  return (
    <div className="card p-4 sm:p-5">
      <label className="font-semibold">
        State
        <select
          className="input mt-1 font-normal"
          value={state}
          disabled={!all}
          onChange={(e) => setState(e.target.value)}
        >
          <option value="">Pick a state</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {stateName(s)}
            </option>
          ))}
        </select>
      </label>
      <ul className="mt-3 grid gap-3">
        {found.map((c) => (
          <li key={c.id}>
            <a
              href={`https://collegescorecard.ed.gov/school/?${c.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              {c.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <span className="block text-soft">
              {[
                c.city,
                c.finished !== null && `${c.finished}% finish`,
                c.admitted !== null && `${c.admitted}% get in`,
                c.netPrice !== null &&
                  `about $${Math.round(c.netPrice).toLocaleString("en-US")} a year after aid`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/colleges" className="btn mt-4">
        Search all colleges
      </Link>
    </div>
  );
}
