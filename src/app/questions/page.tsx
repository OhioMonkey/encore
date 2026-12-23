import type { Metadata } from "next";
import { QuestionsForm } from "@/components/questions-form";
import { Steps } from "@/components/steps";

export const metadata: Metadata = { title: "Quick questions" };

export default function QuestionsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Steps now={2} />
      <QuestionsForm />
    </div>
  );
}
