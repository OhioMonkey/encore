import Image from "next/image";
import { StartForm } from "@/components/start-form";
import { StatusBadge } from "@/components/badges";
import { ClosingNext } from "@/components/closing-next";
import { aiIsOn } from "@/lib/ai-rank";

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-6">
        <div>
          <h1>Find scholarships and contests that fit you.</h1>
          <p className="mt-3 text-lg text-soft">
            Tell us what you&apos;re into. We&apos;ll check the rules and show you which ones you can enter.
            You don&apos;t need a finished project.
          </p>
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
      <StartForm aiOn={aiIsOn()} />
      <ClosingNext />
      <section aria-labelledby="marks" className="panel mt-8">
        <h2 id="marks">What the marks mean</h2>
        <dl className="mt-3 grid gap-3">
          <div>
            <dt>
              <StatusBadge status="enter" />
            </dt>
            <dd className="mt-1">Every rule fits, going by your answers.</dd>
          </div>
          <div>
            <dt>
              <StatusBadge status="check" />
            </dt>
            <dd className="mt-1">
              Something isn&apos;t confirmed. Answer a quick check or read what to find out.
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
