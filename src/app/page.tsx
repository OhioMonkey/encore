import { ProjectForm } from "@/components/project-form";
import { StatusBadge } from "@/components/badges";
import { ClosingNext } from "@/components/closing-next";
import { Logo } from "@/components/icons";
import { aiIsOn } from "@/lib/ai-rank";

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-6">
        <div>
          <h1>You already did the work. See where it can win.</h1>
          <p className="mt-3 text-lg text-soft">
            Tell us about something you&apos;ve made. We&apos;ll find real competitions and scholarships it
            can enter.
          </p>
        </div>
        <Logo className="hidden w-44 shrink-0 sm:block" />
      </div>
      <div className="h-6" />
      <ProjectForm aiOn={aiIsOn()} />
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
