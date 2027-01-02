/* Drawn pieces. A shape is a list of points whose x, y, rounding and edge curves each point to a named
   parameter (a slider). Points that share a parameter move together. All sizes in cm.
   mirror: '' none, 'x' left-right, 'y' top-bottom, 'xy' both. On a mirrored axis only one side is stored,
   measured from the fold, and the slider shows the full width (so coordinate = value / 2). */
const r2 = n => Math.round(n * 100) / 100, snap1 = n => Math.round(n * 10) / 10;
const LET = i => i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + i % 26) + Math.floor(i / 26);
const axisK = (s, ax) => s.mirror.includes(ax) ? .5 : 1;
const pval = (s, id) => id && s.par[id] ? s.par[id].v : 0;
const source = s => s.pts.map(p => ({x: pval(s, p.x) * axisK(s, 'x'), y: pval(s, p.y) * axisK(s, 'y'), r: pval(s, p.r)}));
/* the full closed outline: v = corners, e[i] = edge from v[i] to v[i+1]; c = curve depth outwards, k = source edge */
function fullShape(s) {
  let v = source(s).map((p, i) => ({...p, i})), e = v.slice(1).map((_, i) => ({k: String(i), c: pval(s, s.curves[i])}));
  const cap = k => ({k, c: pval(s, s.curves[k])}), zero = a => Math.abs(a) < .005;
  if (!s.mirror) return {v, e: [...e, cap('b')], o: s.o};
  let first = 'a', last = 'b', o = s.o;
  if (s.mirror === 'xy' && v.length > 1 && v[0].y < v.at(-1).y - .005) { v = v.reverse(); e = e.reverse(); first = 'b'; last = 'a'; o = -o; }
  const reflect = (ax, key) => {
    const rv = v.map(p => ({...p, [ax]: -p[ax], m: 1})).reverse(), re = [...e].reverse();
    if (zero(v.at(-1)[ax])) { v = [...v, ...rv.slice(1)]; e = [...e, ...re]; } else { v = [...v, ...rv]; e = [...e, cap(key), ...re]; }
  };
  if (s.mirror === 'xy') { reflect('y', last); reflect('x', first); } else reflect(s.mirror, last);
  const ax = s.mirror === 'y' ? 'y' : 'x';
  if (zero(v[0][ax]) && v.length > 2) v = v.slice(0, -1); else e = [...e, cap(first)];
  return {v, e, o};
}
const normal = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return {L, x: dy / L, y: -dx / L}; };
function bend(a, b, depth, n = 32) {             // points after a, up to and including b
  if (!depth) return [[b.x, b.y]];
  const N = normal(a, b), cx = (a.x + b.x) / 2 + N.x * 2 * depth, cy = (a.y + b.y) / 2 + N.y * 2 * depth;
  return Array.from({length: n}, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]; });
}
function flatten(s) {
  const F = fullShape(s), n = F.v.length, cut = [];
  F.v.forEach((p, i) => {                         // rounded corners between two straight edges
    const a = F.v[(i + n - 1) % n], b = F.v[(i + 1) % n];
    if (!p.r || F.e[(i + n - 1) % n].c || F.e[i].c) return;
    const u = {x: a.x - p.x, y: a.y - p.y}, w = {x: b.x - p.x, y: b.y - p.y}, lu = Math.hypot(u.x, u.y), lw = Math.hypot(w.x, w.y);
    if (lu < .01 || lw < .01) return;
    const th = Math.acos(Math.max(-1, Math.min(1, (u.x * w.x + u.y * w.y) / lu / lw)));
    if (th < .05 || th > Math.PI - .02) return;
    const d = Math.min(p.r / Math.tan(th / 2), a.r ? lu / 2 : lu, b.r ? lw / 2 : lw), r = d * Math.tan(th / 2);
    const A = {x: p.x + u.x / lu * d, y: p.y + u.y / lu * d}, B = {x: p.x + w.x / lw * d, y: p.y + w.y / lw * d};
    const h = r / Math.sin(th / 2), mx = u.x / lu + w.x / lw, my = u.y / lu + w.y / lw, ml = Math.hypot(mx, my), C = {x: p.x + mx / ml * h, y: p.y + my / ml * h};
    let a0 = Math.atan2(A.y - C.y, A.x - C.x), a1 = Math.atan2(B.y - C.y, B.x - C.x), da = a1 - a0;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    const m = 2 * Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 30)));   // even, so the arc can be split in the middle
    cut[i] = {A, B, arc: Array.from({length: m + 1}, (_, j) => [C.x + r * Math.cos(a0 + da * j / m), C.y + r * Math.sin(a0 + da * j / m)])};
  });
  const poly = [], edges = [], sides = [], half = c => c ? c.arc.length >> 1 : 0;
  F.v.forEach((p, i) => {
    const b = F.v[(i + 1) % n], from = cut[i] ? cut[i].B : p, to = cut[(i + 1) % n] ? cut[(i + 1) % n].A : b;
    if (cut[i]) poly.push(...cut[i].arc); else poly.push([p.x, p.y]);
    const run = bend(from, to, F.e[i].c * F.o);
    poly.push(...run.slice(0, -1));
    edges.push({k: F.e[i].k, m: !!(p.m || b.m) && !/[ab]/.test(F.e[i].k), pts: [[from.x, from.y], ...run]});
    const c0 = cut[i], c1 = cut[(i + 1) % n];      // the same edge with half of each rounded corner: together these go all the way round
    sides.push({k: F.e[i].k, pts: [...(c0 ? c0.arc.slice(half(c0), -1) : []), [from.x, from.y], ...run, ...(c1 ? c1.arc.slice(1, half(c1) + 1) : [])]});
  });
  const seen = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .002; });
  return {poly: seen, edges, sides, v: F.v};
}
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function offset(P, d, src = []) {                 // d > 0 grows the outline, mitred corners; src collects which corners each new point came from
  const sg = Math.sign(area(P)) || 1, n = P.length, out = [];
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const n1 = normal({x: a[0], y: a[1]}, {x: p[0], y: p[1]}), n2 = normal({x: p[0], y: p[1]}, {x: b[0], y: b[1]});
    const x1 = n1.x * sg * d, y1 = n1.y * sg * d, x2 = n2.x * sg * d, y2 = n2.y * sg * d, dot = n1.x * n2.x + n1.y * n2.y;
    const outer = (n1.x * n2.y - n1.y * n2.x) * sg * d > 0;   // only outward points are cut off blunt
    if (dot < (outer ? -.75 : -.995)) { out.push([p[0] + x1, p[1] + y1], [p[0] + x2, p[1] + y2]); src.push([i], [i]); }
    else src.push([i]), out.push([p[0] + (x1 + x2) / (1 + dot), p[1] + (y1 + y2) / (1 + dot)]);
  });
  return untangle(out, src, sg);
}
/* A rounding or short edge smaller than the offset turns inside out and leaves a little loop. Cut such loops off where the lines meet. */
function untangle(P, src, sg) {
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const loop = () => {
    const n = P.length;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (!i && j === n - 1) continue;
      const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % n], u = side(c, d, a), v = side(c, d, b);
      if (side(a, b, c) * side(a, b, d) >= -1e-9 || u * v >= -1e-9) continue;
      const t = u / (u - v), X = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], A = area([X, ...P.slice(i + 1, j + 1)]) * sg, B = area([X, ...P.slice(j + 1), ...P.slice(0, i + 1)]) * sg;
      if (A < 0 && B > 0) { src.splice(i + 1, j - i, src.slice(i + 1, j + 1).flat()); P.splice(i + 1, j - i, X); return true; }
      if (B < 0 && A > 0) { const t2 = [...src.slice(j + 1), ...src.slice(0, i + 1)].flat(), k = src.slice(i + 1, j + 1), q = P.slice(i + 1, j + 1); src.splice(0, src.length, t2, ...k); P.splice(0, P.length, X, ...q); return true; }
    }
  };
  for (let k = 0; k < 60 && loop(); k++);
  return P;
}
function crosses(P) {
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % n];
    if (side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9) return true;
  }
  return false;
}
const bbox = P => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return {x: Math.min(...X), y: Math.min(...Y), w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y)}; };
function shapeGeom(s) {                           // in the shape's own coordinates
  const f = flatten(s), cut = s.add && s.sa ? offset(f.poly, s.sa) : f.poly, seam = !s.sa ? null : s.add ? f.poly : offset(f.poly, -s.sa);
  const thin = !!seam && !s.add && (crosses(seam) || area(seam) * area(f.poly) <= 0);
  return {...f, cut, seam, thin, bad: crosses(f.poly) || Math.abs(area(f.poly)) < .5};
}
function shapePiece(s) {                          // ready for the cut list, layout and print
  const g = shapeGeom(s), b = bbox(g.cut), mv = P => P && P.map(p => [r2(p[0] - b.x), r2(p[1] - b.y)]);
  const n = g.poly.length, rect = n === 4 && g.poly.every((p, i) => { const q = g.poly[(i + 1) % 4]; return Math.abs(p[0] - q[0]) < .01 || Math.abs(p[1] - q[1]) < .01; });
  return {name: s.name, fab: s.fab, qty: s.qty, pair: s.pair, w: r1(b.w), h: r1(b.h), sa: s.sa, poly: mv(g.cut), seam: mv(g.seam), drawn: !rect, bad: g.bad, thin: g.thin};
}
/* Build a shape from plain numbers. Equal coordinates become one shared parameter. */
function fromPoints(pts, mirror, curves = {}, o = 1, extra = {}) {
  const off = ax => mirror.includes(ax) ? 0 : Math.min(...pts.map(p => p[ax]));
  const ox = off('x'), oy = off('y'), par = {}; let n = 0;
  const S = {id: extra.id, name: extra.name || 'Piece', fab: extra.fab || 'main', qty: extra.qty || 1, pair: !!extra.pair, sa: extra.sa ?? 1, add: extra.add ?? true, mirror, o, pts: [], curves: {}, par}; if (extra.note) S.note = extra.note; if (extra.en) S.en = extra.en;
  const P = pts.map((p, i) => ({x: p.x - ox, y: p.y - oy, r: p.r || 0, l: p.l || LET(i)}));
  const make = (k, v, name) => { const id = 'q' + n++; par[id] = {k, v: r2(v), name}; return id; };
  const ids = {x: [], y: []};
  for (const ax of ['x', 'y']) {
    const m = mirror.includes(ax), k = m ? 2 : 1, vals = [];
    P.forEach((p, i) => { if (Math.abs(p[ax]) < .05) return; let g = vals.find(g => Math.abs(g.v - p[ax]) < .05); if (!g) vals.push(g = {v: p[ax], at: []}); g.at.push(i); });
    const max = Math.max(...vals.map(g => g.v)), W = ax === 'x' ? 'Width' : 'Height';
    vals.sort((a, b) => b.v - a.v).forEach(g => { const L = g.at.map(i => P[i].l).slice(0, 4).join(', '); const id = make(ax, g.v * k, vals.length === 1 || (!m && g.v === max) ? W : m ? `${W} at ${L}` : `${L} from the ${ax === 'x' ? 'left' : 'top'}`); g.at.forEach(i => ids[ax][i] = id); });
  }
  P.forEach((p, i) => S.pts.push({x: ids.x[i] || null, y: ids.y[i] || null, r: p.r ? make('r', p.r, `Rounding at ${p.l}`) : null, l: p.l}));
  for (const k in curves) if (curves[k]) S.curves[k] = make('c', curves[k], `Curve ${edgeTag(S, k)}`);
  return S;
}
const keepOf = s => ({id: s.id, name: s.name, fab: s.fab, qty: s.qty, pair: s.pair, sa: s.sa, add: s.add, note: s.note});
/* one side of a closed outline, as an open path that starts and ends at the fold */
function halfPath(F, ax) {
  const ot = ax === 'x' ? 'y' : 'x', n = F.v.length, B = bbox(F.v.map(p => [p.x, p.y])), c = ax === 'x' ? B.x + B.w / 2 : B.y + B.h / 2;
  const V = F.v.map(p => ({...p, [ax]: p[ax] - c}));
  let best = null;
  for (let s = 0; s < n; s++) {
    if (!(V[s][ax] > .01 && V[(s + n - 1) % n][ax] <= .01)) continue;
    const pts = [], e = []; let i = s;
    while (V[i][ax] > .01 && pts.length < n) { pts.push(V[i]); e.push(F.e[i].c); i = (i + 1) % n; }
    const cross = (a, b) => { const t = a[ax] / (a[ax] - b[ax]); return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, r: 0, [ax]: 0}; };
    const before = V[(s + n - 1) % n], ce = F.e[(s + n - 1) % n].c, end = V[i], cb = e.pop(), out = {pts: [...pts], e, a: 0, b: 0};
    const flat = (p, q) => Math.abs(p[ot] - q[ot]) < .02;
    if (Math.abs(before[ax]) <= .01) { out.pts.unshift({...before, [ax]: 0}); out.e.unshift(ce); } else if (flat(before, pts[0])) out.a = ce; else { out.pts.unshift(cross(pts[0], before)); out.e.unshift(0); }
    if (Math.abs(end[ax]) <= .01) { out.pts.push({...end, [ax]: 0}); out.e.push(cb); } else if (flat(end, pts.at(-1))) out.b = cb; else { out.pts.push(cross(pts.at(-1), end)); out.e.push(0); }
    if (!best || out.pts.length > best.pts.length) best = out;
  }
  return best;
}
const pathShape = (h, mirror, o, keep) => fromPoints(h.pts.map(p => ({x: p.x, y: p.y, r: p.r})), mirror, {...h.e, a: h.a, b: h.b}, o, keep);
function setMirror(s, to) {
  const F = fullShape(s), keep = keepOf(s);
  if (!to) return fromPoints(F.v.map(p => ({x: p.x, y: p.y, r: p.r})), '', {...F.e.slice(0, -1).map(e => e.c), b: F.e.at(-1).c}, F.o, keep);
  if (to !== 'xy') { const h = halfPath(F, to); return h && pathShape(h, to, F.o, keep); }
  const half = halfPath(F, 'x'); if (!half) return null;
  const h = halfPath(fullShape(pathShape(half, 'x', F.o, keep)), 'y'); if (!h) return null;
  // the lower half runs across the vertical fold: keep the part right of it
  const V = h.pts, E = h.e, i = V.findIndex((p, j) => j && ((V[j - 1].x > .01) !== (p.x > .01)));
  let run, e, a = h.a, b = h.b, o = F.o;
  if (i < 0) { run = V.filter(p => p.x > -.01); e = E.slice(0, run.length - 1); }
  else if (V[0].x > .01) { run = V.slice(0, i); e = E.slice(0, i - 1); b = 0; if (Math.abs(V[i].x) <= .01) { run.push({...V[i], x: 0}); e.push(E[i - 1]); } else b = E[i - 1]; }
  else { const st = Math.abs(V[i - 1].x) <= .01 ? i - 1 : i; run = V.slice(st).map((p, j) => j ? p : {...p, x: Math.max(0, p.x)}); e = E.slice(st); a = st === i ? E[i - 1] : 0; }
  return pathShape({pts: run.map(p => ({...p, y: Math.abs(p.y)})), e, a, b}, 'xy', o, keep);
}
function flipShape(s, ax) {
  if (s.mirror.includes(ax)) return s;
  const P = source(s), c = {}; for (const k in s.curves) c[k] = pval(s, s.curves[k]);
  return fromPoints(P.map((p, i) => ({...p, [ax]: -p[ax], l: s.pts[i].l})), s.mirror, c, -s.o, {...keepOf(s), en: s.en});
}
/* Freehand line to a few points with curves. Returns [{x, y, d}], d = curve depth of the edge that ends here. */
function fitStroke(R, tol) {
  const a = R[0], b = R.at(-1), N = normal(a, b), end = d => [{x: b.x, y: b.y, d}];
  if (R.length < 3) return end(0);
  if (N.L < tol * 2) { let m = 1, best = 0; R.forEach((p, i) => { const q = Math.hypot(p.x - a.x, p.y - a.y); if (q > best) { best = q; m = i; } }); return best < tol * 2 || m === R.length - 1 ? end(0) : [...fitStroke(R.slice(0, m + 1), tol), ...fitStroke(R.slice(m), tol)]; }
  let sy = 0, sm = 0; const Q = R.map(p => { const t = ((p.x - a.x) * -N.y + (p.y - a.y) * N.x) / N.L, y = (p.x - a.x) * N.x + (p.y - a.y) * N.y, m = 4 * t * (1 - t); sy += y * m; sm += m * m; return {t, y, m}; });
  const d = sm ? sy / sm : 0; let err = 0, far = 0, at = R.length >> 1;
  Q.forEach((q, i) => { err = Math.max(err, Math.abs(q.y - d * q.m), Math.max(-q.t, q.t - 1) * N.L); if (Math.abs(q.y) > far) { far = Math.abs(q.y); at = i; } });
  if (err <= tol && Math.abs(d) < N.L * .4) return end(Math.abs(d) < tol * .7 ? 0 : d);
  at = Math.max(1, Math.min(R.length - 2, at));
  return [...fitStroke(R.slice(0, at + 1), tol), ...fitStroke(R.slice(at), tol)];
}
/* Drawing in progress {mirror, pts: [{x, y, d}]} to a shape, or null when it encloses nothing */
const strokePath = pts => pts.flatMap((p, i) => i ? bend(pts[i - 1], p, p.d || 0) : [[p.x, p.y]]);
function finishDrawing(dr, keep) {
  let P = dr.pts, m = dr.mirror; const c = {}; let closeD = 0;
  if (!m && P.length > 2 && Math.hypot(P[0].x - P.at(-1).x, P[0].y - P.at(-1).y) < .05) { closeD = P.at(-1).d || 0; P = P.slice(0, -1); }
  if (P.length < (m === 'xy' ? 1 : m ? 2 : 3)) return null;
  const F = P[0], L = P.at(-1), ring = strokePath(dr.pts);
  if (m === 'x') ring.push([0, L.y], [0, F.y]); if (m === 'y') ring.push([L.x, 0], [F.x, 0]);
  if (m === 'xy') { if (F.y < L.y) ring.push([0, L.y], [0, 0], [F.x, 0]); else ring.push([L.x, 0], [0, 0], [0, F.y]); }
  const A = area(ring); if (Math.abs(A) < 1) return null;
  const o = Math.sign(A); P.forEach((p, i) => { if (i && p.d) c[i - 1] = p.d * o; }); if (closeD) c.b = closeD * o;
  return fromPoints(P, m, c, o, keep);
}

