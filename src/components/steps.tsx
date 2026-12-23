const STEPS = ["What you're into", "Quick questions", "Your matches"];

export function Steps({ now }: { now: 1 | 2 | 3 }) {
  return (
    <div className="mb-6">
      <p className="text-sm font-semibold text-soft">
        Step {now} of 3: {STEPS[now - 1]}
      </p>
      <div aria-hidden="true" className="mt-2 flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i < now ? "bg-cyan" : "bg-quiet"}`} />
        ))}
      </div>
    </div>
  );
}
