/** Small horizontal step indicator. `current` is 0-indexed. */
export function StepDots({ count, current }: { count: number; current: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Step ${current + 1} of ${count}`}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full transition-all ${
            i === current ? "w-8 bg-accent" : "w-4 bg-rule-strong"
          }`}
          aria-hidden
        />
      ))}
    </div>
  );
}
