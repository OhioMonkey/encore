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

export function Logo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 72" className="h-7 w-auto" xmlns="http://www.w3.org/2000/svg">
      <path
        fill="#FFC53D"
        d="M10 0H86A10 10 0 0 1 96 10V27A9 9 0 0 0 96 45V62A10 10 0 0 1 86 72H10A10 10 0 0 1 0 62V45A9 9 0 0 0 0 27V10A10 10 0 0 1 10 0Z"
      />
      <g fill="#12312B">
        <circle cx="32" cy="28" r="5" />
        <circle cx="32" cy="44" r="5" />
        <rect x="43" y="16" width="5" height="40" />
        <rect x="54" y="16" width="13" height="40" />
      </g>
    </svg>
  );
}
