import type { Metadata } from "next";
import { ResumeView } from "@/components/resume-view";

export const metadata: Metadata = {
  title: "Use my resume",
  description:
    "Add your resume and see what you can apply for and what to build next. It stays on your device.",
};

export default function ResumePage() {
  return <ResumeView />;
}
