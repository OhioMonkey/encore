"use client";

import { useEffect, useSyncExternalStore } from "react";

type Toast = { id: number; text: string; undo?: () => void };

let current: Toast | null = null;
const listeners = new Set<() => void>();
const set = (toast: Toast | null) => {
  current = toast;
  listeners.forEach((l) => l());
};

/** Shows a short message at the top of the screen, clear of the compare bar, with an optional Undo button. */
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
      className="no-print pointer-events-none fixed inset-x-4 top-4 z-40 flex justify-center"
    >
      {shown && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-btn border border-cyan bg-quiet px-4 py-2 shadow-lg">
          <span>{shown.text}</span>
          {shown.undo && (
            <button
              className="min-h-9 font-semibold text-cyan underline underline-offset-4"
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
