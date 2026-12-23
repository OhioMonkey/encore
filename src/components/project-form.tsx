"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { confirmedStore, descriptionStore, useAiStore } from "@/lib/browser-store";
import { MAX_DESCRIPTION } from "@/lib/ranking";

const EXAMPLES = [
  "I built a website that shows which food banks near my school are open today. Volunteers update it from their phones. I made it with JavaScript.",
  "My friend and I made a soil sensor with an Arduino that tells our school garden when to water. It cut our water use over one semester.",
  "I made a 10-minute documentary about the last video rental store in my town, with interviews and music I recorded myself.",
];

export function ProjectForm({ aiOn }: { aiOn: boolean }) {
  const router = useRouter();
  const box = useRef<HTMLTextAreaElement>(null);
  const text = descriptionStore.use();
  const useAi = useAiStore.use();
  const [error, setError] = useState("");
  const [example, setExample] = useState(0);

  function change(description: string) {
    descriptionStore.write(description);
    confirmedStore.clear(); // A different project needs its own yes and no answers.
    setError("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      setError("Tell us what you made first. A sentence or two is enough.");
      box.current?.focus();
      return;
    }
    router.push("/questions");
  }

  function tryExample() {
    change(EXAMPLES[example % EXAMPLES.length]);
    setExample(example + 1);
    box.current?.focus();
  }

  return (
    <form onSubmit={submit} noValidate className="card p-4 sm:p-6">
      <label htmlFor="project" className="font-head text-xl font-bold">
        What did you make?
      </label>
      <p id="project-hint" className="mt-1 text-soft">
        Tell it like you&apos;d tell a friend: what it does, who it helps and what you used. Leave out names,
        contact details and your school.
      </p>
      <textarea
        ref={box}
        id="project"
        rows={6}
        maxLength={MAX_DESCRIPTION}
        className="input mt-3 text-lg"
        aria-describedby={`${error ? "project-error " : ""}project-hint project-privacy`}
        aria-invalid={error ? true : undefined}
        value={text}
        onChange={(e) => change(e.target.value)}
      />
      {error && (
        <p id="project-error" role="alert" className="mt-1 font-semibold text-closing">
          {error}
        </p>
      )}
      {text.length > MAX_DESCRIPTION - 200 && (
        <p className="mt-1 text-sm text-soft">{MAX_DESCRIPTION - text.length} characters left</p>
      )}

      <div id="project-privacy" className="mt-3 text-sm text-soft">
        {aiOn ? (
          <p>
            If the box below is checked, your description (and nothing else) is sent to an AI service, Claude
            by Anthropic, to compare it with each theme. AI never decides if you can enter.
          </p>
        ) : (
          <p>Your description stays in this browser tab. We match it by keywords, right on your device.</p>
        )}
      </div>
      {aiOn && (
        <label className="mt-2 flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-cyan"
            checked={useAi}
            onChange={(e) => useAiStore.write(e.target.checked)}
          />
          Let AI read my description
        </label>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button className="btn btn-main text-lg sm:px-6">See where it fits</button>
        <button type="button" className="btn" onClick={tryExample}>
          {example === 0 ? "Try an example" : "Try another example"}
        </button>
      </div>
    </form>
  );
}
