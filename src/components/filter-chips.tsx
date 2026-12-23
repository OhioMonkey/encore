import { Icon } from "./icons";

/** Shows every filter that's on, each one a tap away from off. */
export function FilterChips({
  on,
  onClear,
}: {
  on: { text: string; off: () => void }[];
  onClear: () => void;
}) {
  if (on.length === 0) return null;
  return (
    <ul aria-label="Filters that are on" className="no-print mb-3 flex flex-wrap items-center gap-2">
      {on.map((f) => (
        <li key={f.text}>
          <button className="btn rounded-full border-cyan px-3 text-cyan" onClick={f.off}>
            <span className="sr-only">Remove filter: </span>
            {f.text}
            <Icon name="cross" />
          </button>
        </li>
      ))}
      {on.length > 1 && (
        <li>
          <button className="link min-h-11 px-2" onClick={onClear}>
            Clear all
          </button>
        </li>
      )}
    </ul>
  );
}
