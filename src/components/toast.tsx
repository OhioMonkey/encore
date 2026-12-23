"use client";

import { useEffect, useSyncExternalStore } from "react";

type Toast = { id: number; text: string; undo?: () => void };

let current: Toast | null = null;
const listeners = new Set<() => void>();
const set = (toast: Toast | null) => {
  current = toast;
  listeners.forEach((l) => l());
};

/** Shows a short message at the bottom of the screen, with an optional Undo button. */
export function toast(text: string, undo?: () => void) {
  set({ id: Date.now(), text, undo });
}

export function Toaster() {
  const shown = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );

  useEffect(() => {
    if (!shown) return;
    // Longer when there's something to press.
    const timer = setTimeout(() => set(null), shown.undo ? 10_000 : 5_000);
    return () => clearTimeout(timer);
  }, [shown]);

  return (
    <div
      role="status"
      className="no-print pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center sm:bottom-6"
    >
      {shown && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-btn bg-ink px-4 py-2 text-white shadow-lg">
          <span>{shown.text}</span>
          {shown.undo && (
            <button
              className="min-h-9 font-semibold text-sun underline underline-offset-4 focus-visible:outline-sun"
              onClick={() => {
                shown.undo?.();
                set(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
