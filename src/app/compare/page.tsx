import type { Metadata } from "next";
import { CompareView } from "@/components/compare-view";

export const metadata: Metadata = { title: "Compare" };

export default function ComparePage() {
  return (
    <>
      <h1 className="mb-6">Side by side</h1>
      <CompareView />
    </>
  );
}
