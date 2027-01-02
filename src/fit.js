/* Test fit: pieces as outlines on the stitching line, seams between their edges, and a small cloth model that closes them in 3D.
   A seam joins side a to side b. Each side is a chain of [edge, direction]; both chains run along the seam the same way.
   Nothing here touches the page, so test.mjs can run all of it. */
const plen = P => P.reduce((t, p, i) => i ? t + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
function along(P, t) {                            // point at a fraction of the length
  let r = plen(P) * t;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (r <= s || i === P.length - 1) { const u = s ? Math.min(1, r / s) : 0; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } r -= s; }
  return P[0];
}
/* ---------- pieces ---------- */
const sideKey = (s, k) => { const l = s.pts.map(p => p.l), z = l.length - 1; return k === 'a' ? '~' + l[0] : k === 'b' ? (s.mirror ? l[z] + '~' : `${l[z]}-${l[0]}`) : `${l[+k]}-${l[+k + 1]}`; };
/* every edge name a seam may point to, also while an edge has no length for a moment */
function sideKeys(s) {
  const out = new Set(), xy = s.mirror.length === 2, add = (k, n) => { for (let i = 0; i < n; i++) out.add(sideKey(s, k) + '.' + i); };
  s.pts.forEach((_, i) => { if (i < s.pts.length - 1) add(String(i), xy ? 4 : s.mirror ? 2 : 1); });
  if (s.mirror) add('a', xy ? 2 : 1); add('b', xy ? 2 : 1);
  return out;
}
/* the outline of a drawn piece on the stitching line, cut up into its edges */
function shapeSides(s) {
  const cnt = {}, ring = [], S = flatten(s).sides.map(z => {
    const key = sideKey(s, z.k), n = cnt[key] = (cnt[key] ?? -1) + 1, from = ring.length;
    z.pts.slice(0, -1).forEach(p => { const q = ring.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > .002) ring.push(p); });
    return {key: key + '.' + n, name: (s.en?.[edgeKey(s, z.k)] || 'edge ' + edgeTag(s, z.k)) + (n ? ` mirrored${n > 1 ? ' ' + n : ''}` : ''), from};
  });
  const n = ring.length, line = (d, to) => {      // the same edges on the line d outside the drawn one
    const src = [], P = d ? offset(ring, d, src) : ring; if (!d) ring.forEach((_, i) => src.push([i]));
    const first = i => src.findIndex(t => t.includes(i)), last = i => src.findLastIndex(t => t.includes(i)), m = P.length;
    S.forEach((z, i) => {
      const a = z.from, b = i + 1 < S.length ? S[i + 1].from : n;
      if (a >= b) { z[to] = [P[first(a % n)]]; return; }
      const i0 = last(a), i1 = first(b % n), len = (i1 - i0 + m) % m; z[to] = Array.from({length: (len > m * .9 && b - a < n * .5 ? 0 : len) + 1}, (_, k) => P[(i0 + k) % m]);   // an edge can vanish inside the allowance
    });
    return P;
  };
  const P = line(s.add ? 0 : -s.sa, 'pts'), cut = line(s.add ? s.sa : 0, 'cut');
  const bad = !n || crosses(ring) || Math.abs(area(ring)) < .5;
  return {sides: S, cut, bad, thin: !bad && (crosses(P) || Math.abs(area(P)) < .5 || area(P) * area(ring) < 0)};
}
const ringOf = sides => sides.flatMap(z => z.pts.slice(0, -1));
/* the same piece when turned over? */
function evenShape(R) {
  const B = bbox(R), far = p => Math.min(...R.map((a, i) => { const b = R[(i + 1) % R.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); }));
  return [p => [2 * B.x + B.w - p[0], p[1]], p => [p[0], 2 * B.y + B.h - p[1]]].some(f => R.every(p => far(f(p)) < .1));
}
const SETS = d => [...(d.type === 'free' ? [] : [['main', d.type === 'tote' && !d.p.lined ? 'Bag' : 'Outer'], ...(d.type === 'pouch' || d.p.lined ? [['lining', 'Lining']] : [])]), ...(d.type === 'free' || d.shapes.length ? [['own', 'Own pieces']] : [])];
/* what is being fitted: {P: pieces, S: seams, ...extras drawn on top} */
function fitModel(d, set) {
  const P = [], S = [], M = {P, S, set, own: set === 'own', folds: []};
  if (M.own) {
    for (const s of d.shapes) {
      const g = shapeSides(s), sym = !!s.mirror || !shapePiece(s).drawn || evenShape(ringOf(g.sides));
      for (let i = 0; i < Math.min(s.qty, 12); i++) {
        const mir = s.pair && i % 2 === 1, sides = g.sides.map(z => ({...z, pts: z.pts.map(p => mir ? [-p[0], p[1]] : p)}));
        P.push({id: `${s.id}/${i}`, shape: s.id, copy: i, name: s.qty < 2 ? s.name : d.shapes.some(x => x !== s && new RegExp(`^${s.name.replace(/\W/g, '\\$&')} \\d+$`).test(x.name)) ? `${s.name}, copy ${i + 1}` : `${s.name} ${i + 1}`, fab: s.fab, sides, sym, bad: g.bad || g.thin, thin: g.thin, sa: s.sa, cut: g.cut.map(p => mir ? [-p[0], p[1]] : p)});
      }
    }
    const at = new Map(); P.forEach((p, pi) => p.sides.forEach((z, si) => at.set(`${p.id}/${z.key}`, [pi, si])));
    (d.seams || []).forEach((m, i) => { const f = L => L.map(([r, dir]) => at.has(r) && {pi: at.get(r)[0], si: at.get(r)[1], dir}).filter(Boolean); S.push({a: f(m.a), b: f(m.b), g: m.g, f: m.f, i, name: `Seam ${i + 1}`}); });
  } else {
    const {P: B, p} = build(d), q = B.find(q => q.fab === set && q.qty === 2 && !q.strip), L = seamline(q), c = q.c > 0;
    const N = c ? ['top', 'right side', 'right corner, upper', 'right corner, lower', 'bottom', 'left corner, lower', 'left corner, upper', 'left side'] : ['top', 'right side', 'bottom', 'left side'];
    for (const n of ['Front', 'Back']) P.push({id: n, name: n, fab: set, sym: true, sa: q.sa, cut: outline(q), sides: L.map((a, i) => ({key: N[i], name: N[i], pts: [a, L[(i + 1) % L.length]]}))});
    const add = (name, a, b, x = {}) => S.push({a: [a], b: [b], name, i: S.length, ...x}), e = (pi, k, dir = 1) => ({pi, si: N.indexOf(k), dir});
    if (d.type === 'pouch') add('Zip', e(0, 'top'), e(1, 'top'), {zip: set === 'main'});
    add('Left side seam', e(0, 'left side'), e(1, 'left side')); add('Right side seam', e(0, 'right side'), e(1, 'right side')); add('Bottom seam', e(0, 'bottom'), e(1, 'bottom'));
    if (c) for (const i of [0, 1]) for (const s of ['left', 'right']) add(`Boxed corner, ${P[i].name.toLowerCase()} ${s}`, e(i, `${s} corner, upper`), e(i, `${s} corner, lower`, -1));
    M.open = d.type === 'tote' ? ['top'] : [];
    const mid = q.w / 2, top = q.tsa;
    if (d.type === 'tote' && set === 'main') M.handles = {at: Math.max(p.hw, p.w / 4), hl: p.hl, hw: p.hw, mid, top};
    if (d.type === 'tote' && p.pocket && set === (p.lined ? 'lining' : 'main')) M.pocket = {x: mid - p.pw / 2, y: top + 8, w: p.pw, h: Math.min(p.ph, q.h - q.sa - top - 8.5), inside: p.lined};
    if (d.type === 'pouch' && p.d) M.note = `The zip edge is ${r1(p.w + p.d)} cm long and the bottom is ${r1(p.w)} cm, because only the bottom corners are boxed. So the top is wider than the drawing of the finished pouch shows.`;
    if (d.type === 'tote' && p.d) M.note = `The opening is ${r1(p.w + p.d)} cm wide when the bag lies flat and the bottom is ${r1(p.w)} cm, because only the bottom corners are boxed.`;
    if (M.handles && p.hl < 2 * M.handles.at) M.warn = `The handles are ${r1(p.hl)} cm long, but their ends are ${r1(2 * M.handles.at)} cm apart. Make them longer.`;
  }
  if (M.own) (d.folds || []).forEach((f, i) => P.forEach((p, pi) => {        // every copy of a piece is folded the same way
    if (p.shape !== f.s || p.bad) return; const at = ([k, t]) => ({si: p.sides.findIndex(z => z.key === k), t}), a = at(f.a), b = at(f.b); if (a.si < 0 || b.si < 0) return;
    M.folds.push({pi, a, b, dir: f.dir, deg: f.deg, i, ok: foldFits(p, a, b)});
  }));
  P.forEach(p => { p.sgn = Math.sign(area(ringOf(p.sides))) || 1; p.sides.forEach(z => z.len = plen(z.pts)); p.area = Math.abs(area(ringOf(p.sides))); });
  return M;
}
/* ---------- folds ---------- */
/* A fold runs straight between two places on the outline. Each place is [edge, fraction along it]. dir: 1 the right side gets a ridge, -1 a valley, 0 a crease that bends as far as the shape wants. */
const foldEnd = (p, e) => along(p.sides[e.si].pts, e.t);
function foldFits(p, a, b) {                       // the line has to stay inside the piece
  const R = ringOf(p.sides), A = foldEnd(p, a), B = foldEnd(p, b), l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < .3) return false;
  return Array.from({length: 39}, (_, i) => (i + 1) / 40).every(t => inPoly(R, A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)) && ![.25, .5, .75].some(t => { const x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; return R.some((u, i) => { const v = R[(i + 1) % R.length], dx = v[0] - u[0], dy = v[1] - u[1], k = Math.max(0, Math.min(1, ((x - u[0]) * dx + (y - u[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(u[0] + dx * k - x, u[1] + dy * k - y) < .05; }); });
}
/* a place on the outline in words: a corner, or so many cm along an edge */
function placeName(p, e) {
  const z = p.sides[e.si], l = z.len ?? plen(z.pts), n = p.sides.length, end = e.t < .005 ? -1 : e.t > .995 ? 1 : 0;
  if (end) { let j = e.si; do j = (j + end + n) % n; while (j !== e.si && plen(p.sides[j].pts) < .05); return `the corner of ${z.name} and ${p.sides[j].name}`; }
  return Math.abs(e.t - .5) < .005 ? `the middle of ${z.name}` : `${z.name} at ${r1(e.t * l)} cm`;
}
const foldName = (M, f) => `${M.P[f.pi].name}, ${placeName(M.P[f.pi], f.a)} to ${placeName(M.P[f.pi], f.b)}`;
function normFolds(folds, shapes) {
  const K = new Map(shapes.map(s => [s.id, sideKeys(s)])), at = e => Array.isArray(e) && typeof e[0] === 'string' && isFinite(e[1]) ? [e[0], Math.max(0, Math.min(1, +e[1]))] : null;
  return (Array.isArray(folds) ? folds : []).slice(0, 100).flatMap(f => { const a = at(f?.a), b = at(f?.b), k = K.get(f?.s); return a && b && k?.has(a[0]) && k.has(b[0]) ? [{s: f.s, a, b, dir: [1, 0, -1].includes(f.dir) ? f.dir : 1, deg: Math.max(5, Math.min(180, +f.deg || 90))}] : []; });
}
/* ---------- seams ---------- */
const chainLen = (M, L) => L.reduce((t, e) => t + M.P[e.pi].sides[e.si].len, 0);
const elts = m => [...m.a.map(e => [e, 1]), ...m.b.map(e => [e, -1])];
/* seams on edges that an earlier seam already holds, with those earlier seams: Map(seam -> [seams]) */
function overSeams(M) {
  const by = new Map(), out = new Map();
  for (const m of M.S) { const on = new Set(); for (const [e] of elts(m)) { const k = e.pi + '.' + e.si, L = by.get(k) || []; L.forEach(x => on.add(x)); by.set(k, [...L, m]); } if (on.size) out.set(m, [...on].sort((a, b) => a.i - b.i)); }
  return out;
}
/* Which pieces hang together, and which are turned over. In a shape with an inside and an outside,
   turn x winding x direction is the same along one side of a seam and opposite on the other. */
function parity(M) {
  const up = M.P.map((_, i) => i), sg = M.P.map(() => 1), twist = [];
  const find = i => { let s = 1; while (up[i] !== i) { s *= sg[i]; i = up[i]; } return [i, s]; };
  const over = overSeams(M);                      // a seam over an earlier one adds a layer, so inside and outside say nothing there
  for (const m of [...M.S.filter(m => !over.has(m)), ...over.keys()]) {
    const E = elts(m); if (!E.length) continue;
    const [e0, k0] = E[0], v0 = M.P[e0.pi].sgn * e0.dir * k0;
    for (const [e, k] of E.slice(1)) {
      const rel = v0 * M.P[e.pi].sgn * e.dir * k, [ra, sa] = find(e0.pi), [rb, sb] = find(e.pi);
      if (ra === rb) { if (sa * sb !== rel && !over.has(m)) { twist.push(m); break; } } else { up[rb] = ra; sg[rb] = sa * sb * rel; }
    }
  }
  return {find, twist};
}
/* put the edges of one piece in the order you meet them going round, starting after a gap */
function inOrder(M, L) {
  const out = [], seen = new Set();
  for (const e of L) {
    if (seen.has(e.pi)) continue; seen.add(e.pi);
    const n = M.P[e.pi].sides.length, has = new Set(L.filter(x => x.pi === e.pi).map(x => x.si)), skip = i => M.P[e.pi].sides[i].len < .05 && !has.has(i);
    const prev = i => { let j = (i + n - 1) % n; while (skip(j) && j !== i) j = (j + n - 1) % n; return j; };
    let st = has.size === n ? e.si : [...has].find(i => !has.has(prev(i))) ?? e.si;
    let run = null, gap = true;
    for (let i = 0; i < n; i++) { const si = (st + i) % n; if (has.has(si)) { if (gap) out.push(run = []); run.push({pi: e.pi, si}); gap = false; } else if (!skip(si)) gap = true; }
  }
  const tap = R => Math.min(...R.map(e => L.findIndex(x => x.pi === e.pi && x.si === e.si)));
  return out.sort((a, b) => tap(a) - tap(b));     // one list per unbroken run of edges, in the order they were tapped
}
/* corners that already lie on each other because of the seams so far */
function corners(M) {
  const up = new Map(), extra = [], find = k => { while (up.has(k)) k = up.get(k); return k; };
  const end = (e, last) => { const n = M.P[e.pi].sides.length, fwd = e.dir > 0; let i = fwd === last ? (e.si + 1) % n : e.si; while (i !== e.si && M.P[e.pi].sides[i].len < .05) i = (i + 1) % n; return e.pi + '.' + i; };
  for (const m of M.S) {
    if (!m.a.length || (!m.b.length && !m.f)) continue;
    const near = (x, y) => { const p = find(x), q = find(y); if (p !== q) up.set(p, q); };
    if (m.f) { near(end(m.a[0], false), end(m.a[0], true)); continue; }
    const cut = E => { const T = chainLen(M, E) || 1; let c = 0; return [[0, end(E[0], false)], ...E.flatMap((e, i) => { c += M.P[e.pi].sides[e.si].len; return [[c / T, end(e, true)], ...(E[i + 1] ? [[c / T, end(E[i + 1], false)]] : [])]; })]; };
    const A = cut(m.a), B = cut(m.b); for (const Z of [A, B]) Z.forEach(([t, x], i) => { if (i && Z[i - 1][0] === t) near(Z[i - 1][1], x); });
    for (const [t, x] of A) for (const [u, y] of B) if (Math.abs(t - u) < .01) near(x, y);
    for (const [X, Y] of [[A, B], [B, A]]) X.forEach(([t, x], i) => { if (t > .01 && t < .99 && X[i - 1][0] !== t && !Y.some(([u]) => Math.abs(t - u) < .01)) extra.push(x); });   // a corner that lies halfway an edge
  }
  const touch = (e, f) => find(end(e, true)) === find(end(f, false));        // does edge f start where edge e ends?
  Object.assign(touch, {find, end, extra});
  // how well two chains lie on each other: joined corners that meet, and runs that follow on
  touch.score = (a, b) => {
    const cut = E => { const T = chainLen(M, E) || 1; let c = 0; return E.flatMap((e, i) => { const t = c / T; c += M.P[e.pi].sides[e.si].len; return [[t, find(end(e, false))], [c / T, find(end(e, true))]]; }); };
    const A = cut(a), B = cut(b); let n = 0; for (const [t, x] of A) for (const [u, y] of B) if (x === y && Math.abs(t - u) < .01) n++;
    for (const E of [a, b]) E.forEach((e, i) => { if (i && touch(E[i - 1], e)) n += .5; }); return n;
  };
  return touch;
}
const permute = L => L.length < 2 || L.length > 4 ? [L] : L.flatMap((x, i) => permute([...L.slice(0, i), ...L.slice(i + 1)]).map(p => [x, ...p]));
/* How far apart the corners are that a seam brings together, measured along the edges of the cloth as it is sewn so far. Small is natural. */
function reach(M, touch = corners(M)) {
  const at = (e, last) => touch.find(touch.end(e, last)), near = new Map(), add = (x, y, l) => near.set(x, [...(near.get(x) || []), [y, l]]), memo = new Map();
  M.P.forEach((p, pi) => p.sides.forEach((z, si) => { if (z.len < .05) return; const a = at({pi, si, dir: 1}, false), b = at({pi, si, dir: 1}, true); add(a, b, z.len); add(b, a, z.len); }));
  const from = x => { if (memo.has(x)) return memo.get(x); const D = new Map([[x, 0]]), todo = new Set([x]); while (todo.size) { const k = [...todo].reduce((a, b) => D.get(b) < D.get(a) ? b : a); todo.delete(k); for (const [y, l] of near.get(k) || []) if (D.get(k) + l < (D.get(y) ?? 1e9) - 1e-9) { D.set(y, D.get(k) + l); todo.add(y); } } memo.set(x, D); return D; };
  return (a, b) => {
    const cut = E => { const T = chainLen(M, E) || 1; let c = 0; return E.flatMap((e, i) => { const t = c / T; c += M.P[e.pi].sides[e.si].len; return [[t, at(e, false)], [c / T, at(e, true)]]; }); };
    const A = cut(a), B = cut(b); let sum = 0, n = 0; for (const [t, x] of A) for (const [u, y] of B) if (Math.abs(t - u) < .01) { const d = from(x).get(y); if (d !== undefined) { sum += d; n++; } } return n ? sum / n : 0;
  };
}
/* unbroken runs of edges within one side, as they are sewn */
const runsOf = (M, L) => { const out = []; L.forEach(e => { const p = out.at(-1)?.at(-1), n = M.P[e.pi].sides.length; if (p && p.pi === e.pi && p.dir === e.dir && (p.si + e.dir + n) % n === e.si) out.at(-1).push(e); else out.push([e]); }); return out; };
/* A seam whose parts are in an unlikely order, seen from the other seams: gives the better order, or null */
function betterOrder(M, m) {
  if (m.f || (m.a.length < 2 && m.b.length < 2) || overSeams(M).has(m)) return null;
  const R = {...M, S: M.S.filter(x => x !== m)}, cost = reach(R), now = cost(m.a, m.b); let best = null;
  for (const p of permute(runsOf(M, m.a))) for (const q of permute(runsOf(M, m.b))) { const a = p.flat(), b = q.flat(), c = cost(a, b); if (!best || c < best.c - 1e-6) best = {a, b, c}; }
  return best && best.c < now * .5 && now - best.c > 2 ? best : null;
}
/* turn two taps into a seam: work out which end goes to which */
function makeSeam(M, A, B) {
  const par = parity(M), ga = inOrder(M, A), gb = inOrder(M, B), e0 = ga[0][0], v0 = M.P[e0.pi].sgn, known = new Map(), touch = corners(M);
  const vec = (L, dir) => { const a = M.P[L[0].pi].sides, p = a[L[0].si].pts[0], q = a[L.at(-1).si].pts.at(-1), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l < .05 ? [0, 0] : [(q[0] - p[0]) / l * dir, (q[1] - p[1]) / l * dir]; };
  const lay = (gs, k) => {
    const out = gs.map((L, gi) => {
      const p = M.P[L[0].pi], [r, s] = par.find(L[0].pi); let turn = null, dir = null;
      if (k === 1 && !gi) turn = 1;
      else if (known.has(r)) turn = known.get(r) * s;
      else if (p.shape === M.P[e0.pi].shape) turn = p.sgn === v0 ? -1 : 1;                    // two of the same piece lie face to face
      else if (k === -1 && ga.length + gs.length === 2) { const u = vec(ga[0], 1), w = vec(L, 1), c = u[0] * w[0] + u[1] * w[1]; if (Math.abs(c) > .5) { dir = Math.sign(c); turn = dir * p.sgn * v0 * k; } }   // top to top, left to left
      turn ??= 1; dir ??= turn * p.sgn * v0 * k; if (!known.has(r)) known.set(r, turn * s);
      return (dir > 0 ? L : [...L].reverse()).map(e => ({...e, dir}));
    });
    // several runs in a row: follow the corners that are already joined
    const row = [], left = [...out]; let cur = left.find(g => !out.some(h => h !== g && touch(h.at(-1), g[0]))) || left[0];
    while (cur) { row.push(cur); left.splice(left.indexOf(cur), 1); cur = left.find(g => touch(cur.at(-1), g[0])) || left[0]; }
    return row;
  };
  const ra = lay(ga, 1), rb = lay(gb, -1), perms = permute, far = reach(M, touch);
  let a = ra.flat(), b = rb.flat(), top = touch.score(a, b), low = far(a, b);
  for (const p of perms(ra)) for (const q of perms(rb)) { const x = p.flat(), y = q.flat(), n = touch.score(x, y); if (n < top - 1e-6) continue; const c = far(x, y); if (n > top + 1e-6 || c < low - 1e-6) { top = n; low = c; a = x; b = y; } }
  // over an earlier seam the corners that already lie together decide which end goes to which, not inside and outside
  const held = new Set(M.S.flatMap(m => elts(m).map(([e]) => e.pi + '.' + e.si)));
  if ([...a, ...b].some(e => held.has(e.pi + '.' + e.si))) { const back = [...b].reverse().map(e => ({...e, dir: -e.dir})); if (touch.score(a, back) > touch.score(a, b) + 1e-6) b = back; }
  // all the way round: start where the corners of both sides meet best
  const whole = (E, gs) => gs.length === 1 && E.length > 1 && E.length === M.P[E[0].pi].sides.filter((z, i) => z.len >= .05 || E.some(e => e.si === i)).length;
  const best = (E, F) => { const at = L => { const T = chainLen(M, L) || 1; let c = 0; return L.map(e => (c += M.P[e.pi].sides[e.si].len) / T); }, f = at(F); return E.map((_, i) => [...E.slice(i), ...E.slice(0, i)]).map(R => { const r = at(R); return [f.reduce((t, x) => t + Math.min(...r.map(y => Math.abs(x - y))), 0) + r.reduce((t, x) => t + Math.min(...f.map(y => Math.abs(x - y))), 0), R]; }).reduce((m, x) => x[0] < m[0] - 1e-6 ? x : m)[1]; };
  if (whole(a, ga)) a = best(a, b); else if (whole(b, gb)) b = best(b, a);
  return {a, b};
}
const sideName = (M, L) => { const by = new Map(); L.forEach(e => by.set(e.pi, [...(by.get(e.pi) || []), e.si])); return [...by].map(([pi, s]) => { const p = M.P[pi]; return `${p.name} ${s.length > 1 && s.length === p.sides.filter(z => z.len > .05).length ? 'all round' : s.map(i => p.sides[i].name).join(' and ')}`; }).join(' + '); };
const cm = v => `${r1(v)} cm`;
function seamInfo(M, m) {
  let a = chainLen(M, m.a), b = chainLen(M, m.b); if (m.f) a = b = a / 2;
  const diff = Math.abs(a - b), long = Math.max(a, b), bad = Math.min(a, b) < .05 ? 'none' : m.g || diff <= .25 ? '' : diff <= long * .02 ? 'ease' : 'bad';
  return {a, b, diff, bad};
}
function fitChecks(M) {
  const out = [], add = (level, text, x = {}) => out.push({level, text, ...x}), par = parity(M), used = new Set();
  M.S.forEach(m => elts(m).forEach(([e]) => used.add(e.pi + '.' + e.si)));
  for (const p of M.P) if (p.thin && !p.copy) add('bad', `“${p.name}” is too narrow somewhere for a seam allowance of ${cm(p.sa)}, so it cannot be fitted.`);
  for (const p of M.P) if (M.own && !p.sa && !p.copy && !p.bad) add('note', `“${p.name}” has seam allowance 0, so it is sewn exactly on the line you drew.`);
  for (const p of M.P) if (p.bad && !p.thin && !p.copy) add('bad', `The outline of “${p.name}” crosses itself or is empty, so it cannot be fitted.`);
  for (const m of M.S) {
    const q = seamInfo(M, m), A = sideName(M, m.a), B = sideName(M, m.b), [L, K] = q.a >= q.b ? [A, B] : [B, A], hi = Math.max(q.a, q.b), lo = Math.min(q.a, q.b), at = {seam: m.i};
    if (q.bad === 'none') add('bad', `${m.name}: one of its edges has no length now.`, at);
    else if (q.bad === 'bad') add('bad', `${m.name}: ${L} is ${cm(q.diff)} longer than ${K} (${cm(hi)} and ${cm(lo)}). Change a size, or mark the seam as gathered.`, at);
    else if (q.bad === 'ease') add('note', `${m.name}: ${L} is ${cm(q.diff)} longer than ${K}. That is little enough to ease in while you sew.`, at);
    else if (m.g && q.diff > .25) add('note', `${m.name}: ${cm(hi)} is gathered into ${cm(lo)}.`, at);
  }
  for (const m of M.own ? M.S : []) if (!par.twist.includes(m) && betterOrder(M, m)) add('bad', `${m.name}: the parts of one side look to be in the wrong order, so corners that lie next to each other end up far apart.`, {seam: m.i, fix: 'order'});
  for (const m of par.twist) add('bad', `${m.name} twists the shape, so it has no clear inside and outside. Try “Swap the ends”.`, {seam: m.i});
  // pieces that only fit with their wrong side out
  const comp = new Map(); M.P.forEach((p, i) => { const [r, s] = par.find(i); comp.set(r, [...(comp.get(r) || []), {p, s}]); });
  for (const C of comp.values()) { const F = C.filter(x => !x.p.sym), plus = F.filter(x => x.s > 0), minus = F.filter(x => x.s < 0); if (plus.length && minus.length) (plus.length < minus.length ? plus : minus).forEach(({p}) => add('bad', `“${p.name}” only fits turned over, with its wrong side outside. Cut it mirrored: choose “Cut half of them mirrored”, or flip the piece.`)); }
  if (M.warn) add('bad', M.warn);
  for (const f of M.folds) if (!f.ok && !M.P[f.pi].copy) add('bad', `Fold ${f.i + 1} on “${M.P[f.pi].name}” runs outside the piece, so it is left out.`, {fold: f.i});
  const sewn = new Set(M.S.flatMap(m => elts(m).map(([e]) => e.pi))), loose = M.P.filter((p, i) => !sewn.has(i) && !p.bad);
  if (loose.length && M.own) add('open', `Not sewn to anything yet: ${loose.map(p => p.name).join(', ')}.`);
  const open = M.P.flatMap((p, pi) => sewn.has(pi) ? [p.sides.map((z, si) => ({z, si})).filter(({z, si}) => z.len > .05 && !used.has(pi + '.' + si))].filter(L => L.length).map(L => `${p.name} ${L.length === p.sides.length ? 'all round' : L.map(x => x.z.name).join(' and ')} (${cm(L.reduce((t, x) => t + x.z.len, 0))})`) : []);
  if (open.length) add('open', `Edges that stay open: ${open.join(', ')}. ${M.own ? 'Right for an opening, otherwise a seam is missing.' : 'This is the bag opening.'}`);
  if (M.note) add('note', M.note);
  return out;
}
/* ---------- mesh ---------- */
function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function delaunay(P) {
  const n = P.length, B = bbox(P), m = Math.max(B.w, B.h) * 50 + 10, Q = [...P.map((p, i) => [p[0] + Math.sin(i * 12.9898) * 1e-5, p[1] + Math.sin(i * 78.233) * 1e-5]), [B.x - m, B.y - m], [B.x + m, B.y - m], [B.x, B.y + m]];
  const ring = t => { const [a, b, c] = t.map(i => Q[i]), ox = a[0], oy = a[1], bx = b[0] - ox, by = b[1] - oy, cx = c[0] - ox, cy = c[1] - oy, d = 2 * (bx * cy - by * cx) || 1e-12, u = bx * bx + by * by, v = cx * cx + cy * cy, x = (cy * u - by * v) / d, y = (bx * v - cx * u) / d; return {t, x: x + ox, y: y + oy, r: x * x + y * y}; };
  let T = [ring([n, n + 1, n + 2])];
  for (let i = 0; i < n; i++) {
    const [x, y] = Q[i], keep = [], rim = new Map();
    for (const c of T) {
      if ((x - c.x) ** 2 + (y - c.y) ** 2 >= c.r) { keep.push(c); continue; }
      for (let k = 0; k < 3; k++) { const a = c.t[k], b = c.t[(k + 1) % 3], id = a < b ? a * 65536 + b : b * 65536 + a; rim.has(id) ? rim.delete(id) : rim.set(id, [a, b]); }
    }
    for (const e of rim.values()) keep.push(ring([...e, i])); T = keep;
  }
  return T.map(c => c.t).filter(t => t.every(i => i < n));
}
/* matching places along both sides of a seam, as fractions [a, b]; every corner of either side gets one */
function seamStops(M, m, H) {
  if (m.f) { const n = 2 * Math.max(1, Math.round(chainLen(M, m.a) / H / 2)); return Array.from({length: n + 1}, (_, i) => [i / n, 1 - i / n]); }
  const La = chainLen(M, m.a), Lb = chainLen(M, m.b), L = Math.max(La, Lb), br = (E, T) => { let c = 0; const out = []; E.forEach((e, i) => { const l = M.P[e.pi].sides[e.si].len; for (const f of M.folds) if (f.ok && f.pi === e.pi) for (const q of [f.a, f.b]) if (q.si === e.si) { const t = (c + (e.dir > 0 ? q.t : 1 - q.t) * l) / T; if (t > .3 * H / T && t < 1 - .3 * H / T) out.push(t); } c += l; if (i < E.length - 1) out.push(c / T); }); return out.sort((a, b) => a - b).filter((t, i, L) => !i || t - L[i - 1] > 1e-6); };
  const A = br(m.a, La), B = br(m.b, Lb), K = [[0, 0]], near = .4 * H / L;
  while (A.length || B.length) {
    const a = A[0] ?? 9, b = B[0] ?? 9;
    if (Math.abs(a - b) < near) { K.push([a, b]); A.shift(); B.shift(); } else if (a < b) { K.push([a, a]); A.shift(); } else { K.push([b, b]); B.shift(); }
  }
  K.push([1, 1]);
  return K.flatMap((q, i) => { if (!i) return [q]; const p = K[i - 1], n = Math.max(1, Math.round(Math.max((q[0] - p[0]) * La, (q[1] - p[1]) * Lb) / H)); return Array.from({length: n}, (_, j) => [p[0] + (q[0] - p[0]) * (j + 1) / n, p[1] + (q[1] - p[1]) * (j + 1) / n]); });
}
function fitMesh(M, goal = 850) {
  const on = new Set(), S = M.S.filter(m => seamInfo(M, m).bad !== 'none' && elts(m).every(([e]) => !M.P[e.pi].bad));
  S.forEach(m => elts(m).forEach(([e]) => on.add(e.pi)));
  const use = [...on].sort((a, b) => a - b); if (!use.length) return null;
  let H = Math.max(.35, Math.sqrt(use.reduce((t, i) => t + M.P[i].area, 0) * 1.16 / goal));
  for (let tries = 0; ; tries++, H *= .65) { const R = meshAt(M, S, use, H); if (R.ok || tries === 3) return R; }
}
const triArea = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
function meshAt(M, S, use, H) {
  const stops = new Map(), fr = new Map(); let ok = true;            // edge -> fractions along it, in its own direction
  for (const m of S) {
    const K = seamStops(M, m, H); stops.set(m, K);
    const put = (E, c) => { const T = chainLen(M, E); let at = 0; for (const e of E) { const l = M.P[e.pi].sides[e.si].len / T, a = at; at += l; if (l < 1e-9) continue; const f = []; K.forEach((q, k) => { const t = (q[c] - a) / l; if (t > -1e-6 && t < 1 + 1e-6) f.push([e.dir > 0 ? t : 1 - t, k]); });
      const id = e.pi + '.' + e.si, all = fr.get(id) || [], tol = all.length ? Math.min(.02, .3 * H / M.P[e.pi].sides[e.si].len) + 1e-6 : 0;   // an edge can be in several seams: share the points that lie together
      for (const [t, k] of f) { const o = tol && all.filter(q => Math.abs(q[0] - t) < tol && !q[1].some(x => x[0] === m)).sort((x, y) => Math.abs(x[0] - t) - Math.abs(y[0] - t))[0]; if (o) o[1].push([m, k]); else all.push([t, [[m, k]]]); }
      fr.set(id, all.sort((x, y) => x[0] - y[0])); } };
    put(m.a, 0); if (!m.f) put(m.b, 1);
  }
  const folds = M.folds.filter(f => f.ok), creases = [];
  const fx = [], fy = [], piece = [], tris = [], cons = [], stitch = [], info = [], border = [];
  const ids = new Map();                          // edge -> [[vertex, [[seam, stop]]]]
  for (const pi of use) {
    const p = M.P[pi], base = fx.length, P = [], loops = [];
    p.sides.forEach((z, si) => {
      if (z.len < .05 && !fr.has(pi + '.' + si)) { loops.push(null); return; }
      const n = Math.max(2, Math.round(z.len / H)), f = fr.get(pi + '.' + si) || Array.from({length: n + 1}, (_, i) => [i / n, []]);
      for (const q of folds) if (q.pi === pi) for (const e of [q.a, q.b]) if (e.si === si) { const g = Math.min(...f.map(x => Math.abs(x[0] - e.t))) * z.len; if (g > .3 * H) { f.push([e.t, []]); f.sort((x, y) => x[0] - y[0]); } }   // a corner of the mesh where a fold starts
      loops.push(f.map(([t, k], i) => { if (i < f.length - 1) P.push(along(z.pts, t)); return [base + P.length - (i < f.length - 1 ? 1 : 0), k]; }));
    });
    const nb = P.length; loops.forEach((l, si) => { if (!l) return; l.at(-1)[0] = base + (l.at(-1)[0] - base) % nb; ids.set(pi + '.' + si, l); for (let i = 1; i < l.length; i++) border.push([l[i - 1][0], l[i][0], l[i][1].length ? 1 : 0]); });
    const ring = P.slice(), B = bbox(ring); let row = 0;
    const fold = new Map(), lines = [], link = (i, j, f) => fold.set(Math.min(i, j) + '_' + Math.max(i, j), f);
    for (const q of folds) if (q.pi === pi) {     // points along the fold, so that the cloth can bend exactly there
      const [u, v] = [q.a, q.b].map(e => { const A = foldEnd(p, e); return ring.reduce((m, r, i) => { const d = Math.hypot(r[0] - A[0], r[1] - A[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1]; }), A = ring[u], C = ring[v], n = Math.max(1, Math.round(Math.hypot(C[0] - A[0], C[1] - A[1]) / H)); if (u === v) continue;
      let prev = u; for (let i = 1; i < n; i++) { const x = A[0] + (C[0] - A[0]) * i / n, y = A[1] + (C[1] - A[1]) * i / n; let j = P.findIndex((r, k) => k >= nb && Math.hypot(r[0] - x, r[1] - y) < .35 * H); if (j < 0) { j = P.length; P.push([x, y]); } if (j !== prev) link(prev, j, q); prev = j; } link(prev, v, q); lines.push([A, C]);
    }
    const offLine = (x, y) => lines.every(([a, c]) => { const dx = c[0] - a[0], dy = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) > H * .6; });
    for (let y = B.y + H * .5; y < B.y + B.h; y += H * .866, row++) for (let x = B.x + (row % 2 ? H * .5 : H * .25); x < B.x + B.w; x += H) if (inPoly(ring, x, y) && ring.every(b => Math.hypot(b[0] - x, b[1] - y) > H * .6) && offLine(x, y)) P.push([x, y]);
    let got = 0, bent = 0; const seen = new Map(), D = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
    const T = delaunay(P).filter(t => inPoly(ring, (P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3, (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3));
    for (let [a, b, c] of T) {
      const ar = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]); if (Math.abs(ar) < 1e-3 * H * H) continue;
      got += Math.abs(ar) / 2; if (ar < 0) [b, c] = [c, b]; tris.push([a + base, b + base, c + base]);
      for (const [u, v, w] of [[a, b, c], [b, c, a], [c, a, b]]) { const id = Math.min(u, v) + '_' + Math.max(u, v); if (seen.has(id)) { const o = seen.get(id), q = fold.get(id); if (q) { bent++; creases.push({u: u + base, v: v + base, w: w + base, o: o + base, hw: 2 * triArea(P[u], P[v], P[w]) / D(u, v), ho: 2 * triArea(P[u], P[v], P[o]) / D(u, v), q}); continue; } cons.push([w + base, o + base, D(w, o), 1]); } else { seen.set(id, w); cons.push([u + base, v + base, D(u, v), 0]); } }
    }
    if (Math.abs(got - Math.abs(area(ring))) > .02 * p.area || bent < fold.size) ok = false;
    info.push({pi, base, n: P.length, ring: nb}); P.forEach(q => { fx.push(q[0]); fy.push(q[1]); piece.push(pi); });
  }
  const lines = [];
  for (const m of S) {
    const K = stops.get(m), at = E => { const r = K.map(() => []); for (const e of E) for (const [v, T] of ids.get(e.pi + '.' + e.si) || []) for (const [x, k] of T) if (x === m && !r[k].includes(v)) r[k].push(v); return r; };
    const A = at(m.a), B = m.f ? [...A].reverse() : at(m.b); lines.push({m, A, B});
    K.forEach((_, k) => { if (m.f && k > K.length / 2) return; for (const a of A[k]) for (const b of B[k]) if (a !== b) stitch.push([a, b]); });
    if (m.g && !m.f) { // gathers: the longer edge gets the length it is pulled up to
      const q = seamInfo(M, m), f = Math.min(q.a, q.b) / Math.max(q.a, q.b), set = new Set((q.a > q.b ? A : B).flat()); cons.forEach(c => { if (c[3] === 0 && set.has(c[0]) && set.has(c[1]) && border.some(b => b[2] && ((b[0] === c[0] && b[1] === c[1]) || (b[0] === c[1] && b[1] === c[0])))) { c[2] *= f; c[4] = 1; } });
    }
  }
  return {M, H, ok, N: fx.length, fx, fy, piece, tris, cons, stitch, info, border, lines, S, creases};
}
/* ---------- starting position ---------- */
const V3 = {sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mean: L => L.reduce((t, p) => [t[0] + p[0] / L.length, t[1] + p[1] / L.length, t[2] + p[2] / L.length], [0, 0, 0])};
function lineFit(L) {                             // best line through points, and how far they stray from it
  const c = V3.mean(L), far = L.reduce((b, p) => { const d = Math.hypot(...V3.sub(p, c)); return d > b[0] ? [d, p] : b; }, [0, L[0]]); let u = V3.unit(V3.sub(far[1], c));
  for (let i = 0; i < 30; i++) { let s = [0, 0, 0]; for (const p of L) { const q = V3.sub(p, c); s = V3.add(s, q, V3.dot(q, u)); } if (Math.hypot(...s) < 1e-9) break; u = V3.unit(s); }
  const off = Math.max(...L.map(p => { const q = V3.sub(p, c), k = V3.dot(q, u); return Math.hypot(...V3.add(q, u, -k)); }));
  return {c, u, straight: off < .07 * (far[0] || 1)};
}
/* a narrow strip sewn on along both long sides is not one straight edge */
const spans = (L, {c, u}, H) => { const Q = L.map(p => { const q = V3.sub(p, c); return [V3.dot(q, u), q[0] * -u[1] + q[1] * u[0]]; }).sort((a, b) => a[0] - b[0]); return Q.some((q, i) => { for (let j = i + 1; j < Q.length && Q[j][0] - q[0] < .6 * H; j++) if (Math.abs(Q[j][1] - q[1]) > .25 * H) return true; }); };
function bestTurn(A, B) {                         // rotation that lays points A on points B (Horn)
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; A.forEach((a, i) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r][c] += a[r] * B[i][c]; });
  const [[a, b, c], [d, e, f], [g, h, i]] = S, N = [[a + e + i, f - h, g - c, b - d], [f - h, a - e - i, b + d, c + g], [g - c, b + d, e - a - i, f + h], [b - d, c + g, f + h, i - a - e]], Q = [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => +(r === c)));
  for (let s = 0; s < 40; s++) for (let p = 0; p < 3; p++) for (let q = p + 1; q < 4; q++) {
    if (Math.abs(N[p][q]) < 1e-12) continue;
    const th = (N[q][q] - N[p][p]) / 2 / N[p][q], t = (Math.sign(th) || 1) / (Math.abs(th) + Math.hypot(th, 1)), co = 1 / Math.hypot(t, 1), si = t * co;
    for (let k = 0; k < 4; k++) { const x = N[k][p], y = N[k][q]; N[k][p] = co * x - si * y; N[k][q] = si * x + co * y; }
    for (let k = 0; k < 4; k++) { const x = N[p][k], y = N[q][k]; N[p][k] = co * x - si * y; N[q][k] = si * x + co * y; const u = Q[k][p], v = Q[k][q]; Q[k][p] = co * u - si * v; Q[k][q] = si * u + co * v; }
  }
  let m = 0; for (let k = 1; k < 4; k++) if (N[k][k] > N[m][m]) m = k;
  const [w, x, y, z] = Q.map(r => r[m]);
  return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
}
const mul = (R, p) => [V3.dot(R[0], p), V3.dot(R[1], p), V3.dot(R[2], p)];
function normalsOf(G, X, from = 0, to = G.N) {
  const n = Array.from({length: G.N}, () => [0, 0, 0]);
  for (const t of G.tris) { if (t[0] < from || t[0] >= to) continue; const c = V3.x(V3.sub(X[t[1]], X[t[0]]), V3.sub(X[t[2]], X[t[0]])); for (const i of t) { n[i][0] += c[0]; n[i][1] += c[1]; n[i][2] += c[2]; } }
  return n.map(V3.unit);
}
/* Put the pieces roughly where they belong, one after another, each fitted to the ones already placed. */
function fitPlace(G) {
  const {M, H} = G, par = parity(M), X = Array(G.N), L = Array(G.N), of = new Map(G.info.map(q => [q.pi, q])), link = new Map(G.info.map(q => [q.pi, []])), idx = q => Array.from({length: q.n}, (_, i) => q.base + i), rolled = new Set();
  const comps = new Map(); G.info.forEach(q => { const r = par.find(q.pi)[0]; comps.set(r, [...(comps.get(r) || []), q]); });
  for (const C of comps.values()) { const plus = C.reduce((t, q) => t + par.find(q.pi)[1] * M.P[q.pi].area * (M.P[q.pi].sym ? .001 : 1), 0); C.forEach(q => q.turn = par.find(q.pi)[1] * (plus < 0 ? -1 : 1)); }
  for (const q of G.info) { const c = bbox(idx(q).map(i => [G.fx[i], G.fy[i]])); idx(q).forEach(i => L[i] = [q.turn * (G.fx[i] - c.x - c.w / 2), c.y + c.h / 2 - G.fy[i], 0]); }
  // winding: outside is where the normal points
  for (const t of G.tris) { const a = L[t[0]], b = L[t[1]], c = L[t[2]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0) [t[1], t[2]] = [t[2], t[1]]; }
  const far = new Map();
  for (const [a, b] of G.stitch) { const p = G.piece[a], q = G.piece[b]; if (p === q) { const d = V3.sub(L[b], L[a]), l = Math.hypot(...d); if (l > (far.get(p)?.l || 0)) far.set(p, {l, d}); } else { link.get(p).push([a, b]); link.get(q).push([b, a]); } }
  const flat = L.map(p => p);
  // a large piece closed by a narrow one between two far edges, such as a zip in a wrapped body: that is a tube as well
  for (const C of comps.values()) {
    const big = C.reduce((b, q) => M.P[q.pi].area > M.P[b.pi].area * 1.01 ? q : b), by = new Map(); for (const k of link.get(big.pi)) by.set(G.piece[k[1]], [...(by.get(G.piece[k[1]]) || []), k]);
    let best = null; for (const E of by.values()) for (let i = 0; i < E.length; i++) for (let j = 0; j < i; j++) { const d = V3.sub(L[E[i][0]], L[E[j][0]]), a = Math.hypot(...d), b = Math.hypot(...V3.sub(L[E[i][1]], L[E[j][1]])); if (a - b > .5 * a && a - b > (best?.gain || 0) + 1e-6) best = {gain: a - b, l: a + b, d}; }
    if (best && best.l > (far.get(big.pi)?.l || 0)) far.set(big.pi, best);
  }
  for (const [pi, {l, d}] of far) {               // edges of one piece sewn to each other: roll it into a tube
    const q = of.get(pi), e1 = V3.unit(d), e2 = [-e1[1], e1[0], 0], s = idx(q).map(i => V3.dot(L[i], e1)), lo = Math.min(...s), hi = Math.max(...s); if (l < .6 * (hi - lo)) continue;
    const R = l / 2 / Math.PI; rolled.add(pi);
    idx(q).forEach((i, k) => { const t = (s[k] - (lo + hi) / 2) / R, h = V3.dot(L[i], e2); L[i] = V3.add([e1[0] * R * Math.sin(t) + e2[0] * h, e1[1] * R * Math.sin(t) + e2[1] * h, 0], [0, 0, R * Math.cos(t) - R]); });
  }
  let shift = 0; const roots = [];
  for (const C of [...comps.values()].sort((a, b) => b.length - a.length)) {
    const todo = new Set(C.map(q => q.pi)), done = new Set(), big = C.reduce((b, q) => M.P[q.pi].area > M.P[b.pi].area * 1.01 ? q : b);
    idx(big).forEach(i => X[i] = L[i]); todo.delete(big.pi); done.add(big.pi);
    while (todo.size) {
      let best = null, n = 0; for (const pi of todo) { const k = link.get(pi).filter(([, b]) => done.has(G.piece[b])).length; if (k > n) { n = k; best = pi; } }
      const q = of.get(best), E = link.get(best).filter(([, b]) => done.has(G.piece[b])), I = idx(q), nb = new Set(E.map(([, b]) => G.piece[b])), T = E.map(([, b]) => X[b]), sf = lineFit(E.map(([a]) => flat[a])), wide = spans(E.map(([a]) => flat[a]), sf, H), tf = lineFit(T);
      const mid = V3.mean([...nb].flatMap(p => idx(of.get(p)).map(i => X[i])));
      if (sf.straight && !wide) {                          // a straight edge follows the others; the rest of the piece folds back
        let v = [-sf.u[1], sf.u[0], 0]; if (V3.dot(V3.sub(V3.mean(I.map(i => flat[i])), sf.c), v) < 0) v = v.map(k => -k);
        const nrm = normalsOf({...G, tris: G.tris.filter(t => done.has(G.piece[t[0]]))}, X), onTube = [...nb].every(p => rolled.has(p)) && rolled.has(best);
        const K = E.map(([a, b]) => ({s: V3.dot(V3.sub(flat[a], sf.c), sf.u), p: X[b], n: nrm[b]})).sort((a, b) => a.s - b.s).filter((k, i, A) => !i || k.s - A[i - 1].s > H * .05);
        I.forEach(i => {
          const r = V3.sub(flat[i], sf.c), s = V3.dot(r, sf.u), h = V3.dot(r, v); let j = K.findIndex(k => k.s > s); if (j < 1) j = j < 0 ? K.length - 1 : 1; const a = K[Math.max(0, j - 1)], b = K[j] || a, t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
          const p = V3.add(a.p, V3.sub(b.p, a.p), t), tt = Math.max(0, Math.min(1, t)), nn = V3.unit(V3.add(a.n, V3.sub(b.n, a.n), tt)); let w = nn.map(k => -k);
          if (onTube) { w = V3.unit(V3.x(V3.sub(b.p, a.p), nn)); if (V3.dot(w, V3.sub(p, mid)) < 0) w = w.map(k => -k); }
          X[i] = V3.add(p, w, h);
        });
      } else if (tf.straight) {                   // for example a base under two pieces that still lie flat on each other
        let n = V3.sub(tf.c, mid); n = V3.add(n, tf.u, -V3.dot(n, tf.u)); n = Math.hypot(...n) < 1e-6 ? V3.unit(V3.x(tf.u, [.3, .5, .8])) : V3.unit(n);
        const c0 = V3.mean(E.map(([a]) => L[a])); let c = [0, 0, 0]; E.forEach(([a, b]) => c = V3.add(c, V3.sub(L[a], c0), V3.dot(V3.sub(X[b], tf.c), tf.u))); const a1 = Math.hypot(c[0], c[1]) < 1e-6 ? [1, 0, 0] : V3.unit([c[0], c[1], 0]), a2 = [-a1[1], a1[0], 0], w = V3.x(n, tf.u);
        I.forEach(i => { const r = V3.sub(L[i], c0); X[i] = V3.add(V3.add(V3.add(tf.c, tf.u, V3.dot(r, a1)), w, V3.dot(r, a2)), n, r[2] + H * .5); });
      } else {
        const c0 = V3.mean(E.map(([a]) => L[a])), R = bestTurn(E.map(([a]) => V3.sub(L[a], c0)), T.map(t => V3.sub(t, tf.c)));
        I.forEach(i => X[i] = V3.add(mul(R, V3.add(V3.sub(L[i], c0), [0, 0, 1], rolled.has(best) ? 0 : H * .8)), tf.c));
      }
      todo.delete(best); done.add(best);
    }
    // the zip or else the opening goes up
    const all = C.flatMap(idx), c = V3.mean(all.map(i => X[i])), openV = G.border.filter(b => !b[2] && done.has(G.piece[b[0]])).map(b => X[b[0]]);
    const ext = Math.max(...all.map(i => Math.hypot(...V3.sub(X[i], c)))); const zip = C.filter(q => /\b(zip|zipper|rits)/i.test(M.P[q.pi].name)).flatMap(idx).map(i => X[i]), top = zip.length ? zip : openV; let up = top.length ? V3.sub(V3.mean(top), c) : [0, 1, 0]; if (Math.hypot(...up) < .2 * ext) up = [0, 1, 0]; up = V3.unit(up);
    const ax0 = up.findIndex(v => Math.abs(v) > .8); if (ax0 >= 0) up = up.map((v, k) => k === ax0 ? Math.sign(v) : 0);   // a little off centre must not tilt the whole bag
    if (up[1] < .9) { const ax = Math.abs(up[1]) > .999 ? [1, 0, 0] : V3.unit(V3.x(up, [0, 1, 0])), an = Math.acos(Math.max(-1, Math.min(1, up[1]))), co = Math.cos(an), si = Math.sin(an); all.forEach(i => { const p = V3.sub(X[i], c); X[i] = V3.add(V3.add(V3.add(p.map(k => k * co), V3.x(ax, p), si), ax, V3.dot(ax, p) * (1 - co)), c); }); }
    const xs = all.map(i => X[i][0]), lo = Math.min(...xs), hi = Math.max(...xs), dx = roots.length ? shift - lo : 0; all.forEach(i => X[i] = [X[i][0] + dx, X[i][1], X[i][2]]); shift = hi + dx + ext * .5;
    roots.push({verts: all, open: openV.length > 2, names: C.map(q => M.P[q.pi].name)});
  }
  G.parts = roots; return X;
}
/* ---------- cloth ---------- */
/* air that holds the shape open. An open bag gets a puff to unfold and then none, or its sides would blow out round. */
const PUFF = {closed: [.002, .0006, .0002], open: [.0004, .00005, 0]};
const CLOTHFEEL = {light: [1, .03], cotton: [1, .1], linen: [1, .14], canvas: [1, .28], denim: [1, .3], knit: [.45, .04], vinyl: [1, .4]};   // pull, bend
function clothSim(G, X, feel) {
  const n = G.N, x = new Float64Array(n * 3), v = new Float64Array(n * 3), old = new Float64Array(n * 3); X.forEach((p, i) => x.set(p, i * 3));
  const C = G.cons, ca = Int32Array.from(C, c => c[0] * 3), cb = Int32Array.from(C, c => c[1] * 3), cr = Float64Array.from(C, c => c[2]), ck = Float64Array.from(C, c => { const f = feel(G.M.P[G.piece[c[0]]].fab); return (c[3] ? f[1] : f[0]) / 2; }), flex = Uint8Array.from(C, c => c[3]);
  const st = Int32Array.from(G.stitch.flat(), i => i * 3), tr = Int32Array.from(G.tris.flat(), i => i * 3), total = 300, open = new Uint8Array(n); let s = 0;
  G.parts.forEach(q => { if (q.open) q.verts.forEach(i => open[i] = 1); });
  /* folds: w and o are the corners on both sides of the piece of fold u-v. u, v, w in the order that makes the normal point outside. */
  const way = new Map(); for (const t of G.tris) for (let k = 0; k < 3; k++) way.set(t[k] * n + t[(k + 1) % 3], t[(k + 2) % 3]);
  const cr3 = G.creases.filter(c => c.q.dir).map(c => { const f = way.get(c.u * n + c.v) === c.w; return {u: (f ? c.u : c.v) * 3, v: (f ? c.v : c.u) * 3, w: c.w * 3, o: c.o * 3, hw: c.hw, ho: c.ho, dir: c.q.dir, deg: Math.min(172, c.q.deg) * Math.PI / 180, n: null}; });
  const P3 = i => [x[i], x[i + 1], x[i + 2]], put3 = (i, d, k) => { x[i] += d[0] * k; x[i + 1] += d[1] * k; x[i + 2] += d[2] * k; };
  const crease = k => {
    for (const c of cr3) {
      const u = P3(c.u), v3 = P3(c.v), w = P3(c.w), o = P3(c.o), a = V3.unit(V3.sub(v3, u)), th = c.deg * k / 2, across = p => { const r = V3.sub(p, u); return V3.add(r, a, -V3.dot(r, a)); }, rw = across(w), ro = across(o);
      const n1 = V3.unit(V3.x(a, rw)), n2 = V3.unit(V3.x(ro, a)), m = V3.add(n1, n2); if (!c.n || Math.hypot(...m) > .35) c.n = V3.unit(m);
      let N = V3.add(c.n, a, -V3.dot(c.n, a)); N = V3.unit(N); const side = V3.unit(V3.x(N, a)), co = Math.cos(th), si = -Math.sin(th) * c.dir;   // where both sides belong, seen along the fold
      const tw = V3.add(side.map(q => q * c.hw * co), N, c.hw * si), to = V3.add(side.map(q => -q * c.ho * co), N, c.ho * si), dw = V3.sub(tw, rw), d0 = V3.sub(to, ro), g = .35;
      put3(c.w, dw, g / 2); put3(c.o, d0, g / 2); const back = V3.add(dw, d0); put3(c.u, back, -g / 4); put3(c.v, back, -g / 4);
    }
  };
  const step = () => {
    const ph = s < total * .3 ? 0 : s < total * .7 ? 1 : 2, po = PUFF.open[ph] / G.H, pc = PUFF.closed[ph] / G.H, sk = Math.min(1, .03 + s / (total * .3)) / 2;
    const ease = s < total * .7 ? .9 : .25;       // stiff cloth gives in at the seams once the shape stands
    old.set(x);
    for (let t = 0; t < tr.length; t += 3) {
      const pr = open[tr[t] / 3] ? po : pc, a = tr[t], b = tr[t + 1], c = tr[t + 2], ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], wx = x[c] - x[a], wy = x[c + 1] - x[a + 1], wz = x[c + 2] - x[a + 2], nx = (uy * wz - uz * wy) * pr, ny = (uz * wx - ux * wz) * pr, nz = (ux * wy - uy * wx) * pr;
      v[a] += nx; v[a + 1] += ny; v[a + 2] += nz; v[b] += nx; v[b + 1] += ny; v[b + 2] += nz; v[c] += nx; v[c + 1] += ny; v[c + 2] += nz;
    }
    for (let i = 0; i < x.length; i++) x[i] += v[i];
    for (let it = 0; it < 12; it++) {
      if (cr3.length) crease(Math.min(1, s / (total * .35)));
      for (let c = 0; c < ca.length; c++) { const a = ca[c], b = cb[c], dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = (d - cr[c]) / d * ck[c] * (flex[c] ? ease : .9); x[a] += dx * f; x[a + 1] += dy * f; x[a + 2] += dz * f; x[b] -= dx * f; x[b + 1] -= dy * f; x[b + 2] -= dz * f; }
      for (let c = 0; c < st.length; c += 2) for (let k = 0; k < 3; k++) { const a = st[c] + k, b = st[c + 1] + k, m = (x[b] - x[a]) * sk; x[a] += m; x[b] -= m; }
    }
    for (let i = 0; i < x.length; i++) v[i] = (x[i] - old[i]) * .9;
    s++;
  };
  return {x, step, get done() { return s >= total; }, get part() { return s / total; }};
}
function fitResult(G, x) {
  const pull = new Float64Array(G.N), room = new Float64Array(G.N), cnt = new Float64Array(G.N), d = (a, b) => Math.hypot(x[a * 3] - x[b * 3], x[a * 3 + 1] - x[b * 3 + 1], x[a * 3 + 2] - x[b * 3 + 2]);
  let soft = new Set(G.lines.filter(l => l.m.g).flatMap(l => [...l.A, ...l.B].flat()));   // gathers are full on purpose
  for (let r = 0; r < 4 && soft.size; r++) { const more = new Set(soft); for (const c of G.cons) { if (soft.has(c[0])) more.add(c[1]); if (soft.has(c[1])) more.add(c[0]); } soft = more; }
  for (const c of G.cons) { if (c[3] || c[4] || soft.has(c[0]) || soft.has(c[1])) continue; const e = d(c[0], c[1]) / c[2] - 1; for (const i of [c[0], c[1]]) { if (e > 0) pull[i] += e; else room[i] -= e; cnt[i]++; } }
  for (let i = 0; i < G.N; i++) { pull[i] /= cnt[i] || 1; room[i] /= cnt[i] || 1; }
  const gap = G.stitch.reduce((m, [a, b]) => Math.max(m, d(a, b)), 0);
  const parts = G.parts.map(q => { const s = [0, 1, 2].map(k => { let lo = 1e9, hi = -1e9; for (const i of q.verts) { lo = Math.min(lo, x[i * 3 + k]); hi = Math.max(hi, x[i * 3 + k]); } return hi - lo; }); return {names: q.names, w: s[0], h: s[1], d: s[2]}; });
  const spots = (A, lim) => { const by = new Map(); for (let i = 0; i < G.N; i++) if (A[i] > lim) by.set(G.piece[i], (by.get(G.piece[i]) || 0) + 1); return [...by].filter(([pi, n]) => n >= 4 && n > .01 * G.info.find(q => q.pi === pi).n).map(([pi]) => G.M.P[pi].name); };
  return {pull, room, gap, parts, tight: spots(pull, TIGHT), loose: spots(room, TIGHT)};
}
const TIGHT = .035;                               // 3.5% longer or shorter than it was cut
/* stored seams: keep only what still points at an edge, each edge in one seam */
const seamId = m => [...m.a, ...m.b].map(e => e[0]).sort().join(' ');   // the same edges, whichever way round
function normSeams(seams, shapes) {
  const ok = new Set(shapes.flatMap(s => { const K = [...sideKeys(s)]; return Array.from({length: Math.min(12, s.qty)}, (_, i) => K.map(k => `${s.id}/${i}/${k}`)).flat(); })), had = new Set();
  return (Array.isArray(seams) ? seams : []).slice(0, 200).flatMap(m => {
    const side = L => (Array.isArray(L) ? L : []).map(e => [String(e?.[0]), e?.[1] === -1 ? -1 : 1]), a = side(m?.a), b = m?.f ? [] : side(m?.b), all = [...a, ...b].map(e => e[0]);
    if (!a.length || (m.f ? a.length > 1 : !b.length) || new Set(all).size < all.length || all.some(r => !ok.has(r))) return [];
    const id = seamId({a, b}); if (had.has(id)) return []; had.add(id); return [{a, b, g: !!m.g, f: !!m.f}];
  });
}
