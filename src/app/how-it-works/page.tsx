import type { Metadata } from "next";
import { StatusBadge } from "@/components/badges";
import { ClearButton } from "@/components/clear-button";
import { aiIsOn } from "@/lib/ai-rank";
import { STALE_AFTER_DAYS } from "@/lib/eligibility";

export const metadata: Metadata = { title: "How it works and privacy" };

export default function HowItWorks() {
  return (
    <div className="mx-auto grid max-w-2xl gap-8">
      <h1>How it works and privacy</h1>
      <section aria-labelledby="marks" className="panel">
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
      <section className="grid gap-3">
        <h2>Who decides if you can enter</h2>
        <p>
          Plain code does, not AI. It checks your age, grade and country against each contest&apos;s rules,
          plus your team and past entries if you add a project. Then it asks you anything else that contest
          cares about, like whether a teacher can sponsor you. It also checks the deadline in the
          contest&apos;s own time zone.
        </p>
        <p>
          If any rule isn&apos;t confirmed, we say “Check first”. We also say that when we last read the rules
          more than {STALE_AFTER_DAYS} days ago.
        </p>
        <p>
          The rules are quoted word for word from official pages. An AI tool, Claude, helped us read those
          pages and fill in the list while we built Encore. A script then checked that every quote really is
          on its page.
        </p>
        <p>We can get things wrong, and rules change. Read the official page before you enter.</p>
      </section>
      <section className="grid gap-3">
        <h2>What AI does</h2>
        {aiIsOn() ? (
          <p>
            If you add a project and leave the AI box checked, its description is sent to Claude, an AI
            service made by Anthropic. It compares your project with each theme, which can change the order
            and the “why it fits” note. Your interests, age, grade, country and other answers aren&apos;t
            sent. Uncheck the box and we match keywords on your device instead. The same goes for questions
            you type to the owl. Questions about whether you can enter are always answered by plain code.
          </p>
        ) : (
          <p>
            Nothing right now. AI is off, so we match your interests and keywords on your device, and the owl
            looks answers up in our own list.
          </p>
        )}
      </section>
      <section className="grid gap-3">
        <h2>What we keep</h2>
        <p>
          Encore has no accounts and no database. We don&apos;t ask for your name, email or school, so please
          leave them out of your description.
        </p>
        <p>
          Your interests, description and answers stay in this browser tab until you close it. If you check
          “Remember me on this device”, they stay on it until you clear them. Your saved list stays on this
          device until you clear it. Our web host can see basic technical details, like your IP address, as
          with any website.
        </p>
        <p>
          If you add a resume, your browser reads it on your device. The file is never uploaded, and it&apos;s
          never sent to AI. We leave out lines with an email, phone number, link or street address, and keep
          the accomplishments with your answers. School names can still be in those lines, and you can remove
          any of them. If you connect GitHub, the username you type goes to GitHub to look up your public
          projects.
        </p>
        <p>Encore is for students 13 and older.</p>
        <div>
          <ClearButton />
        </div>
      </section>
    </div>
  );
}
