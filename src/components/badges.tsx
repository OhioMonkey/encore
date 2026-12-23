import { formatDate } from "@/lib/deadline";
import type { Status } from "@/lib/types";
import { Icon } from "./icons";

const STATUS = {
  enter: { text: "You can enter", icon: "check", color: "text-enter" },
  check: { text: "Check first", icon: "question", color: "text-check" },
  no: { text: "Not a match", icon: "cross", color: "text-soft" },
} as const;

const pill =
  "inline-flex items-center gap-1 rounded-full border-2 border-current bg-card py-0.5 pl-1.5 pr-3 font-semibold";

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS[status];
  return (
    <span className={`${pill} ${s.color}`}>
      <Icon name={s.icon} />
      {s.text}
    </span>
  );
}

export function ClosingSoonBadge() {
  return (
    <span className={`${pill} text-closing`}>
      <Icon name="clock" />
      Closing soon
    </span>
  );
}

export function OpensBadge({ date }: { date: string }) {
  return (
    <span className={`${pill} text-cyan`}>
      <Icon name="calendar" />
      Opens {formatDate(date)}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="inline-flex rounded-full bg-ink px-3 py-1 text-sm font-semibold text-page">
      Fake sample
    </span>
  );
}
