// A line and soft area chart for one metric over time: this period solid, the period
// before dashed and muted, both on ONE axis. A crosshair snaps to the nearest point
// under a finger, pointer or arrow keys, and one tooltip reads both values.
import { useEffect, useMemo, useRef, useState } from 'react';
import { compact, fmt } from './format';

interface Props {
  labels: string[];
  previousLabels: string[];
  current: (number | null)[];
  previous: (number | null)[];
  // The words for the readout: "Visitors", "Clicks".
  metric: string;
  // How a label shows on the axis and in the tooltip.
  axisLabel: (label: string, index: number) => string;
  tipLabel: (label: string, previous?: boolean) => string;
  height?: number;
  currentName?: string;
  previousName?: string;
}

const M = { top: 10, right: 12, bottom: 24, left: 34 };

// The axis top: four equal whole-number steps of 1, 2 or 5 x 10^k, so every tick
// label is a round number (0, 5, 10, 15, 20 rather than 0, 3, 5, 8, 10).
function niceMax(value: number): number {
  const raw = Math.max(1, value / 4);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((st) => st >= raw && Number.isInteger(st)) ?? Math.ceil(raw);
  return step * 4;
}

export function TrendChart({
  labels, previousLabels, current, previous, metric, axisLabel, tipLabel, height = 210,
  currentName = 'This period', previousName = 'Before',
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const node = wrap.current;
    if (!node) return;
    setWidth(node.clientWidth || 340);
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry.contentRect.width))));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const n = labels.length;
  const plotW = width - M.left - M.right;
  const plotH = height - M.top - M.bottom;
  const max = useMemo(
    () => niceMax(Math.max(0, ...current.map((v) => v ?? 0), ...previous.map((v) => v ?? 0))),
    [current, previous],
  );
  const x = (i: number) => M.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => M.top + plotH - (v / max) * plotH;

  const path = (values: (number | null)[]) => {
    let d = '';
    let pen = false;
    values.forEach((v, i) => {
      if (v === null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const lastCurrent = current.reduce<number>((acc, v, i) => (v === null ? acc : i), -1);
  const area = lastCurrent > 0
    ? `${path(current.slice(0, lastCurrent + 1))}L${x(lastCurrent).toFixed(1)} ${y(0)}L${x(0).toFixed(1)} ${y(0)}Z`
    : '';

  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const xTickCount = width < 420 ? 4 : 6;
  const xTicks = n <= 1 ? [0] : Array.from({ length: Math.min(xTickCount, n) }, (_, i) => Math.round((i / (Math.min(xTickCount, n) - 1)) * (n - 1)));

  const pick = (clientX: number) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || n === 0) return;
    const rel = (clientX - box.left - M.left) / plotW;
    setActive(Math.min(n - 1, Math.max(0, Math.round(rel * (n - 1)))));
  };
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? n) - 1));
    else if (event.key === 'ArrowRight') setActive((a) => Math.min(n - 1, (a ?? -1) + 1));
    else if (event.key === 'Escape') setActive(null);
    else return;
    event.preventDefault();
  };

  const curValue = active !== null ? current[active] : null;
  const prevValue = active !== null ? previous[active] : null;
  const tipLeft = active !== null ? Math.min(Math.max(x(active), 80), width - 80) : 0;

  return (
    <div>
      <div ref={wrap} className="relative select-none" style={{ height }}>
        <svg width={width} height={height} role="img" tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)}
          aria-label={`${metric} over time. Use the table below for every value.`}
          className="block touch-pan-y overflow-visible rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-pub-accent"
          onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--pub-edge)" strokeWidth={1} />
              <text x={M.left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--pub-muted)">{compact(t)}</text>
            </g>
          ))}
          {xTicks.map((i, k) => (
            <text key={i} x={x(i)} y={height - 6} fontSize={11} fill="var(--pub-muted)"
              textAnchor={k === 0 ? 'start' : k === xTicks.length - 1 ? 'end' : 'middle'}>
              {axisLabel(labels[i], i)}
            </text>
          ))}
          {area && <path d={area} fill="var(--viz-1)" opacity={0.1} />}
          <path d={path(previous)} fill="none" stroke="var(--viz-prev)" strokeWidth={2} strokeDasharray="5 4"
            strokeLinejoin="round" strokeLinecap="round" />
          <path d={path(current)} fill="none" stroke="var(--viz-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + plotH} stroke="var(--pub-muted)" strokeWidth={1} opacity={0.6} />
              {prevValue !== null && <circle cx={x(active)} cy={y(prevValue)} r={4} fill="var(--viz-prev)" stroke="var(--pub-paper)" strokeWidth={2} />}
              {curValue !== null && <circle cx={x(active)} cy={y(curValue)} r={4.5} fill="var(--viz-1)" stroke="var(--pub-paper)" strokeWidth={2} />}
            </g>
          )}
        </svg>
        {active !== null && (
          <div role="status" className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-pub-edge bg-pub-paper px-3 py-2 shadow-lg"
            style={{ left: tipLeft }}>
            <p className="whitespace-nowrap text-[12px] text-pub-muted">{tipLabel(labels[active])}</p>
            <p className="mt-1 flex items-center gap-2 whitespace-nowrap text-[13px] text-pub-muted">
              <span className="h-0.5 w-3.5 rounded" style={{ background: 'var(--viz-1)' }} aria-hidden="true" />
              <span className="text-[15px] font-semibold text-pub-ink">{curValue === null ? 'Not yet' : fmt(curValue)}</span>
              {currentName}
            </p>
            <p className="mt-0.5 flex items-center gap-2 whitespace-nowrap text-[13px] text-pub-muted">
              <span className="h-0.5 w-3.5 rounded border-t-2 border-dashed" style={{ borderColor: 'var(--viz-prev)' }} aria-hidden="true" />
              <span className="text-[15px] font-semibold text-pub-ink">{prevValue === null ? 'None' : fmt(prevValue)}</span>
              {previousName}
              <span className="text-[12px]">{previousLabels[active] ? `(${tipLabel(previousLabels[active], true)})` : ''}</span>
            </p>
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-pub-muted">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-4 rounded" style={{ background: 'var(--viz-1)' }} aria-hidden="true" />{currentName}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-4 border-t-2 border-dashed" style={{ borderColor: 'var(--viz-prev)' }} aria-hidden="true" />{previousName}
        </span>
      </div>
      <details className="mt-2 text-[13px] text-pub-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-pub-ink">Show as a table</summary>
        <div className="max-h-56 overflow-auto rounded-lg border border-pub-edge">
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-pub-sunk text-pub-muted">
              <tr><th className="px-3 py-1.5 font-medium">When</th><th className="px-3 py-1.5 text-right font-medium">{currentName}</th><th className="px-3 py-1.5 text-right font-medium">{previousName}</th></tr>
            </thead>
            <tbody>
              {labels.map((label, i) => (
                <tr key={label} className="border-t border-pub-edge text-pub-ink">
                  <td className="px-3 py-1.5">{tipLabel(label)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{current[i] === null ? '' : fmt(current[i] as number)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums">{fmt(previous[i] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