/* ---------- parameters and links ----------
   'p:w' a slider of the template, 'q:<shape>.<id>' a parameter of a drawn piece, 'e:<shape>.<edge>' the length of one of its edges */
const LIM = {x: [0, 300], y: [0, 300], r: [0, 100], c: [-60, 60], e: [.5, 300]};
function paramRefs(d) {
  const T = TYPES[d.type];
  return [...T.f.filter(f => typeof T.def[f[0]] !== 'boolean' && (!f[5] || d.p[f[5]])).map(f => ({ref: 'p:' + f[0], group: T.name, name: f[1]})),
    ...d.shapes.flatMap(s => [...edgeKs(s).map(k => ({ref: `e:${s.id}.${edgeKey(s, k)}`, group: s.name, name: edgeTitle(s, k)})), ...Object.keys(s.par).map(id => ({ref: `q:${s.id}.${id}`, group: s.name, name: parName(s, id), place: isPlace(s.par[id])}))])];
}
const shapeOf = (d, ref) => d.shapes.find(s => s.id === ref.slice(2).split('.')[0]), partOf = ref => ref.slice(ref.indexOf('.') + 1);
const parOf = (d, ref) => shapeOf(d, ref)?.par[partOf(ref)];
const getParam = (d, ref) => ref[0] === 'p' ? d.p[ref.slice(2)] : ref[0] === 'e' ? r2(edgeLens(shapeOf(d, ref) || {pts: [{l: ''}], curves: {}, par: {}, mirror: ''})[partOf(ref)] || 0) : parOf(d, ref)?.v;
const limits = (d, ref) => { if (ref[0] === 'p') { const f = TYPES[d.type].f.find(f => f[0] === ref.slice(2)); return [f[2], f[3]]; } return LIM[ref[0] === 'e' ? 'e' : parOf(d, ref).k]; };
const putParam = (d, ref, v) => { if (ref[0] === 'p') { d.p[ref.slice(2)] = v; return; } const s = shapeOf(d, ref); if (ref[0] === 'e') setEdge(s, partOf(ref), v); else parOf(d, ref).v = v; edgeMemo.delete(s); };
const linkOf = (d, ref) => d.links.find(l => l.m.includes(ref));
/* Move one slider and everything linked to it. Stops where the first linked slider hits its limit. */
function moveGroup(d, ref, v) {
  const L = linkOf(d, ref), mem = L ? L.m : [ref], b = L?.base || {};
  const k = m => !L || L.mode === 'same' || m === ref ? [1, 0] : L.mode === 'ratio' ? [b[m] / b[ref], 0] : [1, b[m] - b[ref]];
  let lo = -1e9, hi = 1e9;
  for (const m of mem) { const [f, a] = k(m), [l, h] = limits(d, m); if (!f) continue; const e = [(l - a) / f, (h - a) / f].sort((x, y) => x - y); lo = Math.max(lo, e[0]); hi = Math.min(hi, e[1]); }
  v = Math.max(lo, Math.min(hi, v));
  for (const m of [ref, ...mem.filter(m => m !== ref)]) { const [f, a] = k(m), to = r2(v * f + a); if (Math.abs(getParam(d, m) - to) > .004) putParam(d, m, to); }
}
/* Sliders of one piece also move each other (a corner belongs to two edges), so a change can reach further links. */
function setParam(d, ref, v) {
  const open = new Set(d.links), was = new Map(d.links.flatMap(l => l.m).filter(m => m[0] !== 'p').map(m => [m, getParam(d, m)]));
  open.delete(linkOf(d, ref)); moveGroup(d, ref, v);
  for (let hit = true; hit;) {
    hit = false;
    for (const l of open) { const m = l.m.find(m => was.has(m) && Math.abs(getParam(d, m) - was.get(m)) > .015); if (m) { open.delete(l); moveGroup(d, m, getParam(d, m)); hit = true; } }
  }
}
function rebase(d) { for (const L of d.links) { if (L.mode === 'same') setParam(d, L.m[0], getParam(d, L.m[0])); L.base = Object.fromEntries(L.m.map(m => [m, getParam(d, m)])); } }
function setLink(d, refs, mode, lead) {
  d.links = d.links.map(l => ({...l, m: l.m.filter(m => !refs.includes(m))})).filter(l => l.m.length > 1);
  if (refs.length < 2) return;
  const L = {mode, m: [lead, ...refs.filter(r => r !== lead)], base: Object.fromEntries(refs.map(m => [m, getParam(d, m)]))};
  d.links.push(L); if (mode === 'same') { setParam(d, lead, getParam(d, lead)); rebase(d); }
}

