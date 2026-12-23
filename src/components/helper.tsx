"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { answersStore, compareStore, confirmedStore, useAiStore } from "@/lib/browser-store";
import { competitions } from "@/lib/competitions";
import { answerFromSite, asksIfTheyCanEnter, MAX_QUESTION, STARTERS, type Reply } from "@/lib/helper";

type Line = { id: number; from: "you" | "owl"; reply: Reply; byAi?: boolean };

const HELLO: Line = {
  id: 0,
  from: "owl",
  reply: { text: "Hi! Ask me about a contest, a deadline or how Encore works.", links: [] },
};

async function askAi(question: string): Promise<Reply | null> {
  try {
    const r = await fetch("/api/helper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    return r.ok ? ((await r.json()) as { reply: Reply }).reply : null;
  } catch {
    return null;
  }
}

/** The owl in the corner. It looks answers up in the contest list, and can use AI for the rest. */
export function Helper({ aiOn }: { aiOn: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const useAi = useAiStore.use() && aiOn;
  const comparing = compareStore.use().length > 0;
  const [lines, setLines] = useState([HELLO]);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines, thinking]);

  async function ask(text: string, typed: boolean) {
    const q = text.trim();
    if (!q || thinking) return;
    const add = (line: Omit<Line, "id">) => setLines((all) => [...all, { ...line, id: all.length }]);
    add({ from: "you", reply: { text: q, links: [] } });
    setQuestion("");
    let ai: Reply | null = null;
    // Whether someone can enter is never a question for AI.
    if (typed && useAi && !asksIfTheyCanEnter(q)) {
      setThinking(true);
      ai = await askAi(q);
      setThinking(false);
    }
    const known = {
      competitions,
      answers: answersStore.read(),
      confirmed: confirmedStore.read(),
      now: new Date(),
      aiOn,
    };
    add({ from: "owl", reply: ai ?? answerFromSite(q, known), byAi: !!ai });
  }

  return (
    <>
      <button
        onClick={() => dialog.current?.showModal()}
        className={`no-print fixed right-3 z-20 rounded-full border-2 border-cyan bg-card p-1.5 shadow-lg hover:bg-quiet sm:right-5 ${comparing ? "bottom-52 sm:bottom-24" : "bottom-20 sm:bottom-5"}`}
      >
        <Image src="/owl.webp" alt="" width={584} height={594} sizes="56px" className="size-12 sm:size-14" />
        <span className="sr-only">Ask the owl</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="owl-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="card mb-0 ml-auto mr-0 mt-auto max-h-[88dvh] w-full max-w-none p-0 text-ink backdrop:bg-black/60 sm:mb-5 sm:mr-5 sm:w-96"
      >
        <div className="flex max-h-[88dvh] flex-col sm:max-h-[36rem]">
          <div className="flex items-center gap-3 border-b border-line/40 p-3">
            <Image src="/owl.webp" alt="" width={584} height={594} sizes="56px" className="size-14" />
            <h2 id="owl-title" className="flex-1">
              Ask the owl
            </h2>
            <button className="btn" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>

          <div role="log" aria-label="Conversation" tabIndex={0} className="grid gap-3 overflow-y-auto p-3">
            {lines.map((l) => (
              <div
                key={l.id}
                className={`max-w-[88%] rounded-card px-3 py-2 ${l.from === "you" ? "justify-self-end bg-quiet" : "justify-self-start bg-page"}`}
              >
                <span className="sr-only">{l.from === "you" ? "You:" : "Owl:"} </span>
                <p className="whitespace-pre-line break-words">{l.reply.text}</p>
                {l.reply.links.length > 0 && (
                  <ul className="mt-1">
                    {l.reply.links.map((to) => (
                      <li key={to.href}>
                        <Link
                          href={to.href}
                          className="link inline-flex min-h-9 items-center text-cyan"
                          onClick={() => dialog.current?.close()}
                        >
                          {to.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {l.byAi && <p className="mt-1 text-sm text-soft">Written by AI. Check the official page.</p>}
              </div>
            ))}
            {thinking && <p className="text-soft">Thinking…</p>}
            <div ref={end} />
          </div>

          <div className="border-t border-line/40 p-3">
            <div role="group" aria-label="Common questions" className="mb-3 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  className="min-h-9 rounded-full border border-line px-3 text-sm font-semibold hover:bg-quiet"
                  onClick={() => ask(s, false)}
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                ask(question, true);
              }}
            >
              <input
                className="input"
                aria-label="Your question"
                aria-describedby="owl-privacy"
                autoComplete="off"
                maxLength={MAX_QUESTION}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button className="btn btn-main">Ask</button>
            </form>
            <div id="owl-privacy" className="mt-2 text-sm text-soft">
              {aiOn
                ? "With the box checked, questions you type are sent to an AI service, Claude by Anthropic. Leave out names, contact details and your school."
                : "Answers come from Encore's own list, not AI. Nothing you type here is sent anywhere."}
            </div>
            {aiOn && (
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-cyan"
                  checked={useAi}
                  onChange={(e) => useAiStore.write(e.target.checked)}
                />
                Let AI answer
              </label>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
