// Builds src/data/india-dots.json: a dotted India map (public-domain Natural Earth 50m outline via world-atlas).
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)));
const india = feature(topo, topo.objects.countries).features.find(f => f.properties.name === 'India');
const polys = india.geometry.type === 'Polygon' ? [india.geometry.coordinates] : india.geometry.coordinates;
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const inside = (x, y) => polys.some(p => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h)));
const B = { lonMin: 68, lonMax: 97.5, latMin: 6.5, latMax: 37.2 }, step = 0.42, dots = [];
for (let lat = B.latMax; lat >= B.latMin; lat -= step) for (let lon = B.lonMin; lon <= B.lonMax; lon += step) if (inside(lon, lat)) dots.push([+lon.toFixed(2), +lat.toFixed(2)]);
writeFileSync(new URL('../src/data/india-dots.json', import.meta.url), JSON.stringify({ bounds: B, step, dots }));
console.log('dots', dots.length);
