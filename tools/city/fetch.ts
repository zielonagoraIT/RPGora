/**
 * Downloads the city from OpenStreetMap and keeps only what the map builder uses.
 * Run it with `npm run city:fetch` when the real city changes, then review the difference.
 */
import { writeFileSync } from 'node:fs';
import { districts, type District } from '../../src/content/districts.ts';
import { inflateBounds, type OsmElement } from './osm.ts';

interface RawElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: { type: string; ref: number; role: string }[];
  tags?: Record<string, string>;
}

const USED_TAGS = [
  'amenity', 'area', 'artwork_type', 'building', 'building:levels', 'highway', 'landuse', 'layer',
  'leisure', 'location', 'man_made', 'name', 'natural', 'playground', 'surface', 'tunnel', 'width',
]; // prettier-ignore

async function fetchDistrict(district: District): Promise<void> {
  const { south, west, north, east } = inflateBounds(district, 30);
  const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${[west, south, east, north].join(',')}`;
  const response = await fetch(url, { headers: { 'User-Agent': 'rpgora-map-build' } });
  if (!response.ok) throw new Error(`OpenStreetMap answered ${String(response.status)}`);
  const { elements } = (await response.json()) as { elements: RawElement[] };

  const nodes = new Map(elements.filter((e) => e.type === 'node').map((e) => [e.id, e]));
  const ways = new Map(elements.filter((e) => e.type === 'way').map((e) => [e.id, e]));

  const line = (way: RawElement | undefined): [number, number][] =>
    (way?.nodes ?? []).flatMap((id) => {
      const node = nodes.get(id);
      return node?.lat && node.lon ? [[node.lat, node.lon] as [number, number]] : [];
    });

  const kept: OsmElement[] = [];
  for (const element of elements) {
    const tags = Object.fromEntries(
      USED_TAGS.flatMap((key) => (element.tags?.[key] ? [[key, element.tags[key]]] : [])),
    );
    if (Object.keys(tags).every((key) => key === 'name' || key === 'layer')) continue;
    let lines: [number, number][][];
    if (element.type === 'node') {
      lines = element.lat && element.lon ? [[[element.lat, element.lon]]] : [];
    } else if (element.type === 'way') {
      lines = [line(element)];
    } else {
      if (element.tags?.type !== 'multipolygon') continue;
      lines = (element.members ?? []).flatMap((member) => {
        const points = line(ways.get(member.ref));
        return points.length ? [points] : [];
      });
    }
    if (lines.length) kept.push({ type: element.type, id: element.id, tags, lines });
  }

  kept.sort((a, b) => a.type.localeCompare(b.type) || a.id - b.id);
  const rows = kept.map((element) => `    ${JSON.stringify(element)}`).join(',\n');
  writeFileSync(
    `data/osm/${district.id}.json`,
    `{
  "attribution": "© OpenStreetMap contributors",
  "licence": "https://opendatacommons.org/licenses/odbl/1-0/",
  "source": ${JSON.stringify(url)},
  "elements": [
${rows}
  ]
}
`,
  );
  console.log(`Kept ${String(kept.length)} of ${String(elements.length)} elements`);
}

// With names of districts, only those are downloaded.
const wanted = process.argv.slice(2);
for (const district of districts) {
  if (wanted.length === 0 || wanted.includes(district.id)) await fetchDistrict(district);
}
