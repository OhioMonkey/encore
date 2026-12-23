"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { GRADES, INTERESTS, type Answers, type Confirmed, type Interest } from "./types";

/**
 * Small pieces of memory that live only in the student's browser.
 * "session" is forgotten when the tab closes. "local" stays until it's cleared.
 */
function createStore<T>(key: string, where: "session" | "local", schema: z.ZodType<T>, empty: T) {
  let cached: T | undefined;
  const listeners = new Set<() => void>();
  const storage = () => (where === "session" ? window.sessionStorage : window.localStorage);

  function read(): T {
    if (cached !== undefined) return cached;
    try {
      const parsed = schema.safeParse(JSON.parse(storage().getItem(key) ?? "null"));
      cached = parsed.success ? parsed.data : empty;
    } catch {
      cached = empty; // Storage can be blocked, for example in private browsing.
    }
    return cached;
  }

  function write(value: T) {
    cached = value;
    try {
      storage().setItem(key, JSON.stringify(value));
    } catch {
      // It still works until the page is reloaded.
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const fromOtherTab = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      cached = undefined;
      listener();
    };
    window.addEventListener("storage", fromOtherTab);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", fromOtherTab);
    };
  }

  function clear() {
    write(empty);
    try {
      storage().removeItem(key);
    } catch {
      // Nothing was saved.
    }
  }

  return {
    read,
    write,
    clear,
    use: () => useSyncExternalStore(subscribe, read, () => empty),
  };
}

const answersSchema: z.ZodType<Answers> = z.object({
  age: z.number().int().min(13).max(99),
  grade: z.enum([...GRADES.map((g) => g.id), "unsure"]),
  country: z.string().regex(/^[A-Z]{2}$/),
  hasProject: z.boolean(),
  teamSize: z.number().int().min(1).max(50),
  teammatesMatch: z.enum(["yes", "no", "unsure"]),
  enteredBefore: z.enum(["yes", "no", "unsure"]),
});

export const PROGRESS = ["Thinking about it", "Working on it", "Submitted"] as const;

const savedSchema = z.array(
  z.object({ id: z.string(), progress: z.enum(PROGRESS), done: z.array(z.string()) }),
);
export type SavedItem = z.infer<typeof savedSchema>[number];

export const descriptionStore = createStore("encore.description", "session", z.string(), "");
export const interestsStore = createStore<Interest[]>(
  "encore.interests",
  "session",
  z.array(z.enum(INTERESTS.map((i) => i.id) as [Interest, ...Interest[]])),
  [],
);
export const useAiStore = createStore("encore.useAi", "session", z.boolean(), true);
export const answersStore = createStore<Answers | null>(
  "encore.answers",
  "session",
  answersSchema.nullable(),
  null,
);
/** Answers to the contests' own questions, like "Can a teacher sponsor you?" */
export const confirmedStore = createStore<Confirmed>(
  "encore.confirmed",
  "session",
  z.record(z.string(), z.enum(["yes", "no"])),
  {},
);
export const compareStore = createStore("encore.compare", "session", z.array(z.string()).max(3), []);
export const savedStore = createStore<SavedItem[]>("encore.saved", "local", savedSchema, []);

export function clearEverything() {
  [
    descriptionStore,
    interestsStore,
    useAiStore,
    answersStore,
    confirmedStore,
    compareStore,
    savedStore,
  ].forEach((s) => s.clear());
}

/** The student's answers, with project answers used only while there's a project to go with them. */
export function readAnswers(): Answers | null {
  return withProject(answersStore.read(), descriptionStore.read());
}
export function useAnswers(): Answers | null {
  return withProject(answersStore.use(), descriptionStore.use());
}
const withProject = (a: Answers | null, description: string) =>
  a && a.hasProject && !description.trim() ? { ...a, hasProject: false } : a;

const noChanges = () => () => {};
/** False while the page is being prepared on the server, true in the browser. */
export const useInBrowser = () =>
  useSyncExternalStore(
    noChanges,
    () => true,
    () => false,
  );

let clock = 0;
const everyMinute = (listener: () => void) => {
  const timer = setInterval(() => {
    clock = Date.now();
    listener();
  }, 60_000);
  return () => clearInterval(timer);
};
/** The current time, refreshed each minute. null on the server, so an old page never shows a stale countdown. */
export function useNow(): Date | null {
  const ms = useSyncExternalStore(
    everyMinute,
    () => (clock ||= Date.now()),
    () => 0,
  );
  return ms ? new Date(ms) : null;
}
