import Link from "next/link";
import Image from "next/image";
import { StartForm } from "@/components/start-form";
import { ClosingNext } from "@/components/closing-next";
import { aiIsOn } from "@/lib/ai-rank";

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between gap-4 sm:gap-6">
        <div>
          <h1>Find what you can apply for.</h1>
          <p className="mt-3 text-lg text-soft">
            Scholarships, internships, contests and more. We&apos;ll check the rules for you.
          </p>
          <p className="mt-2 font-semibold text-tan">Free. No sign-up.</p>
        </div>
        <Image
          src="/owl.webp"
          alt="Encore's owl mascot in a graduation cap, holding a star"
          width={584}
          height={594}
          sizes="(min-width: 640px) 208px, 112px"
          preload
          className="w-28 shrink-0 sm:w-52"
        />
      </div>
      <StartForm aiOn={aiIsOn()} />
      <p className="mt-4 text-center">
        Have a resume?{" "}
        <Link href="/resume" className="link inline-flex min-h-11 items-center">
          Use my resume
        </Link>
      </p>
      <ClosingNext />
    </div>
  );
}
