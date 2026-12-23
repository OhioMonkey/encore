/** Small line icons. They always sit beside text, so screen readers skip them. */
const paths = {
  chat: "M4 5h16v11H11l-4 4v-4H4z",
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
  coding: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  science: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9",
  math: "M4 8h7M7.5 4.5v7M14 8h6M5 15l5 5M10 15l-5 5M14 16h6M14 20h6",
  nature: "M5 19c0-9 5-14 15-14 0 10-5 14-12 14M5 21c1-5 4-8 9-10",
  art: "M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.5-2.5-1-2 0-3.5 2-3.5H18a3 3 0 0 0 3-3c0-5-4-9-9-9zM8 9v.01M12 7v.01M16 9v.01M7 13v.01",
  writing: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4",
  film: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  civics: "M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z",
  business: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  helping: "M12 20S4 15 4 9.5A4 4 0 0 1 12 7a4 4 0 0 1 8 2.5C20 15 12 20 12 20z",
  scholarship: "M2 10l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5M22 10v6",
  grant: "M12 3v18M16.5 7C15 5 8 5 8 8.5S16.5 12 16.5 15.5 9 19 7.5 17",
  competition: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v4M8 20h8",
  internship: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  program: "M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14",
  accelerator: "M12 15l-3-3c1-5 4-9 11-9 0 7-4 10-8 12zM9 12H5l3-4M12 15v4l4-3M5 16c-2 1-2 5-2 5s4 0 5-2",
  badge: "M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14L7 21l5-3 5 3-1.5-7",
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

/**
 * A graduation cap sitting on a lowercase "e", redrawn from our friend's logo sketch.
 * When the site loads, the "e" draws itself and the cap settles on it (see globals.css).
 */
export function Logo({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="296 218 368 332"
      className={`overflow-visible ${className}`}
      fill="none"
      strokeWidth="20"
      strokeLinejoin="round"
    >
      <g className="logo-cap">
        <path
          className="stroke-amber"
          d="M375 385L325 356Q297 338 325 320L464 240Q480 231 496 240L635 320Q663 338 635 356L606 372"
        />
        <g className="logo-tassel">
          <path className="stroke-amber" strokeWidth="9" d="M648 342V404" />
          <path className="fill-amber stroke-amber" strokeWidth="8" d="M648 404L636 446H660Z" />
        </g>
      </g>
      <path
        className="logo-e stroke-cyan"
        pathLength="100"
        d="M411 406L470 439Q480 445 490 439L578 389A105 105 0 1 0 571 482"
      />
    </svg>
  );
}
