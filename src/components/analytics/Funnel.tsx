// Visitors narrowing step by step: one bar per step, scaled to the first, with the
// share of the step before it printed beside the count.
import { fmt, pct } from './format';
import { EmptyNote } from './parts';

export function Funnel({ steps }: { steps: { key: string; label: string; users: number }[] }) {
  if (steps.length === 0 || steps[0].users === 0) return <EmptyNote>No visitors in this period yet.</EmptyNote>;
  const top = steps[0].users;
  return (
    <ol className="space-y-3.5">
      {steps.map((s, i) => {
        const width = Math.max(s.users > 0 ? 1.5 : 0, (s.users / top) * 100);
        const step = i === 0 ? null : steps[i - 1].users > 0 ? s.users / steps[i - 1].users : 0;
        return (
          <li key={s.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-[15px] text-pub-ink">{s.label}</span>
              <span className="shrink-0 text-[15px] text-pub-ink">
                <span className="font-semibold tabular-nums">{fmt(s.users)}</span>
                {step !== null && <span className="ml-2 text-[13px] text-pub-muted">{pct(step)} of the step before</span>}
              </span>
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-pub-sunk" aria-hidden="true">
              <div className="h-3 rounded-full" style={{ width: `${width}%`, background: 'var(--viz-1)' }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
