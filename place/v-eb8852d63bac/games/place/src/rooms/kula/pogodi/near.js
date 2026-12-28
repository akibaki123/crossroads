// A CLICK ON THE GLOBE WHEN NOBODY PLAYS (Akiman, 28 Dec 10:55: "you click on some place on the world and it opens up that place of the world. Roughly the nearest picture that we have"). Pure but for `ask`: where there are photos at all (data/dots.bin),
// which town a spot lies by, and the few questions a click costs: one to Panoramax, two or so to Mapillary (mly.js); the nearest wins, one of our own list too. No answer: ours alone.
import { km } from './rule.js'; import { find as mapillary } from './mly.js';
export const NEAR = { SQUARE: 9, WAIT: 6000, PIXELS: 6, LEAST: 0.5 };   // km: a square with photos so near a click: it is asked round the click, else round the square; ms it may take; how many pixels of the globe a click reaches, and how many km at least
const RAD = Math.PI / 180;
export function readDots(b) { const A = new Uint8Array(b), L = []; let v = 0, sh = 0, was = 0; for (const x of A) { v |= (x & 127) << sh; if (x > 127) { sh += 7; continue; } was += v; v = sh = 0; const y = Math.floor(was / 4096) + 0.5, c = was % 4096 + 0.5; L.push([Math.atan(Math.sinh(Math.PI * (1 - y / 2048))) / RAD, c / 4096 * 360 - 180]); } return L; }
export function nearest(L, lat, lon, at = (p) => p) { let b = null, d = 1e9; for (const p of L) { const q = at(p); if (!q) continue; const e = km(lat, lon, q[0], q[1]); if (e < d) { d = e; b = p; } } return b && { p: b, km: d }; }

// the town a spot lies by: the nearest one on the same side of every border. names: names.json `p`; lines: readLines()
const cross = (a, b, c, d) => { const o = (p, q, r) => (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
export function townOf(names, lines, lat, lon, most = Infinity) {
  const c = Math.cos(lat * RAD), T = []; for (const p of names) { const y = (p[1] - lat) * 111.2, x = (((p[2] - lon + 540) % 360) - 180) * 111.2 * c, d = Math.hypot(x, y); if (d < 700) T.push([d, p]); } T.sort((a, b) => a[0] - b[0]); let first = null;
  const box = lines.filter((l) => l.kind < 2 && l.P.some((p) => Math.abs(p[0] - lat) < 7 && Math.abs(p[1] - lon) < 7 / Math.max(0.2, c)));
  for (const [d, p] of T.slice(0, 12)) { if (!first) first = { n: p[0], c: p[5], km: d }; let cut = 0; const a = [lat, lon], b = [p[1], p[2]]; for (const l of box) for (let i = 1; i < l.P.length; i++) if (cross(a, b, l.P[i - 1], l.P[i])) cut++; if (!cut) { first = { n: p[0], c: p[5], km: d }; break; } }
  return first && first.km <= most ? first : null;
}

export const address = (lat, lon, far) => `https://api.panoramax.xyz/api/search?place_position=${lon.toFixed(5)},${lat.toFixed(5)}&place_distance=0-${far}&limit=5&filter=field_of_view%3D360`;
const https = (u) => typeof u === 'string' && /^https:\/\/[^\s"'<>]{5,300}$/.test(u);
// the answer's photos, nearest to the click first
export function read(j, lat, lon) { const L = []; for (const f of (j && j.features) || []) { const g = f.geometry && f.geometry.coordinates, A = f.assets || {}, P = f.properties || {}; if (!g || !A.sd || !A.hd || !https(A.sd.href) || !https(A.hd.href) || !/^[0-9a-f-]{36}$/.test(f.id)) continue; const size = P['pers:interior_orientation'] && P['pers:interior_orientation'].sensor_array_dimensions; L.push({ id: f.id, lat: +g[1], lon: +g[0], soft: A.sd.href, sharp: A.hd.href, w: size && size[0] > 0 ? size[0] : 0, author: (f.providers && f.providers[0] && f.providers[0].name) || P['geovisio:producer'] || '?', licence: P.license || '', date: String(P.datetime || '').slice(0, 10), km: km(lat, lon, +g[1], +g[0]) }); } return L.sort((a, b) => a.km - b.km); }
// WHO IS ASKED, in this order: all the `live` ones at once, a question each; only if none of them has anything, those that aren't. Another one is one more entry: find(q) -> its photos in the shape `read` gives, or [].
// q: { lat, lon, reach, dots, dotsM (the squares with photos of Panoramax, of Mapillary), own (list.js), get, signal }
export const SOURCES = [
  { name: 'Panoramax', live: true, async find({ lat, lon, reach, dots, get, signal }) { const sq = nearest(dots, lat, lon); if (!sq) return []; const here = sq.km <= Math.max(NEAR.SQUARE, reach), at = here ? [lat, lon] : sq.p, r = await get(address(at[0], at[1], here ? Math.ceil(Math.max(20, reach + NEAR.SQUARE) * 1000) : 12000), { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); return r.ok ? read(await r.json(), lat, lon) : []; } },
  { name: 'Mapillary', live: true, find: (q) => mapillary(q, { nearest, km }) },
  { name: 'our own list', live: false, async find({ lat, lon, own, not }) { const b = own && own.nearest(lat, lon, not); return b ? [b] : []; } },
];
// how far a click reaches: some pixels of the globe as he sees it (Akiman, 28 Dec 11:31: "the inability to press exactly where you meant"). A photo within it is simply there. px: km of ground a pixel is
export const reachOf = (px) => Math.max(NEAR.LEAST, NEAR.PIXELS * px);
// -> the nearest photo, with `km` from the click and `there`: within the click's reach; or null. not(id): don't bring that one
export async function ask(lat, lon, { reach = NEAR.LEAST, dots = [], dotsM = [], own = null, not = () => false, signal, get = fetch, sources = SOURCES }) {
  const c = new AbortController(), stop = () => c.abort(), t = setTimeout(stop, NEAR.WAIT), q = { lat, lon, reach, dots, dotsM, own, not, get, signal: c.signal }; if (signal) signal.addEventListener('abort', stop); const all = async (L) => (await Promise.all(L.map((s) => s.find(q).catch(() => [])))).flat().filter((p) => !not(p.id)).sort((a, b) => a.km - b.km)[0];
  try { let a = await all(sources.filter((s) => s.live)); if (!(signal && signal.aborted) && !(a && a.km <= reach)) { const b = await all(sources.filter((s) => !s.live)); if (b && (!a || b.km < a.km)) a = b; } return !a || (signal && signal.aborted) ? null : { ...a, there: a.km <= reach }; } finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
}