/* ---------- sizes along the edges ---------- */
const boxHits = (R, x, y, w, h) => R.some((a, i) => { const b = R[(i + 1) % R.length]; let lo = 0, hi = 1; for (const [p, d, m, q] of [[a[0], b[0] - a[0], x, x + w], [a[1], b[1] - a[1], y, y + h]]) { if (Math.abs(d) < 1e-9) { if (p < m || p > q) return false; continue; } const t = [(m - p) / d, (q - p) / d].sort((u, v) => u - v); lo = Math.max(lo, t[0]); hi = Math.min(hi, t[1]); } return lo < hi; });
/* Put a number beside each edge without covering another one. L: [{pts, text, out}], sg: winding of the outline, f: letter height,
   taken: boxes [x, y, w, h] that are already in use. Returns [{x, y, text, out}] with x, y the middle of the number. */
function edgeNumbers(L, sg, f, taken, R, gap = 0) {
  const mid = (P, t) => { let r = plen(P) * t; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (r <= l || i === P.length - 1) { const u = l ? Math.min(1, r / l) : 0; return {x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, nx: (b[1] - a[1]) / (l || 1) * sg, ny: (a[0] - b[0]) / (l || 1) * sg}; } r -= l; } };
  return L.map((e, i) => ({...e, i, len: plen(e.pts)})).sort((a, b) => a.len - b.len).map(e => {
    const w = e.text.length * f * .56, h = f * .8; let best = null;
    search: for (const far of [0, .7, 1.5, 2.4]) for (const flip of gap && far < 1 ? [1, -1] : [1]) for (const t of [.5, .35, .65, .2, .8]) {
      const m = mid(e.pts, t), k = (e.out ? 1 : -1) * flip, off = gap + f * (.45 + far) + Math.abs(m.nx) * w / 2 + Math.abs(m.ny) * h / 2, x = m.x + m.nx * k * off, y = m.y + m.ny * k * off, B = [x - w / 2, y - h / 2, w, h];
      const cost = taken.reduce((c, q) => c + Math.max(0, Math.min(B[0] + w, q[0] + q[2]) - Math.max(B[0], q[0])) * Math.max(0, Math.min(B[1] + h, q[1] + q[3]) - Math.max(B[1], q[1])), 0) / (w * h) + (boxHits(R, ...B) ? .5 : 0) + far * .12 + (flip < 0 ? .1 : 0);
      if (!best || cost < best.cost - 1e-6) best = {cost, x, y, B, flip}; if (cost < .001 + far * .12) break search;
    }
    taken.push(best.B); return {x: best.x, y: best.y, text: e.text, out: e.out, flip: best.flip < 0, i: e.i};
  });
}
const numbersSVG = (N, f) => N.map(n => `<text x="${r2(n.x)}" y="${r2(n.y + f * .36)}" font-size="${r2(f)}" text-anchor="middle" class="len${n.out ? ' cutn' : n.flip ? ' off' : ''}">${n.text}</text>`).join('');

