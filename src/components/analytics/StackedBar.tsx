// One whole split into parts: a single 100% bar (28px, 2px gaps), the share printed
// inside a part only where it fits, and a legend that names every part.
import { useState } from 'react';
import { fmt, pct } from './format';

export interface Part { key: string; label: string; value: number }

// Three validated categorical slots, then a neutral for the rest.
const SLOTS = [
  { fill: 'var(--viz-1)', ink: 'var(--viz-1-ink)' },
  { fill: 'var(--viz-2)', ink: 'var(--viz-2-ink)' },
  { fill: 'var(--viz-3)', ink: 'var(--viz-3-ink)' },
];
const OTHER = { fill: 'var(--viz-other)', ink: 'var(--viz-other-ink)' };

export function StackedBar({ parts, name }: { parts: Part[]; name: string }) {
  const [active, setActive] = useState<string | null>(null);
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((sum, p) => sum + p.value, 0);
  if (total === 0) return null;
  const colour = (i: number) => (i < SLOTS.length ? SLOTS[i] : OTHER);
  const summary = shown.map((p) => `${p.label} ${pct(p.value / total)}`).join(', ');
  return (
    <div>
      <div role="img" aria-label={`${name}: ${summary}`} className="flex h-7 w-full gap-0.5" onPointerLeave={() => setActive(null)}>
        {shown.map((p, i) => {
          const share = p.value / total;
          const c = colour(i);
          return (
            <div key={p.key} title={`${p.label}: ${fmt(p.value)} (${pct(share)})`}
              onPointerEnter={() => setActive(p.key)}
              className="flex min-w-0 items-center overflow-hidden rounded px-2 text-[12px] font-semibold transition-opacity"
              style={{ width: `${share * 100}%`, background: c.fill, color: c.ink, opacity: active && active !== p.key ? 0.55 : 1 }}>
              {share >= 0.14 && <span className="whitespace-nowrap">{pct(share)}</span>}
            </div>
          );
        })}
      </div>
      <ul className="mt-3 grid gap-y-1.5">
        {shown.map((p, i) => (
          <li key={p.key} className="flex items-center justify-between gap-3 text-[14px]">
            <span className="flex min-w-0 items-center gap-2 text-pub-ink">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: colour(i).fill }} aria-hidden="true" />
              <span className="truncate">{p.label}</span>
            </span>
            <span className="shrink-0 font-mono text-[14px] tabular-nums text-pub-ink">
              {fmt(p.value)} <span className="text-pub-muted">{pct(p.value / total)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
