import type { Metadata } from "next";
import { CollegesView } from "@/components/colleges-view";

export const metadata: Metadata = {
  title: "US colleges",
  description: "Search US colleges by state, type, cost and how many students get in.",
};

export default function CollegesPage() {
  return (
    <>
      <h1>US colleges</h1>
      <p className="mb-6 mt-3 max-w-2xl text-lg text-soft">
        Every college in the US government&apos;s College Scorecard that was open when it was last updated.
        Application deadlines aren&apos;t in it, so check each college&apos;s site.
      </p>
      <CollegesView />
    </>
  );
}
