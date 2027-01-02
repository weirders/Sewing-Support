/* Edge sliders: one size per edge of a drawn piece, the length along the stitching line.
   An edge is called after the point it starts at ('A', 'B', ...); '~A' is the edge that crosses the fold before the first point. */
const edgeKey = (s, k) => k === 'a' ? '~' + s.pts[0].l : k === 'b' ? s.pts.at(-1).l : s.pts[+k].l;
function edgeK(s, key) {
  if (key[0] === '~') return s.mirror && key === edgeKey(s, 'a') ? 'a' : null;
  const i = s.pts.findIndex(p => p.l === key); return i < 0 ? null : i === s.pts.length - 1 ? 'b' : String(i);
}
const edgeKs = s => [...s.pts.slice(1).map((_, i) => String(i)), 'b', ...(s.mirror ? ['a'] : [])];
const isCircle = s => s.pts.length === 1 && s.pts[0].x === s.pts[0].y && !!s.pts[0].r;   // sized by its diameter, not by edges
const freeLetter = s => { let i = 0; while (s.pts.some(p => p.l === LET(i))) i++; return LET(i); };
const edgeTag = (s, k) => k === 'a' ? freeLetter(s) : edgeKey(s, k);
const edgeTitle = (s, k) => s.en?.[edgeKey(s, k)] || 'Edge ' + edgeTag(s, k);
function measure(s, cut) {
  const g = shapeSides(s), out = {}; cut ??= !s.sa || g.thin;
  for (const k of edgeKs(s)) { const z = g.sides.find(z => z.key === sideKey(s, k) + '.0'), L = z ? plen(cut ? z.cut : z.pts) : 0; out[edgeKey(s, k)] = L < .05 ? 0 : L; }
  return {out, cut};
}
const edgeMemo = new WeakMap();                     // cleared by putParam; every other change makes new shape objects
const edgeLens = s => { let m = edgeMemo.get(s); if (!m) edgeMemo.set(s, m = isCircle(s) ? {out: {}} : measure(s)); return m.out; };
/* Make the straight line under an edge c long. Everything beyond its far end moves along, so the other edges keep their length where they can. */
function stretch(s, k, c) {
  const P = source(s), n = P.length, move = (ax, from, by) => {
    for (const id of new Set(s.pts.map(p => p[ax]).filter(Boolean))) if (s.par[id].v * axisK(s, ax) >= from - .005) s.par[id].v = clampP(s.par[id].k, s.par[id].v + by / axisK(s, ax));
  };
  if (s.mirror && /[ab]/.test(k)) {
    const F = fullShape(s), j = F.e.findIndex(e => e.k === k), a = F.v[j], b = F.v[(j + 1) % F.v.length]; if (j < 0) return;
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), ax = dx > dy ? 'x' : 'y'; return move(ax, Math.max(dx, dy) / 2, (c - Math.max(dx, dy)) / 2);
  }
  const a = P[k === 'b' ? n - 1 : +k], b = P[k === 'b' ? 0 : +k + 1], D = Math.hypot(a.x - b.x, a.y - b.y); if (D < .01) return;
  for (const ax of ['x', 'y']) { const d = Math.abs(a[ax] - b[ax]); if (d > .005) move(ax, Math.max(a[ax], b[ax]), d * (c / D - 1)); }
}
const clampP = (k, v) => Math.max(LIM[k][0], Math.min(LIM[k][1], v));
const chord = (s, k) => { const F = fullShape(s), j = F.e.findIndex(e => e.k === k), a = F.v[j], b = F.v[(j + 1) % F.v.length]; return j < 0 ? 0 : Math.hypot(a.x - b.x, a.y - b.y); };
/* Size the piece so that this edge is L long when sewn. Allowances, roundings and curves are in the way, so search for the right line. */
function setEdge(s, key, L) {
  const k = edgeK(s, key); if (k === null) return;
  const was = Object.fromEntries(Object.entries(s.par).map(([id, q]) => [id, q.v])), put = o => { for (const id in o) s.par[id].v = o[id]; }, now = () => Object.fromEntries(Object.entries(s.par).map(([id, q]) => [id, q.v]));
  const {out, cut} = measure(s), at = c => { put(was); stretch(s, k, Math.max(.05, c)); return measure(s, cut).out[key]; };
  const c0 = chord(s, k); let x0 = c0, y0 = out[key], x1 = c0 + L - y0, best = {e: Math.abs(y0 - L), v: was};
  for (let i = 0; i < 14 && best.e > .003; i++) {
    const y1 = at(x1), e = Math.abs(y1 - L); if (e < best.e) best = {e, v: now()};
    const m = Math.abs(x1 - x0) > 1e-6 ? (y1 - y0) / (x1 - x0) : 0, step = (L - y1) / (m > .15 ? m : 1); x0 = x1; y0 = y1; x1 += Math.max(-L - 20, Math.min(L + 20, step)); if (x1 < .05) x1 = (x0 + .05) / 2;
  }
  put(best.v); for (const id in s.par) s.par[id].v = r2(s.par[id].v);
}
/* ---------- names of the other sliders ---------- */
const cornerName = (s, i) => {                     // the edges that meet in this point
  const n = s.pts.length, k = [i ? String(i - 1) : s.mirror ? 'a' : 'b', i < n - 1 ? String(i) : 'b'], L = edgeLens(s);
  return [...new Set(k)].filter(k => L[edgeKey(s, k)]).map(k => edgeTag(s, k)).join('/') || edgeTag(s, k[1]);
};
const LT = '[A-Z]\\d*', AUTO = {from: new RegExp(`^${LT}(, ${LT})* from the (left|top)$`), at: new RegExp(`^(Width|Height) at ${LT}(, ${LT})*$`), r: new RegExp(`^Rounding at ${LT}$`), c: new RegExp(`^Curve (across )?${LT}(–${LT})?$`)};
function parName(s, id) {                          // names made by the app follow the edge letters, your own names stay
  const q = s.par[id], at = ax => { const L = s.pts.map((p, i) => p[ax] === id ? cornerName(s, i) : '').filter(Boolean); return L.slice(0, 3).join(', ') + (L.length > 3 ? ' …' : ''); };
  if (AUTO.from.test(q.name)) return `Corner ${at(q.k)} from the ${q.k === 'x' ? 'left' : 'top'}`;
  if (AUTO.at.test(q.name)) return `${q.name.split(' ')[0]} at corner ${at(q.k)}`;
  if (AUTO.r.test(q.name)) return `Rounding ${at('r')}`;
  if (AUTO.c.test(q.name)) { const k = Object.keys(s.curves).find(k => s.curves[k] === id); return k === undefined ? q.name : `Curve of ${edgeTitle(s, k).replace(/^Edge/, 'edge')}`; }
  return q.name;
}
/* the place sliders (width, height, distance from the left or top) that the edge sliders replace */
const isPlace = q => 'xy'.includes(q.k) && (/^(Width|Height)$/.test(q.name) || AUTO.from.test(q.name) || AUTO.at.test(q.name));