/* ---------- names on the pieces ---------- */
const shortLabel = n => n.match(/^Piece (\S{1,3})(?: lining)?(?: \d+)?$/)?.[1] || '';     // "Piece C lining 2" -> "C", for narrow strips
/* the roomiest place inside an outline, so that a name does not land in a hollow. Returns {x, y, r}; r = distance to the edge */
function labelSpot(P) {
  const b = bbox(P), edge = (x, y) => { let m = 1e9, c = false; P.forEach((a, i) => { const q = P[(i + 1) % P.length], dx = q[0] - a[0], dy = q[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); if ((a[1] > y) !== (q[1] > y) && x < dx * (y - a[1]) / dy + a[0]) c = !c; }); return c ? m : -m; };
  const mx = b.x + b.w / 2, my = b.y + b.h / 2; let best = {x: mx, y: my, r: edge(mx, my)}; const wide = Math.min(b.w, b.h) / 2, good = best.r;
  if (good > wide * .8) return best;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const x = b.x + b.w * i / 16, y = b.y + b.h * j / 16, r = edge(x, y), s = r - Math.hypot(x - mx, y - my) * .02; if (s > (best.s ?? best.r * .999)) best = {x, y, r, s}; }
  return best;
}
/* name in the middle of a piece: whole when it fits, else its short label */
function nameOn(P, name, size) {
  const s = labelSpot(P), b = bbox(P), fit = (t, max) => Math.min(max, 2 * s.r * .8, Math.max(2 * s.r, s.r > Math.min(b.w, b.h) * .4 ? b.w : 0) * .86 / (t.length * .6)), a = fit(name, size), k = shortLabel(name);
  return a < size * .6 && k ? {...s, text: k, size: fit(k, size * 1.3)} : {...s, text: name, size: a};
}
