// Hand-built map data: where cities are, and a rough outline of Alberta. No tiles,
// no library. Coordinates are [latitude, longitude]. Cities missing here are listed
// by name instead of drawn.

export const SHOP: [number, number] = [51.0426, -114.1446]; // Westbrook Mall

export const CITY_COORDS: Record<string, [number, number]> = {
  Calgary: [51.0447, -114.0719], Airdrie: [51.2917, -114.0144], Cochrane: [51.1894, -114.4669],
  Chestermere: [51.0501, -113.823], Okotoks: [50.7251, -113.9745], 'High River': [50.5792, -113.8742],
  Strathmore: [51.0392, -113.4011], Canmore: [51.0884, -115.3579], Banff: [51.1784, -115.5708],
  'Red Deer': [52.2681, -113.8112], Edmonton: [53.5461, -113.4938], Lethbridge: [49.6935, -112.8418],
  'Medicine Hat': [50.0405, -110.6764], Olds: [51.7933, -114.1062], Didsbury: [51.6586, -114.1363],
  Crossfield: [51.4311, -114.0305], Beiseker: [51.3828, -113.5333], Carstairs: [51.56, -114.1],
  Innisfail: [52.0356, -113.9503], 'Black Diamond': [50.7, -114.2333], 'Turner Valley': [50.6714, -114.2763],
  'Bragg Creek': [50.9456, -114.5681], Langdon: [51.125, -113.66], Irricana: [51.3238, -113.6064],
  'Fort McMurray': [56.7267, -111.379], 'Grande Prairie': [55.1707, -118.7947], Lloydminster: [53.2783, -110.0053],
  Camrose: [53.0167, -112.8333], Leduc: [53.2594, -113.5492], 'St. Albert': [53.6305, -113.6256],
  'Sherwood Park': [53.5412, -113.2989], 'Spruce Grove': [53.5455, -113.9007], 'Cold Lake': [54.464, -110.1824],
  Brooks: [50.5642, -111.8985], Taber: [49.7847, -112.1507], 'Pincher Creek': [49.4861, -113.9519],
  Claresholm: [50.0242, -113.5833], Vulcan: [50.4044, -113.2506], Drumheller: [51.4633, -112.7086],
  Hinton: [53.4053, -117.5856], Jasper: [52.8737, -118.0814], Wetaskiwin: [52.9693, -113.3737],
  // Outside Alberta: known, but off this map, so they appear in the "elsewhere" list.
  Vancouver: [49.2827, -123.1207], Victoria: [48.4284, -123.3656], Kelowna: [49.888, -119.496],
  Kamloops: [50.6745, -120.3273], Surrey: [49.1913, -122.849], Burnaby: [49.2488, -122.9805],
  Toronto: [43.6532, -79.3832], Mississauga: [43.589, -79.6441], Ottawa: [45.4215, -75.6972],
  Montreal: [45.5017, -73.5673], Winnipeg: [49.8951, -97.1384], Regina: [50.4452, -104.6189],
  Saskatoon: [52.1332, -106.67], Halifax: [44.6488, -63.5752],
};

// Rough Alberta border, [lat, lon], clockwise from the south-west corner.
export const ALBERTA: [number, number][] = [
  [49.0, -114.06], [49.0, -110.0], [53.0, -110.0], [60.0, -110.0], [60.0, -120.0], [54.0, -120.0],
  [53.3, -119.3], [52.6, -118.5], [51.6, -117.5], [51.1, -116.5], [50.4, -115.7], [49.6, -114.7],
];

export interface MapView {
  key: 'calgary' | 'alberta';
  label: string;
  // [south, north, west, east]
  bounds: [number, number, number, number];
}

export const VIEWS: MapView[] = [
  { key: 'calgary', label: 'Calgary area', bounds: [50.45, 51.95, -115.75, -113.2] },
  { key: 'alberta', label: 'Alberta', bounds: [48.9, 60.1, -120.3, -109.8] },
];

// Equirectangular, with longitude shrunk by cos(latitude) so shapes look right.
export function makeProjection(view: MapView, width: number, height: number) {
  const [south, north, west, east] = view.bounds;
  const k = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const spanX = (east - west) * k;
  const spanY = north - south;
  const scale = Math.min(width / spanX, height / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  return {
    point: ([lat, lon]: [number, number]) => ({ x: offX + (lon - west) * k * scale, y: offY + (north - lat) * scale }),
    inside: ([lat, lon]: [number, number]) => lat >= south && lat <= north && lon >= west && lon <= east,
  };
}
