import Link from "next/link";
import Image from "next/image";
import { StartForm } from "@/components/start-form";
import { ClosingNext } from "@/components/closing-next";
import { aiIsOn } from "@/lib/ai-rank";

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-6">
        <div>
          <h1>Find what you can apply for.</h1>
          <p className="mt-3 text-lg text-soft">
            Scholarships, grants, contests, internships, programs and badges. Tell us what you&apos;re into
            and we&apos;ll check the rules for you.
          </p>
          <p className="mt-2 font-semibold text-tan">Free. No sign-up. A few quick questions.</p>
        </div>
        <Image
          src="/owl.webp"
          alt="Encore's owl mascot in a graduation cap, holding a star"
          width={584}
          height={594}
          sizes="208px"
          preload
          className="hidden w-52 shrink-0 sm:block"
        />
      </div>
      <div className="h-6" />
      <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/45 bg-card p-3 pl-4">
        <span>
          <span className="block font-semibold">Have a resume?</span>
          <span className="text-soft">Skip the picking. It stays on your device.</span>
        </span>
        <Link href="/resume" className="btn">
          Use my resume
        </Link>
      </p>
      <StartForm aiOn={aiIsOn()} />
      <ClosingNext />
    </div>
  );
}
