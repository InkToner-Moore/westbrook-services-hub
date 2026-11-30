import type { AnalyticsReport } from '@/lib/siteAnalytics';
import { AlbertaMap } from './AlbertaMap';
import { CITY_COORDS } from './geo';
import { StackedBar } from './StackedBar';
import { Card, EmptyNote, RankList } from './parts';

const DEVICE: Record<string, string> = { mobile: 'Phone', desktop: 'Computer', tablet: 'Tablet', 'smart tv': 'Smart TV' };
const KIND: Record<string, string> = { new: 'First visit', returning: 'Came back' };

export function AudienceTab({ data }: { data: AnalyticsReport }) {
  const kinds = data.newVsReturning.filter((r) => KIND[r.type]);
  const cities = data.geography.filter((c) => c.city && c.city !== '(not set)');
  const unknown = data.geography.filter((c) => !c.city || c.city === '(not set)').reduce((a, c) => a + c.users, 0);
  const known = cities.filter((c) => CITY_COORDS[c.city]);
  const elsewhere = cities.filter((c) => !CITY_COORDS[c.city]);
  const place = (c: (typeof cities)[number]) => ({
    key: `${c.city}|${c.region}|${c.country}`,
    label: c.city,
    sub: c.region && c.region !== '(not set)' && c.region !== c.city ? c.region : c.country,
    value: c.users,
  });
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Card title="New and returning" description="Visitors who had been here before">
          {kinds.length ? <StackedBar name="New and returning visitors" parts={kinds.map((r) => ({ key: r.type, label: KIND[r.type], value: r.users }))} />
            : <EmptyNote>No visitors in this period yet.</EmptyNote>}
        </Card>
        <Card title="Devices" description="What people use to visit">
          {data.devices.length ? <StackedBar name="Devices" parts={data.devices.map((d) => ({ key: d.device, label: DEVICE[d.device] || d.device, value: d.users }))} />
            : <EmptyNote>No visitors in this period yet.</EmptyNote>}
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Card title="Systems" description="Operating system">
          <RankList empty="Nothing yet." rows={data.operatingSystems.map((o) => ({ key: o.name, label: o.name, value: o.users }))} />
        </Card>
        <Card title="Browsers">
          <RankList empty="Nothing yet." rows={data.browsers.map((o) => ({ key: o.name, label: o.name, value: o.users }))} />
        </Card>
      </div>

      <Card title="Where visitors are" description="Cities, by visitors">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          <AlbertaMap cities={cities} />
          <div>
            <RankList empty="No locations in this period yet." rows={known.map(place)} />
            {(elsewhere.length > 0 || unknown > 0) && (
              <div className="mt-4">
                <h4 className="text-[15px] font-semibold text-pub-ink">Elsewhere</h4>
                <RankList empty="" rows={[
                  ...elsewhere.map(place),
                  ...(unknown > 0 ? [{ key: 'unknown', label: 'Place not known', value: unknown }] : []),
                ]} />
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
