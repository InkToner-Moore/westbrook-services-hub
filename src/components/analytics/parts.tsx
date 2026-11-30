// Small building blocks shared by the Analytics tabs: cards, KPI tiles, deltas,
// ranked lists and loading skeletons.
import { type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { compact, delta, fmt } from './format';

export function Card({ title, description, action, children, className = '' }: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`viz rounded-2xl border border-pub-edge bg-pub-paper p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="font-display text-[18px] font-semibold leading-tight text-pub-ink">{title}</h3>}
            {description && <p className="mt-0.5 text-[13px] leading-snug text-pub-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const EmptyNote = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl bg-pub-sunk px-3 py-4 text-center text-[14px] text-pub-muted">{children}</p>
);

// The change since the period before: an arrow and a number, so it reads without
// colour. `upIsGood` false flips the colour (bounce rate, search position).
export function Delta({ current, previous, upIsGood = true, label = 'vs before' }: {
  current: number;
  previous: number;
  upIsGood?: boolean;
  label?: string;
}) {
  const d = delta(current, previous);
  if (d.kind === 'none') return <span className="text-[12px] text-pub-muted">No change data yet</span>;
  if (d.kind === 'new') return <span className="text-[12px] font-medium text-pub-muted">New, nothing {label.replace('vs ', '')}</span>;
  if (d.kind === 'flat') {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] text-pub-muted">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" /> No change {label}
      </span>
    );
  }
  const good = (d.kind === 'up') === upIsGood;
  const Icon = d.kind === 'up' ? ArrowUp : ArrowDown;
  const shown = d.percent >= 100 ? Math.round(d.percent) : Math.round(d.percent * 10) / 10;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-[12px] text-pub-muted">
      <span className={`inline-flex items-center gap-0.5 font-semibold ${good ? 'text-pub-open' : 'text-pub-error'}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only">{d.kind === 'up' ? 'Up' : 'Down'}</span>
        {shown}%
      </span>
      {label}
    </span>
  );
}

export function StatTile({ label, value, previous, current, upIsGood = true, note, format }: {
  label: string;
  value?: string;
  current?: number;
  previous?: number;
  upIsGood?: boolean;
  note?: string;
  format?: (n: number) => string;
}) {
  const shown = value ?? (current !== undefined ? (format ? format(current) : compact(current)) : '');
  return (
    <div className="viz min-w-0 rounded-2xl border border-pub-edge bg-pub-paper p-3.5 sm:p-4">
      <p className="text-[13px] font-medium text-pub-muted">{label}</p>
      <p className="mt-1.5 font-sans text-[30px] font-semibold leading-none text-pub-ink sm:text-[34px]">{shown}</p>
      <div className="mt-2 min-h-[18px]">
        {current !== undefined && previous !== undefined
          ? <Delta current={current} previous={previous} upIsGood={upIsGood} />
          : note && <span className="text-[12px] text-pub-muted">{note}</span>}
      </div>
    </div>
  );
}

export interface RankRow {
  key: string;
  label: string;
  sub?: string;
  value: number;
  // Shown instead of the number when given (a percentage, for instance).
  display?: string;
}

// A ranked list: one hue, the bar scaled to the largest value, numbers in text ink.
export function RankList({ rows, empty, unit }: { rows: RankRow[]; empty: string; unit?: string }) {
  if (rows.length === 0 || rows.every((r) => r.value === 0)) return <EmptyNote>{empty}</EmptyNote>;
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="divide-y divide-pub-edge">
      {rows.map((r) => {
        const width = max > 0 ? Math.max(2, Math.round((r.value / max) * 100)) : 0;
        return (
          <li key={r.key} className="py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-[15px] text-pub-ink" title={r.label}>
                {r.label}
                {r.sub && <span className="ml-2 text-[13px] text-pub-muted">{r.sub}</span>}
              </span>
              <span className="shrink-0 font-mono text-[15px] tabular-nums text-pub-ink">
                {r.display ?? fmt(r.value)}{unit && <span className="ml-1 text-[12px] text-pub-muted">{unit}</span>}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-pub-sunk" aria-hidden="true">
              {width > 0 && <div className="h-2 rounded-full" style={{ width: `${width}%`, background: 'var(--viz-1)' }} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`viz-skeleton ${className}`} aria-hidden="true" />
);

export function ReportSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading the numbers">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[104px] rounded-2xl" />)}
      </div>
      <Skeleton className="h-[270px] rounded-2xl" />
      <Skeleton className="h-[200px] rounded-2xl" />
      <span className="sr-only">Loading the numbers</span>
    </div>
  );
}
