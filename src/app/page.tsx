import Link from "next/link";
import { StartForm } from "@/components/start-form";
import { ClosingNext } from "@/components/closing-next";
import { aiIsOn } from "@/lib/ai-rank";
import { competitions } from "@/lib/competitions";

export default function Home() {
  return (
    <div className="grid gap-x-16 gap-y-12 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div>
        <h1 className="max-w-xl">Find the scholarships and programs you can actually enter.</h1>
        <p className="mb-8 mt-3 max-w-xl text-lg text-soft">
          {competitions.length} scholarships, internships, contests and programs, checked against your age,
          grade and country. Free, no sign-up.
        </p>
        <StartForm aiOn={aiIsOn()} />
        <p className="mt-3 text-soft">
          Have a resume?{" "}
          <Link href="/resume" className="link inline-flex min-h-11 items-center text-ink">
            Use my resume
          </Link>
        </p>
      </div>
      <ClosingNext />
    </div>
  );
}
