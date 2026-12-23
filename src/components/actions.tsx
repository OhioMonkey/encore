"use client";

import { compareStore, savedStore } from "@/lib/browser-store";
import { makeCalendarFile } from "@/lib/calendar";
import type { Competition } from "@/lib/schema";
import { Icon } from "./icons";
import { toast } from "./toast";

/** Every button names its contest for screen readers, because lists repeat the same buttons. */
const For = ({ c }: { c: Competition }) => <span className="sr-only"> {c.name}</span>;

export function SaveButton({ c, small = false }: { c: Competition; small?: boolean }) {
  const saved = savedStore.use();
  const isSaved = saved.some((s) => s.id === c.id);
  function toggle() {
    const before = savedStore.read();
    if (isSaved) {
      savedStore.write(before.filter((s) => s.id !== c.id));
      toast("Removed from Saved", () => savedStore.write(before));
    } else {
      savedStore.write([...before, { id: c.id, progress: "Thinking about it", done: [] }]);
      toast("Saved on this device");
    }
  }
  return (
    <button
      className={small ? "btn size-11 shrink-0 border-transparent p-0" : "btn"}
      aria-pressed={isSaved}
      onClick={toggle}
    >
      <Icon name="save" fill={isSaved} />
      <span className={small ? "sr-only" : undefined}>{isSaved ? "Saved" : "Save"}</span>
      <For c={c} />
    </button>
  );
}

export function CompareButton({ c }: { c: Competition }) {
  const picked = compareStore.use();
  const isPicked = picked.includes(c.id);
  function toggle() {
    if (isPicked) compareStore.write(picked.filter((id) => id !== c.id));
    else if (picked.length >= 3) toast("You can compare up to 3. Take one out first.");
    else compareStore.write([...picked, c.id]);
  }
  return (
    <button className="btn" aria-pressed={isPicked} onClick={toggle}>
      {isPicked ? "Comparing" : "Compare"}
      <For c={c} />
    </button>
  );
}

export function CalendarButton({ c }: { c: Competition }) {
  if (!c.deadline.date || !c.deadline.time || !c.deadline.timeZone) return null;
  function download() {
    const file = makeCalendarFile(c, new Date());
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${c.id}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Calendar file ready. Open it to add the deadline.");
  }
  return (
    <button className="btn" onClick={download}>
      <Icon name="calendar" />
      Add to calendar
      <For c={c} />
    </button>
  );
}

export function ShareButton({ c }: { c: Competition }) {
  async function share() {
    const url = `${window.location.origin}/browse/${c.id}`;
    try {
      if (navigator.share) await navigator.share({ title: c.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch (error) {
      // Closing the share menu also lands here, and that isn't a problem.
      if (!(error instanceof DOMException && error.name === "AbortError")) toast(`Copy this link: ${url}`);
    }
  }
  return (
    <button className="btn" onClick={share}>
      <Icon name="share" />
      Share
      <For c={c} />
    </button>
  );
}
