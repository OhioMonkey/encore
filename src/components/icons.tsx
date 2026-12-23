/** Small line icons. They always sit beside text, so screen readers skip them. */
const paths = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  question: "M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5v.01",
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  cross: "M6 6l12 12M18 6L6 18",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5",
  save: "M7 4h10v16l-5-4-5 4z",
  list: "M4 6h16M4 12h16M4 18h16",
  spark: "M12 4v16M4 12h16M7 7l10 10M17 7L7 17",
  college: "M3 9l9-5 9 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16",
  resume: "M6 3h9l4 4v14H6zM9 9h4M9 13h7M9 17h7",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  share: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7",
  out: "M8 16L18 6M10 6h8v8",
} as const;

export function Icon({ name, fill = false }: { name: keyof typeof paths; fill?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill={fill ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

/** A graduation cap sitting on a lowercase "e", redrawn from our friend's logo sketch. */
export function Logo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="296 218 368 332"
      className={className}
      fill="none"
      strokeWidth="20"
      strokeLinejoin="round"
    >
      <path
        className="stroke-amber"
        d="M375 385L325 356Q297 338 325 320L464 240Q480 231 496 240L635 320Q663 338 635 356L606 372"
      />
      <path className="stroke-amber" strokeWidth="9" d="M648 342V404" />
      <path className="fill-amber stroke-amber" strokeWidth="8" d="M648 404L636 446H660Z" />
      <path className="stroke-cyan" d="M411 406L470 439Q480 445 490 439L578 389A105 105 0 1 0 571 482" />
    </svg>
  );
}
