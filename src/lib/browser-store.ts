"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { AREAS, type Win } from "./resume";
import { GRADES, INTERESTS, type Answers, type Confirmed, type Interest } from "./types";

const REMEMBER = "encore.remember";
/** Did the student ask us to keep their answers on this device? */
function isRemembering() {
  try {
    return window.localStorage.getItem(REMEMBER) === "yes";
  } catch {
    return false;
  }
}

/**
 * Small pieces of memory that live only in the student's browser.
 * "session" is forgotten when the tab closes, unless the student asks us to remember it. "local" stays until it's cleared.
 */
function createStore<T>(key: string, where: "session" | "local", schema: z.ZodType<T>, empty: T) {
  let cached: T | undefined;
  const listeners = new Set<() => void>();
  const storage = () => (where === "session" ? window.sessionStorage : window.localStorage);

  function read(): T {
    if (cached !== undefined) return cached;
    try {
      const parsed = schema.safeParse(
        JSON.parse(
          storage().getItem(key) ??
            (where === "session" && isRemembering() ? window.localStorage.getItem(key) : null) ??
            "null",
        ),
      );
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
      if (where === "session" && isRemembering()) window.localStorage.setItem(key, JSON.stringify(value));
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
      window.localStorage.removeItem(key);
    } catch {
      // Nothing was saved.
    }
  }

  return {
    read,
    write,
    clear,
    /** Keeps a copy that outlives the tab, or takes it away again. */
    keep(on: boolean) {
      if (on) window.localStorage.setItem(key, JSON.stringify(read()));
      else window.localStorage.removeItem(key);
    },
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
/** What a resume shows, minus names and contact details. The file itself is never kept. */
export const winsStore = createStore<Win[]>(
  "encore.wins",
  "session",
  z.array(z.object({ area: z.enum(AREAS.map((a) => a.id)), text: z.string().max(200) })),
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

const remembered = [descriptionStore, interestsStore, useAiStore, answersStore, confirmedStore, winsStore];
const rememberListeners = new Set<() => void>();

/** Turns "remember my answers on this device" on or off. */
export function setRemember(on: boolean) {
  try {
    if (on) window.localStorage.setItem(REMEMBER, "yes");
    else window.localStorage.removeItem(REMEMBER);
    remembered.forEach((s) => s.keep(on));
  } catch {
    // Storage is blocked, so there's nothing to keep.
  }
  rememberListeners.forEach((l) => l());
}
export const useRemember = () =>
  useSyncExternalStore(
    (l) => {
      rememberListeners.add(l);
      return () => rememberListeners.delete(l);
    },
    isRemembering,
    () => false,
  );

/** True once there's enough to show results. */
export function useHasResults() {
  const answers = answersStore.use();
  const hasProject = descriptionStore.use().trim() !== "";
  const interested = interestsStore.use().length > 0;
  return !!answers && (hasProject ? answers.hasProject : interested);
}

export function clearEverything() {
  setRemember(false);
  [
    descriptionStore,
    interestsStore,
    useAiStore,
    answersStore,
    confirmedStore,
    compareStore,
    savedStore,
    winsStore,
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
