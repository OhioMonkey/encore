"use client";

import Link from "next/link";
import { compareStore } from "@/lib/browser-store";

export function CompareTray() {
  const count = compareStore.use().length;
  if (count === 0) return null;
  return (
    <div className="no-print sticky bottom-20 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card bg-ink p-3 text-white sm:bottom-4">
      <p className="pl-1 font-semibold">{count} of 3 picked to compare</p>
      <div className="flex gap-2">
        <button className="btn focus-visible:outline-sun" onClick={() => compareStore.clear()}>
          Clear
        </button>
        <Link href="/compare" className="btn btn-main focus-visible:outline-sun">
          {count === 1 ? "View" : "Compare"}
        </Link>
      </div>
    </div>
  );
}
