import type { Metadata } from "next";
import { QuestionsForm } from "@/components/questions-form";

export const metadata: Metadata = { title: "Quick questions" };

export default function QuestionsPage() {
  return (
    <div className="mx-auto max-w-lg sm:pt-6">
      <QuestionsForm />
    </div>
  );
}
