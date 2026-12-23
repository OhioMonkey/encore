"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { savedStore, useHasResults } from "@/lib/browser-store";
import { Icon } from "./icons";

const links = [
  { href: "/", label: "Match", icon: "spark", also: ["/questions", "/results"] },
  { href: "/resume", label: "Resume", icon: "resume", also: [] },
  { href: "/browse", label: "Browse", icon: "list", also: ["/browse", "/compare"] },
  { href: "/colleges", label: "Colleges", icon: "college", also: [] },
  { href: "/saved", label: "Saved", icon: "save", also: [] },
] as const;

/** A bar across the bottom on phones, and part of the header on bigger screens. */
export function Nav() {
  const path = usePathname();
  const saved = savedStore.use().length;
  const hasResults = useHasResults();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/40 bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0"
    >
      <ul className="flex sm:gap-1">
        {links.map((l) => {
          const here = path === l.href || l.also.some((a) => path.startsWith(a));
          return (
            <li key={l.href} className="flex-1">
              <Link
                href={l.href === "/" && hasResults ? "/results" : l.href}
                aria-current={here ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center text-xs font-medium hover:bg-quiet sm:min-h-11 sm:flex-row sm:gap-2 sm:rounded-btn sm:px-3 sm:text-[0.95rem] ${here ? "text-ink sm:underline sm:decoration-amber sm:decoration-2 sm:underline-offset-8" : "text-soft"}`}
              >
                <span className={`sm:hidden ${here ? "text-amber" : ""}`}>
                  <Icon name={l.icon} />
                </span>
                <span>
                  {l.label}
                  {l.href === "/saved" && saved > 0 && ` (${saved})`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
