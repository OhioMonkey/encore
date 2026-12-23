import type { Metadata } from "next";
import { ResultsView } from "@/components/results-view";
import { Steps } from "@/components/steps";
import { aiIsOn } from "@/lib/ai-rank";

export const metadata: Metadata = { title: "Your results" };

export default function ResultsPage() {
  return (
    <>
      <Steps now={3} />
      <h1 className="mb-6">What you can go for</h1>
      <ResultsView aiOn={aiIsOn()} />
    </>
  );
}
