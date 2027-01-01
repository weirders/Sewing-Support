/* Automatic seams: find which edges of the drawn pieces belong together.
   Works from safe to less safe: cut-out corners and darts first, then how whole pieces go together,
   and after every step it closes what follows from the seams so far. Unsure means no seam. */
const NOSEAM = /handle|strap|hengsel|pocket|\bzak/i, ZIPNAME = /\b(zip|zipper|rits)/i;   // these lie on top of the bag, or close it
const slack = l => Math.max(.25, l * .02), same = (a, b, t = slack(Math.max(a, b))) => Math.abs(a - b) <= t;
/* keep: seams that stay as they are. Everything else is free to be matched. */
function findSeams(d, keep = []) {
  const M = fitModel({...d, seams: keep}, 'own'), used = new Set(), gap = new Set(), key = e => e.pi + '.' + e.si, DEG = Math.PI / 180;
  M.S.forEach(m => elts(m).forEach(([e]) => used.add(key(e))));
  const P = M.P.map((p, pi) => {                  // real edges, the angle at the start of each, and which way each faces
    const on = p.bad || NOSEAM.test(p.name) ? [] : p.sides.map((z, si) => si).filter(si => p.sides[si].len >= .05), n = on.length, B = bbox(ringOf(p.sides)), ang = new Map(), face = new Map();
    on.forEach((si, i) => {
      const a = p.sides[on[(i + n - 1) % n]].pts, b = p.sides[si].pts, u = [a.at(-1)[0] - a.at(-2)[0], a.at(-1)[1] - a.at(-2)[1]], w = [b[1][0] - b[0][0], b[1][1] - b[0][1]], q = b.at(-1), dx = q[0] - b[0][0], dy = q[1] - b[0][1];
      ang.set(si, Math.PI - p.sgn * Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]));
      const nx = dy * p.sgn, ny = -dx * p.sgn; face.set(si, Math.abs(nx) > Math.abs(ny) ? nx > 0 ? 'right' : 'left' : ny > 0 ? 'bottom' : 'top');
    });
    return {p, pi, on, ang, face, B, len: on.reduce((t, si) => t + p.sides[si].len, 0), rect: n === 4 && p.area > B.w * B.h * .97 && B.w > .3 && B.h > .3, zip: ZIPNAME.test(p.name)};
  });
  const len = e => M.P[e.pi].sides[e.si].len, sum = L => L.reduce((t, e) => t + len(e), 0), free = e => !used.has(key(e)), E = q => q.on.map(si => ({pi: q.pi, si})), whole = q => q.on.length && E(q).every(free);
  const side = (q, f) => { const mid = si => { const a = along(q.p.sides[si].pts, .5); return f === 'top' ? a[1] < q.B.y + q.B.h / 2 : f === 'bottom' ? a[1] > q.B.y + q.B.h / 2 : f === 'left' ? a[0] < q.B.x + q.B.w / 2 : a[0] > q.B.x + q.B.w / 2; }; return E(q).filter(e => q.face.get(e.si) === f && mid(e.si) && free(e)); };
  const sew = (A, B) => {
    if (!A.length || !B.length || ![...A, ...B].every(free)) return false;
    const was = parity(M).twist.length, m = makeSeam(M, A, B), s = {...m, g: false, f: false, i: M.S.length, name: `Seam ${M.S.length + 1}`}; M.S.push(s);
    if (parity(M).twist.length > was) { M.S.pop(); return false; }
    [...A, ...B].forEach(e => used.add(key(e))); return true;
  };
  /* what is still open: corners that lie on each other, the cloth angle there, and the open edges between them */
  const rim = () => {
    const t = corners(M), A = new Map(), at = new Map(), loops = [], seen = new Set(), add = (k, v) => A.set(k, (A.get(k) || 0) + v);
    P.forEach(q => q.on.forEach(si => add(t.find(t.end({pi: q.pi, si, dir: 1}, false)), q.ang.get(si)))); t.extra.forEach(k => add(t.find(k), Math.PI));
    const ends = e => [t.find(t.end({...e, dir: 1}, false)), t.find(t.end({...e, dir: 1}, true))], open = P.flatMap(q => E(q).filter(free));
    open.forEach(e => ends(e).forEach(k => at.set(k, [...(at.get(k) || []), e])));
    for (const e0 of open) {
      if (seen.has(key(e0))) continue; const L = [], V = []; let e = e0, k = ends(e)[0];
      while (e && !seen.has(key(e))) { seen.add(key(e)); L.push(e); V.push(k); const [a, b] = ends(e), to = a === k ? b : a, next = at.get(to); k = to; e = next.length === 2 ? next.find(x => !seen.has(key(x))) : null; }
      if (k === V[0] && V.every(k => at.get(k).length === 2)) loops.push({L, V});
    }
    return {A, at, loops};
  };
  const zipOn = () => {                           // where cloth folds back at a corner, equal neighbours close
    const {A, at} = rim(), lone = k => { const a = at.get(k); return a[0].pi === a[1].pi && Math.abs(A.get(k) - P[a[0].pi].ang.get(a.find(e => Math.abs(P[e.pi].ang.get(e.si) - A.get(k)) < 1e-6)?.si)) < 1e-6; };
    const bent = (e) => { const q = P[e.pi], i = q.on.indexOf(e.si); return [q.on[i], q.on[(i + 1) % q.on.length]].filter(si => q.ang.get(si) > 200 * DEG).length; };
    for (const [k, L] of [...at].sort((a, b) => A.get(b[0]) - A.get(a[0]))) {
      const a = A.get(k) / DEG; if (a < 240 || L.length !== 2 || L.some(e => gap.has(key(e))) || L[0] === L[1] || !same(len(L[0]), len(L[1]))) continue;
      if (lone(k) && !((Math.abs(a - 270) < 12 || a > 325) && L.every(e => bent(e) === 1))) continue;    // in one piece: a square cut-out corner or a narrow dart, not a neckline
      if (sew([L[0]], [L[1]])) return true;
    }
  };
  const flaps = () => { for (const q of P) for (let i = 0; i < q.on.length; i++) { // a U-shaped cut-out: its bottom is as long as both arms together
    const n = q.on.length, [a, m, b, c] = [0, 1, 2, 3].map(j => ({pi: q.pi, si: q.on[(i + j) % n]})); if (n < 6) break;
    if ([m, b].every(e => Math.abs(q.ang.get(e.si) / DEG - 270) < 12) && [a, c].every(e => q.ang.get(e.si) < 200 * DEG) && [a, m, b].every(free) && same(len(m), len(a) + len(b)) && sew([m], [a, b])) return true;
  } };
  const fill = () => {                            // a whole piece that fits an open ring, such as a base
    const R = rim().loops.filter(r => r.L.some(e => !whole(P[e.pi]))), low = r => r.L.reduce((t, e) => t + (along(M.P[e.pi].sides[e.si].pts, .5)[1] - P[e.pi].B.y) / P[e.pi].B.h, 0) / r.L.length;
    for (const q of P.filter(whole).sort((a, b) => a.zip - b.zip)) for (const r of R.sort((a, b) => (low(b) - low(a)) * (q.zip ? -1 : 1))) {
      const a = E(q), n = a.length, round = a.every(e => q.ang.get(e.si) > 165 * DEG), l = r.L.map(len); if (!same(q.len, sum(r.L))) continue;
      const fits = l.length === n && a.some((_, o) => [1, -1].some(s => l.every((v, i) => same(v, len(a[(o + s * i + n * n) % n])))));
      if ((round || fits) && sew(r.L, a)) return true;
    }
  };
  const shut = () => {                            // an open ring that folds flat between two corners where the cloth bends back
    const {A, loops} = rim(); let best = null;
    for (const {L, V} of loops) { if (L.length < 3 || L.some(e => gap.has(key(e)))) continue; const T = sum(L); for (let i = 0; i < L.length; i++) for (let j = i + 1, c = len(L[i]); j < L.length; c += len(L[j++])) { const s = Math.min(A.get(V[i]), A.get(V[j])); if (s >= 240 * DEG && same(c, T - c) && (!best || s > best.s + .01)) best = {s, a: L.slice(i, j), b: [...L.slice(j), ...L.slice(0, i)]}; } }
    return best && sew(best.a, best.b);
  };
  let last = false;                               // folding flat comes last: a zip may still have to go in between
  const settle = () => { for (let k = 0; k < 60 && (flaps() || zipOn() || fill() || (last && shut())); k++); };
  settle();
  // a wall that goes round a base: close the wall first
  for (const w of P) if (w.rect && whole(w)) for (const [a, b, c] of [['bottom', 'left', 'right'], ['left', 'top', 'bottom']]) if (whole(w) && P.some(q => q !== w && whole(q) && q.p.fab === w.p.fab && same(q.len, sum(side(w, a))))) { sew(side(w, b), side(w, c)); settle(); }
  // pieces that come in twos
  const pairs = [], strap = q => q.zip || (q.rect && Math.max(q.B.w, q.B.h) > 6 * Math.min(q.B.w, q.B.h)), inPair = new Set();
  P.forEach((a, i) => {
    if (inPair.has(a) || strap(a) || !E(a).some(free)) return;
    for (const b of P.slice(i + 1)) {
      if (inPair.has(b) || b.p.fab !== a.p.fab || a.on.length !== b.on.length || !same(a.len, b.len) || !E(b).some(free)) continue;
      const pos = (q, e, m) => { const c = along(q.p.sides[e.si].pts, .5), x = (c[0] - q.B.x) / q.B.w; return [m ? 1 - x : x, (c[1] - q.B.y) / q.B.h]; };
      const map = a.p.shape === b.p.shape ? E(a).map((e, j) => [e, E(b)[j]]) : [0, 1].map(m => E(a).map(e => [e, E(b).find(f => { const u = pos(a, e, 0), w = pos(b, f, m); return Math.hypot(u[0] - w[0], u[1] - w[1]) < .04 && same(len(e), len(f)); })])).find(L => L.every(x => x[1]));
      if (map) { pairs.push({a, b, map}); inPair.add(a).add(b); return; }
    }
  });
  pairs.sort((x, y) => y.a.p.area - x.a.p.area);
  const strips = (f = () => true) => P.filter(q => q.rect && whole(q) && !inPair.has(q) && f(q)), long = q => [['top', 'bottom'], ['left', 'right']].map(s => s.map(f => side(q, f))).sort((a, b) => sum(b[0]) - sum(a[0]))[0];
  const closest = (L, want, loose) => L.map(q => ({q, off: Math.abs(sum(long(q)[0]) - want)})).filter(x => x.off <= (loose ? want * .1 : slack(want))).sort((a, b) => a.off - b.off)[0]?.q;
  const mouth = q => {                            // the opening: everything between the two highest corners, or the highest edge
    const high = q.on.map((si, i) => [i, q.p.sides[si].pts[0]]).filter(([, p]) => p[1] < q.B.y + q.B.h * .16).sort((a, b) => a[1][0] - b[1][0]), n = q.on.length, run = [];
    if (high.length > 1) { const [a, b] = q.p.sgn > 0 ? [high[0][0], high.at(-1)[0]] : [high.at(-1)[0], high[0][0]]; for (let i = a; i !== b; i = (i + 1) % n) run.push({pi: q.pi, si: q.on[i]}); }
    return run.length ? run.filter(free) : E(q).filter(free).sort((a, b) => along(M.P[a.pi].sides[a.si].pts, .5)[1] - along(M.P[b.pi].sides[b.si].pts, .5)[1]).slice(0, 1);
  };
  const main = pairs[0];
  if (main) {
    const {a, b, map} = main, to = L => L.map(e => map.find(m => m[0].si === e.si)[1]), top = mouth(a), low = side(a, 'bottom'), rest = E(a).filter(e => free(e) && !top.some(t => t.si === e.si)), _ = [...top, ...to(top)].forEach(e => gap.add(key(e))), two = (q, L) => { const [x, y] = long(q); sew(x, L); sew(y, to(L)); settle(); };
    const gus = closest(strips(q => !q.zip && q.p.fab === a.p.fab), sum(rest)), ring = pairs.slice(1).find(s => s.a.rect && s.a.p.fab === a.p.fab && side(a, 'left').length && same(sum(side(s.a, 'left')), sum(side(a, 'left'))) && same(sum(side(a, 'left')), sum(side(a, 'right'))));
    if (rest.length > 1 && gus) two(gus, rest);
    else if (ring) { const L = side(a, 'left'), R = side(a, 'right'), bl = to(L), br = to(R); sew(R, side(ring.a, 'left')); sew(br, side(ring.a, 'right')); sew(L, side(ring.b, 'left')); sew(bl, side(ring.b, 'right')); settle(); }
    else {
      const base = low.length && closest(strips(q => !q.zip && q.p.fab === a.p.fab), sum(low));
      if (base) two(base, low); else { for (const f of ['left', 'right', 'bottom']) { const L = rest.filter(e => a.face.get(e.si) === f && free(e)); sew(L, to(L)); } const L = rest.filter(free); sew(L, to(L)); settle(); }
    }
    const t = top.filter(free), z = t.length && (closest(strips(q => q.zip), sum(t), true) || closest(strips(), sum(t))); if (z) two(z, t);
  } else {                                        // one body, closed by a strip between two opposite edges
    for (const q of strips().sort((x, y) => y.zip - x.zip || x.p.area - y.p.area)) for (const body of P.filter(x => x !== q && !x.zip && x.p.area > q.p.area && E(x).some(free)).sort((x, y) => y.p.area - x.p.area)) {
      const [x, y] = long(q), want = sum(x), hit = [['bottom', 'top'], ['left', 'right']].map(s => s.map(f => side(body, f))).filter(([u, v]) => u.length && v.length && same(sum(u), sum(v))).map(([u, v]) => ({u, v, off: Math.abs(sum(u) - want)})).filter(h => h.off <= (q.zip ? want * .1 : slack(want))).sort((m, n) => m.off - n.off)[0];
      if (!hit || !whole(q)) continue;
      const flip = q.face.get(x[0].si) === 'top' || q.face.get(x[0].si) === 'right'; sew(flip ? x : y, hit.u); sew(flip ? y : x, hit.v); settle();
    }
  }
  last = true; settle();                          // (edges in gap are openings)
  // an edge with exactly one partner of its length, on a piece that is not attached yet
  for (let go = true; go;) {
    go = false; const par = parity(M), L = P.flatMap(q => E(q).filter(e => free(e) && len(e) >= 5));
    for (const e of L) { const o = L.filter(f => f !== e && M.P[f.pi].fab === M.P[e.pi].fab && same(len(e), len(f))); if (o.length !== 1 || L.filter(f => f !== o[0] && same(len(o[0]), len(f))).length !== 1 || par.find(e.pi)[0] === par.find(o[0].pi)[0]) continue; if (sew([e], o)) { settle(); go = true; break; } }
  }
  const ref = L => L.map(e => [`${M.P[e.pi].id}/${M.P[e.pi].sides[e.si].key}`, e.dir]);
  // the order you would sew them in: zip first, and the cut-out corners of a front and back after their sides
  const twin = new Set([...inPair].map(q => q.pi)), rank = m => { const [a, b] = [m.a, m.b], z = [a, b].some(L => L.length === 1 && P[L[0].pi].zip && len(L[0]) > .45 * P[L[0].pi].len - Math.min(P[L[0].pi].B.w, P[L[0].pi].B.h)); return z ? 0 : a.length === 1 && b.length === 1 && a[0].pi === b[0].pi && twin.has(a[0].pi) && P[a[0].pi].face.get(a[0].si) !== P[b[0].pi].face.get(b[0].si) && Math.abs(Math.max(...[a[0], b[0]].map(e => P[e.pi].ang.get(e.si))) / DEG - 270) < 12 ? 2 : 1; };
  return [...M.S.slice(0, keep.length), ...M.S.slice(keep.length).map(m => [rank(m), m]).sort((x, y) => x[0] - y[0]).map(x => x[1])].map(m => keep[m.i] || {a: ref(m.a), b: ref(m.b), g: false, f: false});
}
/* seams of a design after matching. fresh: make all of them again; otherwise seams that fit stay, and only open or wrong ones change */
function autoSeams(d, fresh) {
  const M = fitModel(d, 'own'), twist = parity(M).twist, old = d.seams || [], bad = m => !m.g && !m.f && (seamInfo(M, m).bad === 'bad' || seamInfo(M, m).bad === 'none' || twist.includes(m));
  const keep = fresh ? [] : old.filter((_, i) => !bad(M.S[i])), out = findSeams(d, keep), used = new Set(out.flatMap(m => [...m.a, ...m.b].map(e => e[0])));
  const all = [...out, ...old.filter((m, i) => bad(M.S[i]) && ![...m.a, ...m.b].some(e => used.has(e[0])))];  // no better idea: leave it, the checks say what is wrong
  if (!d.ordered) return all;
  const at = new Map(old.map((m, i) => [seamId(m), i])), pos = m => at.get(seamId(m)) ?? 1e6; return all.sort((a, b) => pos(a) - pos(b));   // the person chose an order: keep it
}
