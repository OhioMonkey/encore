import type { Metadata } from "next";
import { QuestionsForm } from "@/components/questions-form";
import { Steps } from "@/components/steps";

export const metadata: Metadata = { title: "Quick questions" };

export default function QuestionsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Steps now={2} />
      <h1>Quick questions</h1>
      <p className="mb-6 mt-2 text-lg text-soft">
        Every contest has rules about who can enter. This checks them for you.
      </p>
      <QuestionsForm />
    </div>
  );
}
