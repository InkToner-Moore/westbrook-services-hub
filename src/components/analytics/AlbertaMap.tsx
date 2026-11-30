// Visitors by city on a hand-drawn map of Alberta: a rough outline, a bubble per
// known city sized by visitors, and a marker for the shop. The list beside it carries
// the same numbers, so the drawing is decoration for anyone who cannot see it.
import { useMemo, useState } from 'react';
import { SegmentedTabs } from '@/components/shell/ToolPage';
import { fmt } from './format';
import { ALBERTA, CITY_COORDS, SHOP, VIEWS, makeProjection, type MapView } from './geo';
import { EmptyNote } from './parts';

export interface CityRow { city: string; region: string; country: string; users: number }

const W = 320;
const H = 300;

export function AlbertaMap({ cities }: { cities: CityRow[] }) {
  const [viewKey, setViewKey] = useState<MapView['key']>('calgary');
  const view = VIEWS.find((v) => v.key === viewKey) || VIEWS[0];
  const proj = useMemo(() => makeProjection(view, W, H), [view]);

  // A city name is enough to place it; the few that exist in two provinces are rare here.
  const known = cities.filter((c) => CITY_COORDS[c.city] && c.city !== '(not set)');
  const drawn = known.filter((c) => proj.inside(CITY_COORDS[c.city])).sort((a, b) => b.users - a.users);
  const hidden = cities.filter((c) => !drawn.includes(c));
  const hiddenUsers = hidden.reduce((sum, c) => sum + c.users, 0);
  const max = Math.max(1, ...drawn.map((c) => c.users));
  const radius = (users: number) => 5 + Math.sqrt(users / max) * (viewKey === 'calgary' ? 22 : 16);
  const outline = ALBERTA.map((p) => proj.point(p)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('') + 'Z';
  const shop = proj.point(SHOP);
  const labelled = new Set(drawn.slice(0, viewKey === 'calgary' ? 4 : 2).map((c) => c.city));

  if (cities.length === 0) return <EmptyNote>No locations in this period yet.</EmptyNote>;
  return (
    <div>
      <SegmentedTabs<MapView['key']> size="sm" label="Map area" value={viewKey} onChange={setViewKey}
        options={VIEWS.map((v) => ({ value: v.key, label: v.label }))} />
      <div className="mt-3 overflow-hidden rounded-xl bg-pub-sunk">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-[300px] w-full max-w-[420px]" aria-hidden="true">
          <path d={outline} fill="var(--pub-paper)" stroke="var(--pub-edge)" strokeWidth={1.5} />
          {drawn.map((c) => {
            const p = proj.point(CITY_COORDS[c.city]);
            const r = radius(c.users);
            return (
              <g key={c.city}>
                <circle cx={p.x} cy={p.y} r={r} fill="var(--viz-1)" fillOpacity={0.5} stroke="var(--pub-paper)" strokeWidth={2}>
                  <title>{`${c.city}: ${fmt(c.users)}`}</title>
                </circle>
                {labelled.has(c.city) && (
                  <text x={p.x} y={p.y - r - 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--pub-ink)"
                    stroke="var(--pub-paper)" strokeWidth={3} paintOrder="stroke">{c.city}</text>
                )}
              </g>
            );
          })}
          {proj.inside(SHOP) && (
            <g>
              <rect x={shop.x - 5} y={shop.y - 5} width={10} height={10} transform={`rotate(45 ${shop.x} ${shop.y})`}
                fill="var(--pub-ink)" stroke="var(--pub-paper)" strokeWidth={2} />
              <text x={shop.x + 10} y={shop.y + 4} fontSize={11} fontWeight={600} fill="var(--pub-ink)"
                stroke="var(--pub-paper)" strokeWidth={3} paintOrder="stroke">Shop</text>
            </g>
          )}
        </svg>
      </div>
      <p className="mt-2 text-[13px] text-pub-muted">
        Bigger circles are more visitors. The diamond is the shop in Westbrook Mall.
        {hiddenUsers > 0 && ` ${fmt(hiddenUsers)} more ${hiddenUsers === 1 ? 'visitor is' : 'visitors are'} outside this view, see the list.`}
      </p>
    </div>
  );
}
