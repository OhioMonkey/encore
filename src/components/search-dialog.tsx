"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { competitions } from "@/lib/competitions";
import { Icon } from "./icons";

const places = [
  { label: "Start a new match", hint: "Page", href: "/" },
  { label: "My results", hint: "Page", href: "/results" },
  { label: "Browse everything", hint: "Page", href: "/browse" },
  { label: "Saved", hint: "Page", href: "/saved" },
  { label: "How it works and privacy", hint: "Page", href: "/how-it-works" },
  ...competitions.map((c) => ({
    label: c.name,
    hint: c.kind === "scholarship" ? "Scholarship" : "Competition",
    href: `/browse/${c.id}`,
  })),
];

/** Jump-to search. Opens with the button, Ctrl+K or Cmd+K. */
export function SearchDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const found = places.filter((p) => p.label.toLowerCase().includes(query.trim().toLowerCase()));

  function open() {
    setQuery("");
    setActive(0);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(href: string) {
    dialog.current?.close();
    router.push(href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (found.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length;
      setActive(next);
      document.getElementById(`jump-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(found[active].href);
    }
  }

  return (
    <>
      <button className="btn" onClick={open} aria-keyshortcuts="Control+K Meta+K">
        <Icon name="search" />
        <span className="sr-only lg:not-sr-only">Search</span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search Encore"
        className="card m-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] p-3 text-ink backdrop:bg-black/70"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
      >
        <div className="flex gap-2">
          <input
            className="input"
            role="combobox"
            aria-label="Search pages and competitions"
            aria-expanded="true"
            aria-controls="jump-list"
            aria-activedescendant={found.length ? `jump-${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder="Search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <button className="btn" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <ul id="jump-list" role="listbox" aria-label="Results" className="mt-2 max-h-[50vh] overflow-y-auto">
          {found.map((p, i) => (
            <li
              key={p.href}
              id={`jump-${i}`}
              role="option"
              aria-selected={i === active}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-input px-3 ${i === active ? "bg-quiet" : ""}`}
              onMouseMove={() => setActive(i)}
              onClick={() => go(p.href)}
            >
              <span>{p.label}</span>
              <span className="text-sm text-soft">{p.hint}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={found.length ? "sr-only" : "p-3 text-soft"}>
          {found.length ? `${found.length} found` : "Nothing by that name."}
        </p>
      </dialog>
    </>
  );
}
