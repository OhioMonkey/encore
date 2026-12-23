import { ProjectForm } from "@/components/project-form";
import { StatusBadge } from "@/components/badges";
import { aiIsOn } from "@/lib/ai-rank";

export default function Home() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1>You already did the work. See where it can win.</h1>
      <p className="mb-6 mt-3 text-lg text-soft">
        Describe a project you&apos;ve made. We&apos;ll show you competitions and scholarships it can enter.
      </p>
      <ProjectForm aiOn={aiIsOn()} />
      <section aria-labelledby="marks" className="panel mt-8">
        <h2 id="marks">What the marks mean</h2>
        <dl className="mt-3 grid gap-3">
          <div>
            <dt>
              <StatusBadge status="enter" />
            </dt>
            <dd className="mt-1">We confirmed every rule, and your answers fit.</dd>
          </div>
          <div>
            <dt>
              <StatusBadge status="check" />
            </dt>
            <dd className="mt-1">Something isn&apos;t confirmed. We tell you what to find out.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
