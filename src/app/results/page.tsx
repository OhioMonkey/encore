import type { Metadata } from "next";
import { ResultsView } from "@/components/results-view";
import { aiIsOn } from "@/lib/ai-rank";

export const metadata: Metadata = { title: "Your results" };

export default function ResultsPage() {
  return <ResultsView aiOn={aiIsOn()} />;
}
