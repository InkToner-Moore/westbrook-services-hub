// Visits by weekday and hour: a grid of cells in one hue, darker for busier. Tap or
// focus a cell for its number; the table twin has every value.
import { useState } from 'react';
import { fmt, hourLabel, WEEKDAY_NAMES } from './format';
import { EmptyNote } from './parts';

// GA4 numbers Sunday as 0; a shop week reads Monday first.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Heatmap({ cells, max }: { cells: number[][]; max: number }) {
  const [pick, setPick] = useState<{ day: number; hour: number } | null>(null);
  if (!max) return <EmptyNote>No visits in this period yet.</EmptyNote>;
  const value = (day: number, hour: number) => cells[day]?.[hour] || 0;
  return (
    <div>
      <div className="flex">
        <div className="w-8 shrink-0" />
        <div className="relative mb-1 h-4 flex-1 text-[11px] text-pub-muted" aria-hidden="true">
          {[0, 6, 12, 18].map((h) => (
            <span key={h} className="absolute" style={{ left: `${(h / 24) * 100}%` }}>{h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`}</span>
          ))}
        </div>
      </div>
      <div role="img" aria-label="Visits by weekday and hour. The table below has every value." className="space-y-0.5">
        {ORDER.map((day) => (
          <div key={day} className="flex items-center gap-0">
            <span className="w-8 shrink-0 text-[12px] text-pub-muted">{WEEKDAY_NAMES[day].slice(0, 3)}</span>
            <div className="flex flex-1 gap-0.5">
              {Array.from({ length: 24 }, (_, hour) => {
                const v = value(day, hour);
                const on = pick?.day === day && pick.hour === hour;
                return (
                  <button key={hour} type="button" tabIndex={-1}
                    aria-label={`${WEEKDAY_NAMES[day]} ${hourLabel(hour)}: ${v} visits`}
                    onClick={() => setPick({ day, hour })} onPointerEnter={() => setPick({ day, hour })}
                    className={`h-6 min-w-0 flex-1 rounded-[3px] ${on ? 'ring-2 ring-pub-ink' : ''}`}
                    style={{ background: v ? `color-mix(in srgb, var(--viz-1) ${Math.round(14 + (v / max) * 86)}%, var(--pub-paper))` : 'var(--pub-sunk)' }} />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-[13px] text-pub-muted">
        <span role="status" className="min-h-5 text-pub-ink">
          {pick ? `${WEEKDAY_NAMES[pick.day]} at ${hourLabel(pick.hour)}: ${fmt(value(pick.day, pick.hour))} visits` : 'Tap a square to see its number.'}
        </span>
        <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          Fewer
          <span className="h-2.5 w-16 rounded" style={{ background: 'linear-gradient(to right, color-mix(in srgb, var(--viz-1) 14%, var(--pub-paper)), var(--viz-1))' }} />
          More
        </span>
      </div>
      <details className="mt-1 text-[13px] text-pub-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-pub-ink">Show as a table</summary>
        <div className="max-h-56 overflow-auto rounded-lg border border-pub-edge">
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-pub-sunk text-pub-muted">
              <tr><th className="px-3 py-1.5 font-medium">Day</th><th className="px-3 py-1.5 font-medium">Busiest hours</th><th className="px-3 py-1.5 text-right font-medium">Visits</th></tr>
            </thead>
            <tbody>
              {ORDER.map((day) => {
                const row = cells[day] || [];
                const best = row.reduce((b, v, h) => (v > (row[b] || 0) ? h : b), 0);
                return (
                  <tr key={day} className="border-t border-pub-edge text-pub-ink">
                    <td className="px-3 py-1.5">{WEEKDAY_NAMES[day]}</td>
                    <td className="px-3 py-1.5">{row[best] ? hourLabel(best) : 'None'}</td>
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums">{fmt(row.reduce((a, b) => a + b, 0))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
