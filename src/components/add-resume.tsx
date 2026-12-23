"use client";

import { useState } from "react";
import { interestsStore, winsStore } from "@/lib/browser-store";
import { FileProblem, readGitHub, readResumeFile } from "@/lib/read-file";
import { addWins, findWins, guessGrade, guessInterests, type Win } from "@/lib/resume";
import { INTERESTS, type Grade } from "@/lib/types";
import { Icon } from "./icons";
import { toast } from "./toast";

/** Every way to tell us what you've done: a file, LinkedIn's PDF, GitHub or pasted text. */
export function AddResume({ onGrade }: { onGrade: (grade: Grade) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const [pasted, setPasted] = useState("");
  const [username, setUsername] = useState("");

  function add(found: Win[], text: string) {
    if (found.length === 0)
      throw new FileProblem(
        "We couldn't spot any accomplishments there. Try pasting the text, one per line.",
      );
    const before = winsStore.read();
    const after = addWins(before, found);
    winsStore.write(after);
    const picked = new Set([...interestsStore.read(), ...guessInterests(text)]);
    interestsStore.write(INTERESTS.map((i) => i.id).filter((i) => picked.has(i)));
    const grade = guessGrade(text, new Date());
    if (grade) onGrade(grade);
    const count = after.length - before.length;
    toast(
      count
        ? `Found ${count} ${count === 1 ? "thing" : "things"} you've done`
        : "You already had all of those",
    );
  }

  async function run(work: () => Promise<void> | void) {
    setBusy(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      setProblem(
        error instanceof FileProblem
          ? error.message
          : "We couldn't read that. Try a PDF, or paste the text instead.",
      );
    }
    setBusy(false);
  }

  const takeFile = (file?: File) =>
    file &&
    run(async () => {
      const text = await readResumeFile(file);
      add(findWins(text), text);
    });

  return (
    <div className="grid gap-3">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          takeFile(e.dataTransfer.files[0]);
        }}
        className={`grid justify-items-center gap-3 rounded-card border-2 border-dashed p-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan sm:p-10 ${over ? "border-cyan bg-quiet" : "border-line bg-card"}`}
      >
        <span className="btn btn-main text-lg">
          <Icon name="resume" />
          {busy ? "Reading…" : "Choose my resume"}
        </span>
        <span className="text-soft">PDF, Word or text file. You can also drop it here.</span>
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            takeFile(e.target.files?.[0]);
            e.target.value = ""; // So the same file can be picked again.
          }}
        />
      </label>
      <p role="alert" className="font-semibold text-closing empty:hidden">
        {problem}
      </p>
      <p className="text-soft">
        Your browser reads the file right here. It&apos;s never uploaded or sent to AI.
      </p>

      <details className="card px-4 py-2">
        <summary className="flex min-h-11 items-center font-semibold">Use my LinkedIn</summary>
        <p className="mb-2">
          LinkedIn doesn&apos;t let other sites read your profile, but you can save it as a file.
        </p>
        <ol className="mb-3 list-decimal pl-5">
          <li>On a computer, open your LinkedIn profile.</li>
          <li>Press More or Resources, then Save to PDF.</li>
          <li>Choose that file with the button above.</li>
        </ol>
        <p className="mb-2 text-sm text-soft">LinkedIn is for people 16 and older.</p>
      </details>

      <details className="card px-4 py-2">
        <summary className="flex min-h-11 items-center font-semibold">Use my GitHub</summary>
        <form
          className="mb-2 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const { projects, text } = await readGitHub(username);
              add(
                projects.map((p) => ({ area: "projects", text: p })),
                text,
              );
            });
          }}
        >
          <label className="font-semibold">
            GitHub username
            <input
              className="input mt-1 font-normal"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <p className="text-sm text-soft">
            Your username goes to GitHub, and it sends back your public projects.
          </p>
          <button className="btn justify-self-start" disabled={busy || !username.trim()}>
            Add my projects
          </button>
        </form>
      </details>

      <details className="card px-4 py-2">
        <summary className="flex min-h-11 items-center font-semibold">
          No resume? Type what you&apos;ve done
        </summary>
        <form
          className="mb-2 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => {
              // With no section titles, every line still counts as something they did.
              const found = findWins(pasted);
              add(found.length ? found : findWins(`Projects\n${pasted}`), pasted);
              setPasted("");
            });
          }}
        >
          <label className="font-semibold">
            One thing per line
            <textarea
              className="input mt-1 min-h-32 font-normal"
              maxLength={20000}
              placeholder={"Volunteered at the food bank\nCaptain of the robotics team"}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
            />
          </label>
          <button className="btn justify-self-start" disabled={busy || !pasted.trim()}>
            Add these
          </button>
        </form>
      </details>
    </div>
  );
}
