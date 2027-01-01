/* Patterns from a PDF: turns lines or a scanned picture into pieces. No browser parts here, all sizes in cm.
   Outline V: [{x, y, r, d, dash}], d = curve depth of the edge to the next point (same sign as bend), r = rounding, dash = that edge is dashed. */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const turn = (ax, ay, bx, by) => Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const offLine = (p, a, b) => { const L = dist(a, b); return L ? Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L : dist(p, a); };
function thinOut(R, tol) {                         // Douglas-Peucker, returns the indexes that stay
  const keep = [0], go = (i, j) => { let m = 0, at = 0; for (let k = i + 1; k < j; k++) { const e = offLine(R[k], R[i], R[j]); if (e > m) { m = e; at = k; } } if (m > tol) { go(i, at); go(at, j); } else keep.push(j); };
  go(0, R.length - 1); return keep;
}
/* ---------- a dense closed line to a few corners, roundings and curves ---------- */
function fitOutline(pts, noise = 0) {
  let P = pts.filter((p, i) => dist(p, pts[(i + pts.length - 1) % pts.length]) > .0005);
  P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(dist(p, q) / .05)); return Array.from({length: n}, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, p[2]]); });
  const n = P.length; if (n < 8) return null;
  const at = i => P[(i % n + n) % n], cum = [0]; for (let i = 0; i < n; i++) cum.push(cum[i] + dist(P[i], at(i + 1)));
  const arm = .4, T = new Float64Array(n); let f = 0, b = 0;
  const pos = i => cum[(i % n + n) % n] + Math.floor(i / n) * cum[n];
  b = -n; f = 0;
  for (let i = 0; i < n; i++) { while (pos(b + 1) <= pos(i) - arm) b++; while (pos(f) < pos(i) + arm) f++; const p = at(i), u = at(b), w = at(f); T[i] = Math.abs(turn(p[0] - u[0], p[1] - u[1], w[0] - p[0], w[1] - p[1])); }
  let C = []; for (let i = 0; i < n; i++) if (T[i] > .55) { let top = true; for (let s = 1; top && pos(i + s) - pos(i) < arm && s < n; s++) if (T[(i + s) % n] > T[i] + 1e-9) top = false; for (let s = 1; top && pos(i) - pos(i - s) < arm && s < n; s++) if (T[(i - s + n) % n] >= T[i] - 1e-9) top = false; if (top) C.push(i); }
  const c0 = P.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), R = P.map(p => dist(p, c0)), rm = R.reduce((a, x) => a + x, 0) / n;
  if (!C.length && R.every(r => Math.abs(r - rm) < .03 + noise * 2 + rm * .004)) return {circle: rm, V: [{x: c0[0] - rm, y: c0[1]}]};
  if (!C.length) { let m = 0; R.forEach((r, i) => { if (r > R[m]) m = i; }); C = [m]; }
  const S = [];                                    // stretches {pts, line}
  C.forEach((c, k) => {
    let e = C[(k + 1) % C.length]; if (e <= c) e += n;
    const run = []; for (let i = c; i <= e; i++) run.push(at(i));
    const K = thinOut(run, .03 + noise), flat = .004 + noise;
    let from = 0;
    for (let j = 1; j < K.length; j++) {
      let a = K[j - 1], z = K[j]; const L = dist(run[a], run[z]); if (L < (K.length === 2 ? .05 : j === 1 || j === K.length - 1 ? 1 : noise ? 2.5 : 1.5)) continue;
      if (K.length > 2) {                          // straight, or a flat bit of a curve? look at the middle, then see how far the line goes
        const t = Math.floor((z - a) * .15), u = run[a + t], w = run[z - t], W = normal({x: u[0], y: u[1]}, {x: w[0], y: w[1]}); let sy = 0, sm = 0;
        for (let i = a + t; i <= z - t; i++) { const q = (i - a - t) / (z - a - 2 * t || 1), m = 4 * q * (1 - q); sy += ((run[i][0] - u[0]) * W.x + (run[i][1] - u[1]) * W.y) * m; sm += m * m; }
        if (Math.abs(sy / (sm || 1)) > .003 + noise * .4) continue;
        const A = a, Z = z; a += t; z -= t; while (a > A && offLine(run[a - 1], u, w) < flat) a--; while (z < Z && offLine(run[z + 1], u, w) < flat) z++;
      }
      if (a > from) S.push({pts: run.slice(from, a + 1)}); S.push({pts: run.slice(a, z + 1), line: true}); from = z;
    }
    if (from < run.length - 1) S.push({pts: run.slice(from)});
  });
  /* best straight line through each straight stretch */
  for (const s of S) if (s.line) {
    const q = s.pts, cut = Math.floor(q.length * .22), z = q.slice(cut, q.length - cut), m = z.length, mx = z.reduce((a, p) => a + p[0], 0) / m, my = z.reduce((a, p) => a + p[1], 0) / m; let xx = 0, yy = 0, xy = 0;
    for (const p of z) { xx += (p[0] - mx) ** 2; yy += (p[1] - my) ** 2; xy += (p[0] - mx) * (p[1] - my); }
    const g = Math.atan2(2 * xy, xx - yy) / 2; s.o = [mx, my]; s.u = [Math.cos(g), Math.sin(g)]; s.dash = q.filter(p => p[2]).length > q.length / 2;
    if (m < 3) { const L = dist(q[0], q.at(-1)) || 1; s.o = q[0]; s.u = [(q.at(-1)[0] - q[0][0]) / L, (q.at(-1)[1] - q[0][1]) / L]; }
    for (const k of [0, 1]) if (Math.abs(s.u[1 - k]) < Math.max(.003, noise * .5)) { s.u = k ? [0, 1] : [1, 0]; }
  }
  const meet = (a, b) => { const D = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(D) < .05) return null; const t = ((b.o[0] - a.o[0]) * b.u[1] - (b.o[1] - a.o[1]) * b.u[0]) / D; return [a.o[0] + a.u[0] * t, a.o[1] + a.u[1] * t]; };
  const V = [], N = S.length;
  S.forEach((s, i) => {
    const q = S[(i + N - 1) % N], nx = S[(i + 1) % N], p = s.pts[0];
    if (s.line) {
      if (q.round) return V.push({...q.round, d: 0, dash: s.dash});
      const X = q.line && meet(q, s), use = X && dist(X, p) < .15 ? X : p; return V.push({x: use[0], y: use[1], d: 0, dash: s.dash});
    }
    if (q.line && nx.line && N > 2) {              // straight, arc, straight: a rounded corner
      const X = meet(q, nx), m = s.pts[s.pts.length >> 1], e = s.pts.at(-1);
      if (X) {
        const a = dist(X, p), z = dist(X, e), u = [(p[0] - X[0]) / a, (p[1] - X[1]) / a], w = [(e[0] - X[0]) / z, (e[1] - X[1]) / z], h = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1]))) / 2;
        if (a > .1 && z > .1 && h > .2 && h < 1.5) {
          let bi = [u[0] + w[0], u[1] + w[1]]; const bl = Math.hypot(...bi); bi = [bi[0] / bl, bi[1] / bl];
          const near = s.pts.reduce((t, p) => Math.min(t, dist(p, X)), 1e9), r = near / (1 / Math.sin(h) - 1), O = [X[0] + bi[0] * r / Math.sin(h), X[1] + bi[1] * r / Math.sin(h)], d = r / Math.tan(h);
          if (r > .15 && d < a + 1.2 && d < z + 1.2 && Math.max(a, z) < d + 1.5 && s.pts.every(p => { const k = Math.max((p[0] - X[0]) * u[0] + (p[1] - X[1]) * u[1], (p[0] - X[0]) * w[0] + (p[1] - X[1]) * w[1]); return k > d || Math.abs(dist(p, O) - r) < .06 + noise + r * .01; })) { s.round = {x: X[0], y: X[1], r: Math.round(r * 20) / 20}; return; }
        }
      }
    }
    let prev = {x: p[0], y: p[1]}; const dash = s.pts.filter(p => p[2]).length > s.pts.length / 2;
    for (const z of fitStroke(s.pts.map(p => ({x: p[0], y: p[1]})), .08 + noise)) { V.push({...prev, d: z.d || 0, dash}); prev = {x: z.x, y: z.y}; }
  });
  if (S[N - 1].round && S[0].line) Object.assign(V[0], S[N - 1].round);
  return {V: tidy(V)};
}
/* nearly upright and level edges become exactly so; points in the middle of a straight edge go */
function tidy(V) {
  V = V.map(p => ({...p}));
  for (let again = true; again && V.length > 3;) {
    again = false;
    for (let i = 0; i < V.length; i++) {
      const a = V[(i + V.length - 1) % V.length], p = V[i], b = V[(i + 1) % V.length]; if (p.r || a.d || p.d || !!a.dash !== !!p.dash) continue;
      if (Math.abs(turn(p.x - a.x, p.y - a.y, b.x - p.x, b.y - p.y)) < .03 && offLine([p.x, p.y], [a.x, a.y], [b.x, b.y]) < .06) { V.splice(i, 1); again = true; break; }
    }
  }
  for (const [ax, ot] of [['x', 'y'], ['y', 'x']]) V.forEach((p, i) => { const q = V[(i + 1) % V.length]; if (!p.d && Math.abs(p[ax] - q[ax]) < Math.min(.08, .01 * Math.abs(p[ot] - q[ot]))) p[ax] = q[ax] = (p[ax] + q[ax]) / 2; });
  return V;
}
const ringV = V => { const P = V.map(p => [p.x, p.y]); return P.length > 2 ? Math.sign(area(V.flatMap((p, i) => bend(p, V[(i + 1) % V.length], p.d || 0, 8)))) || 1 : 1; };
const edgeLen = (V, k) => { const a = V[k], b = V[(k + 1) % V.length]; return Math.hypot(a.x - b.x, a.y - b.y); };
const spin = (V, g, o = {x: 0, y: 0}, to = o) => { const c = Math.cos(g), s = Math.sin(g); return V.map(p => ({...p, x: to.x + (p.x - o.x) * c - (p.y - o.y) * s, y: to.y + (p.x - o.x) * s + (p.y - o.y) * c})); };
function shrink(V, d) {                            // from the outside of a drawn line to its middle
  const o = ringV(V), n = V.length;
  return V.map((p, i) => { const a = V[(i + n - 1) % n], b = V[(i + 1) % n], n1 = normal(a, p), n2 = normal(p, b), k = Math.max(.3, 1 + n1.x * n2.x + n1.y * n2.y); return {...p, x: p.x - (n1.x + n2.x) * o * d / k, y: p.y - (n1.y + n2.y) * o * d / k}; });
}
/* join edge j of B onto edge i of A, as paper sheets are taped together */
function joinMove(A, i, B, j) {
  const a = A[i], b = A[(i + 1) % A.length], c = B[j], e = B[(j + 1) % B.length], same = ringV(A) === ringV(B) ? 1 : -1, tx = same > 0 ? a.x - b.x : b.x - a.x, ty = same > 0 ? a.y - b.y : b.y - a.y;
  let g = turn(e.x - c.x, e.y - c.y, tx, ty); const q = Math.round(g / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(g - q) < .02) g = q;
  return {g, o: {x: (c.x + e.x) / 2, y: (c.y + e.y) / 2}, to: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}, same};
}
function joinOutlines(A, i, B, j) {
  const m = joinMove(A, i, B, j); let M = spin(B, m.g, m.o, m.to), jj = j; const n = A.length;
  if (m.same < 0) { const k = M.length; M = M.map((_, t) => { const p = M[k - 1 - t], q = M[(2 * k - 2 - t) % k]; return {...p, d: -(q.d || 0), dash: q.dash}; }); jj = (2 * k - 2 - j) % k; }
  const walk = (V, k) => Array.from({length: V.length}, (_, t) => ({...V[(k + 1 + t) % V.length]}));
  const P = walk(A, i), Q = walk(M, jj);           // both start at the end of the joined edge and finish at its start
  const end = P.pop(), qe = Q.pop();
  P[0].x = (P[0].x + qe.x) / 2; P[0].y = (P[0].y + qe.y) / 2; P[0].r = 0; Q[0].x = (Q[0].x + end.x) / 2; Q[0].y = (Q[0].y + end.y) / 2; Q[0].r = 0;
  return tidy([...P, ...Q]);
}
const sameLabel = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[L|]/g, 'I').replace(/O/g, '0');
/* which sheets belong together: dashed straight edges of the same length, with the same mark. pieces: [{V, pages, marks: [{s, x, y}]}] */
function autoJoin(pieces) {
  const L = pieces.map(p => ({...p, pages: [...p.pages], marks: p.marks || [], V: p.V}));
  const edgesOf = p => p.V.map((v, k) => ({k, v, len: edgeLen(p.V, k)})).filter(e => e.v.dash && !e.v.d && e.len > 2).map(e => {
    const a = p.V[e.k], b = p.V[(e.k + 1) % p.V.length], ux = (b.x - a.x) / e.len, uy = (b.y - a.y) / e.len;
    e.m = p.marks.map(m => ({s: m.s, t: (m.x - a.x) * ux + (m.y - a.y) * uy, d: Math.abs((m.x - a.x) * uy - (m.y - a.y) * ux)})).filter(m => m.d < 2.2 && m.t > 0 && m.t < e.len).sort((p, q) => p.d - q.d); return e;
  });
  for (let guard = 0; guard < 300; guard++) {
    let best = null;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const e of edgesOf(L[i])) for (const f of edgesOf(L[j])) {
      if (Math.abs(e.len - f.len) > .12 + e.len * .004) continue;
      const gap = Math.min(...L[i].pages.flatMap(a => L[j].pages.map(b => Math.abs(a - b)))), g = joinMove(L[i].V, e.k, L[j].V, f.k).g;
      let s = Math.max(0, 2 - gap * .6) + (Math.abs(g) < .03 ? 1 : 0) - Math.abs(e.len - f.len);
      if (e.m.length && f.m.length) { const hit = e.m.some(m => f.m.some(q => sameLabel(m.s) && sameLabel(m.s) === sameLabel(q.s) && Math.abs(m.t - (f.len - q.t)) < .6)); const read = e.m.some(m => m.s) && f.m.some(m => m.s), at = e.m.some(m => f.m.some(q => Math.abs(m.t - (f.len - q.t)) < .6)); s += hit ? 6 : !at ? -4 : read ? -3 : 1; } else if (e.m.length || f.m.length) s -= 2;
      if (s > 1.2 && (!best || s > best.s)) best = {s, i, j, a: e.k, b: f.k};
    }
    if (!best) break;
    L[best.i] = mergePieces(L[best.i], best.a, L[best.j], best.b); L.splice(best.j, 1);
  }
  return L;
}
function mergePieces(A, a, B, b) {
  const m = joinMove(A.V, a, B.V, b), mv = L => spin(L, m.g, m.o, m.to);
  return {...A, V: joinOutlines(A.V, a, B.V, b), pages: [...new Set([...A.pages, ...B.pages])].sort((x, y) => x - y), marks: [...A.marks, ...mv(B.marks)], texts: [...(A.texts || []), ...(B.texts || [])], from: [...(A.from || [A]), ...(B.from || [B])]};
}
/* ---------- scanned or drawn picture to outlines ---------- */
function spread(M, W, H, k) {                      // grow the marked area by k pixels, square brush
  const T = new Uint8Array(W * H), O = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { let last = -1e9; const r = y * W; for (let x = 0; x < W; x++) { if (M[r + x]) last = x; if (x - last <= k) T[r + x] = 1; } last = 1e9; for (let x = W - 1; x >= 0; x--) { if (M[r + x]) last = x; if (last - x <= k) T[r + x] = 1; } }
  for (let x = 0; x < W; x++) { let last = -1e9; for (let y = 0; y < H; y++) { if (T[y * W + x]) last = y; if (y - last <= k) O[y * W + x] = 1; } last = 1e9; for (let y = H - 1; y >= 0; y--) { if (T[y * W + x]) last = y; if (last - y <= k) O[y * W + x] = 1; } }
  return O;
}
function fill4(M, W, H, seeds, val, out) { const S = seeds; while (S.length) { const i = S.pop(); if (M[i] !== val || out[i]) continue; out[i] = 1; const x = i % W; if (x) S.push(i - 1); if (x < W - 1) S.push(i + 1); if (i >= W) S.push(i - W); if (i < W * (H - 1)) S.push(i + W); } return out; }
function traceScan(G, W, H, ppc, opt = {}) {       // G: grey values, ppc: pixels per cm. Returns [{pts, lw}] in cm
  const thr = opt.thr || 140;
  for (const gap of opt.gap ? [opt.gap] : [.07, .16]) {
    const ink = new Uint8Array(W * H); for (let i = 0; i < ink.length; i++) ink[i] = G[i] < thr ? 1 : 0;
    const out = scanPass(ink, G, W, H, ppc, Math.max(1, Math.round(gap * ppc)), 0); if (out.length) return out;
  }
  return [];
}
function scanPass(ink, G, W, H, ppc, k, depth) {
  const not = A => A.map(v => v ? 0 : 1), fat = spread(ink, W, H, k), seeds = [];
  for (let x = 0; x < W; x++) seeds.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) seeds.push(y * W, y * W + W - 1);
  let S = not(spread(fill4(fat, W, H, seeds, 0, new Uint8Array(W * H)), W, H, k));
  const t = Math.max(2, Math.round(.05 * ppc)); S = spread(not(spread(not(S), W, H, t)), W, H, t);     // thin things that stick out are not cloth
  const seen = new Uint8Array(W * H), res = [];
  for (let i = 0; i < S.length; i++) {
    if (!S[i] || seen[i]) continue;
    const all = [i]; let dark = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; seen[i] = 1;
    for (let q = 0; q < all.length; q++) { const j = all[q], x = j % W, y = (j / W) | 0; if (G[j] < 190) dark++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const [o, t] of [[x > 0, j - 1], [x < W - 1, j + 1], [y > 0, j - W], [y < H - 1, j + W]]) if (o && S[t] && !seen[t]) { seen[t] = 1; all.push(t); } }
    const n = all.length;
    const w = (x1 - x0) / ppc, h = (y1 - y0) / ppc; if (Math.min(w, h) < 1.5 || n / ppc / ppc < 4 || dark / n > .2) continue;
    const blob = new Uint8Array(W * H); for (const j of all) blob[j] = 1;
    if (!depth && w * ppc > W * .88 && h * ppc > H * .88 && n > W * H * .74) {       // a border round the page: look inside it
      const inner = ink.slice(), wall = spread(not(blob), W, H, Math.max(3, Math.round(.12 * ppc))); for (let j = 0; j < inner.length; j++) if (wall[j]) inner[j] = 0;
      const more = scanPass(inner, G, W, H, ppc, k, 1); if (more.length) { res.push(...more); continue; }
    }
    const C = crack(blob, W, H, i), lw = lineWidth(ink, W, H, C);
    res.push({pts: C.map(p => [p[0] / ppc, p[1] / ppc]), lw: lw / ppc});
  }
  return res;
}
function crack(B, W, H, i) {                       // walk round the blob along pixel sides, clockwise from its first pixel
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && B[y * W + x], D = [[1, 0], [0, 1], [-1, 0], [0, -1]], x0 = i % W, y0 = (i / W) | 0, P = []; let x = x0, y = y0, d = 0;
  const R = (x, y, d) => d === 0 ? on(x, y) : d === 1 ? on(x - 1, y) : d === 2 ? on(x - 1, y - 1) : on(x, y - 1), L = (x, y, d) => R(x, y, (d + 3) % 4);
  do { P.push([x + D[d][0] / 2, y + D[d][1] / 2]); x += D[d][0]; y += D[d][1]; if (L(x, y, d)) d = (d + 3) % 4; else if (!R(x, y, d)) d = (d + 1) % 4; } while ((x !== x0 || y !== y0 || d !== 0) && P.length < 4e5);
  return P;
}
function lineWidth(ink, W, H, C) {                 // in pixels, measured inwards from the outside
  const L = [], n = C.length, s = Math.max(1, Math.floor(n / 300)); let sg = 0;
  for (let i = 0; i < n; i += s) { const a = C[(i + n - 6) % n], b = C[(i + 6) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; let on = 0, first = -1; for (let t = -2; t < 14; t += .5) { const x = Math.floor(C[i][0] + nx * t), y = Math.floor(C[i][1] + ny * t), v = x >= 0 && y >= 0 && x < W && y < H && ink[y * W + x]; if (v) { on = t; if (first < 0) first = t; } else if (first > -3 && on && t > on + 1) break; } L.push(on); }
  L.sort((a, b) => a - b); return Math.min(12, Math.max(1, L[L.length >> 1] + .5));
}
/* is this edge drawn as dashes? looks along it for regular gaps */
function dashed(G, W, H, ppc, a, b, thr = 140) {
  const L = Math.hypot(b.x - a.x, b.y - a.y) * ppc, ux = (b.x - a.x) * ppc / L, uy = (b.y - a.y) * ppc / L; let gaps = 0, off = 0, n = 0, was = true, hole = 0, big = 0;
  for (let t = L * .04 + 2; t < L * .96 - 2; t += .5) { let v = 255; for (let s = -3; s <= 3; s++) { const x = Math.floor(a.x * ppc + ux * t - uy * s), y = Math.floor(a.y * ppc + uy * t + ux * s); if (x >= 0 && y >= 0 && x < W && y < H) v = Math.min(v, G[y * W + x]); } const on = v < thr; n++; if (!on) { off++; hole++; big = Math.max(big, hole); } else hole = 0; if (!on && was) gaps++; was = on; }
  return gaps > 4 && gaps / (L / ppc) > .6 && off / n > .03 && off / n < .7 && big < ppc * 2;
}
/* boxes round letters: small separate marks. Returns [{x, y, w, h}] in pixels */
function letters(G, W, H, ppc, thr = 140) {
  const ink = new Uint8Array(W * H), seen = new Uint8Array(W * H), out = []; for (let i = 0; i < ink.length; i++) ink[i] = G[i] < thr ? 1 : 0;
  for (let i = 0; i < ink.length; i++) if (ink[i] && !seen[i]) {
    const S = [i]; seen[i] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0, n = 0;
    while (S.length) { const j = S.pop(), x = j % W, y = (j / W) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, q = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && ink[q] && !seen[q]) { seen[q] = 1; S.push(q); } } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (Math.max(w, h) > .12 * ppc && Math.max(w, h) < 1.1 * ppc && n > 6) out.push({x: x0, y: y0, w, h});
  }
  return out;
}
function clump(B, gap) {                           // letters that stand close together
  const g = B.map((_, i) => i), root = i => g[i] === i ? i : g[i] = root(g[i]);
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (Math.max(a.x - b.x - b.w, b.x - a.x - a.w) < gap && Math.max(a.y - b.y - b.h, b.y - a.y - a.h) < gap) g[root(i)] = root(j); }
  const M = new Map(); B.forEach((b, i) => { const r = root(i); if (!M.has(r)) M.set(r, []); M.get(r).push(b); });
  return [...M.values()].map(L => { const x = Math.min(...L.map(b => b.x)), y = Math.min(...L.map(b => b.y)); return {n: L.length, x, y, w: Math.max(...L.map(b => b.x + b.w)) - x, h: Math.max(...L.map(b => b.y + b.h)) - y}; });
}
/* ---------- drawn lines to outlines ---------- */
function clipLine(seg, B) {                        // keep what lies inside box B {x, y, w, h}
  const out = []; let cur = null;
  for (let i = 1; i < seg.pts.length; i++) {
    const a = seg.pts[i - 1], b = seg.pts[i]; let lo = 0, hi = 1, ok = true;
    for (const [p, d, m, q] of [[a[0], b[0] - a[0], B.x, B.x + B.w], [a[1], b[1] - a[1], B.y, B.y + B.h]]) { if (Math.abs(d) < 1e-12) { if (p < m - 1e-6 || p > q + 1e-6) ok = false; continue; } const t = [(m - p) / d, (q - p) / d].sort((u, v) => u - v); lo = Math.max(lo, t[0]); hi = Math.min(hi, t[1]); }
    if (!ok || lo >= hi) { cur = null; continue; }
    const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (!cur || lo > 0) out.push(cur = [at(lo)]); cur.push(at(hi)); if (hi < 1) cur = null;
  }
  return out.map(pts => ({...seg, pts}));
}
const closedSeg = s => s.pts.length > 3 && dist(s.pts[0], s.pts.at(-1)) < .03;
function chain(segs, tol = .06) {                  // join loose lines end to end; returns closed loops
  const loops = [], open = [];
  for (const s of segs) { let L = 0; for (let i = 1; i < s.pts.length; i++) L += dist(s.pts[i - 1], s.pts[i]); if (L < .02) continue; if (closedSeg(s)) loops.push(s); else open.push({...s, L}); }
  const grid = new Map(), key = (x, y) => Math.round(x / .2) + ',' + Math.round(y / .2), used = new Set();
  open.forEach((s, i) => [0, 1].forEach(e => { const p = e ? s.pts.at(-1) : s.pts[0], k = key(...p); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([i, e, p]); }));
  const near = p => { const X = Math.round(p[0] / .2), Y = Math.round(p[1] / .2), r = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of grid.get((X + a) + ',' + (Y + b)) || []) if (!used.has(q[0]) && dist(q[2], p) < tol) r.push(q); return r; };
  const order = open.map((_, i) => i).sort((a, b) => open[b].L - open[a].L);
  for (const i of order) {
    if (used.has(i)) continue; const s = open[i], mark = p => p.map(q => [q[0], q[1], s.dash]); used.add(i);
    let pts = mark(s.pts); const mine = [i]; let ok = false;
    for (let g = 0; g < 5000; g++) {
      const e = pts.at(-1); if (pts.length > 3 && dist(e, pts[0]) < tol) { ok = true; break; }
      let bk = pts.length - 2; while (bk > 0 && dist(pts[bk], e) < .1) bk--; const dx = e[0] - pts[bk][0], dy = e[1] - pts[bk][1];
      const c = near(e).map(([j, end]) => { const q = open[j], P = end ? [...q.pts].reverse() : q.pts; let m = 1; while (m < P.length - 1 && dist(P[m], P[0]) < .1) m++; return {j, P, cost: (q.style === s.style ? 0 : 2) + Math.abs(turn(dx, dy, P[m][0] - P[0][0], P[m][1] - P[0][1])) / 3}; }).sort((a, b) => a.cost - b.cost)[0];
      if (!c) break; used.add(c.j); mine.push(c.j); pts.push(...c.P.map(q => [q[0], q[1], open[c.j].dash]));
    }
    if (ok) loops.push({...s, pts}); else mine.slice(1).forEach(j => used.delete(j));
  }
  return loops.map(l => ({...l, pts: l.pts.map(p => [p[0], p[1], p[2] ?? l.dash])}));
}
/* outlines of one sheet: throws out small marks and doubles, and finds out what lies inside what */
function sheetLoops(loops, W, H) {
  let L = loops.map(l => { const b = bbox(l.pts); return {...l, b, a: Math.abs(area(l.pts))}; }).filter(l => Math.min(l.b.w, l.b.h) > 1 && l.a > 4).sort((a, b) => b.a - a.a);
  L = L.filter((l, i) => !L.slice(0, i).some(m => Math.abs(m.a - l.a) < .004 * m.a + .05 && Math.hypot(m.b.x - l.b.x, m.b.y - l.b.y) < .1 && Math.abs(m.b.w - l.b.w) < .1)).slice(0, 400);
  const within = (i, o) => { const s = Math.max(1, Math.floor(i.pts.length / 40)); let n = 0, k = 0; for (let j = 0; j < i.pts.length; j += s) { n++; const p = i.pts[j]; if (inside(o.pts, p[0], p[1]) || o.pts.some((q, t) => { const r = o.pts[(t + 1) % o.pts.length]; return Math.min(q[0], r[0]) - .1 < p[0] && Math.max(q[0], r[0]) + .1 > p[0] && Math.min(q[1], r[1]) - .1 < p[1] && Math.max(q[1], r[1]) + .1 > p[1] && offLine(p, q, r) < .1; })) k++; } return k / n > .9; };
  const four = l => Math.abs(l.a - l.b.w * l.b.h) < .02 * l.a, kids = l => L.filter(m => m !== l && m.a < l.a && within(m, l));
  for (let g = 0; g < 3; g++) { const f = L.findIndex(l => four(l) && l.b.w > W * .85 && l.b.h > H * .85 && kids(l).length); if (f < 0) break; L.splice(f, 1); }
  for (let g = 0; g < 3; g++) { const f = L.findIndex(l => { if (!four(l)) return false; const k = kids(l); return k.some(a => a.a > 15 && k.some(b => b.a > 15 && b !== a && (b.b.x > a.b.x + a.b.w || a.b.x > b.b.x + b.b.w || b.b.y > a.b.y + a.b.h || a.b.y > b.b.y + b.b.h) && a.a + b.a > l.a * .3)); }); if (f < 0) break; L.splice(f, 1); }
  const groups = [];
  for (const l of L) { const g = groups.find(g => within(l, g[0])); if (!g) groups.push([l]); else if (l.a > g[0].a * .3) g.push(l); }
  return groups.map(g => {                          // the inner line at one steady distance is the sewing line
    const evenly = (o, i) => { const P = i.pts.filter((_, k) => k % Math.max(1, Math.floor(i.pts.length / 60)) === 0), D = P.map(p => Math.min(...o.pts.map((q, k) => { const r = o.pts[(k + 1) % o.pts.length], L2 = (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2, t = L2 ? Math.max(0, Math.min(1, ((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1])) / L2)) : 0; return Math.hypot(p[0] - q[0] - t * (r[0] - q[0]), p[1] - q[1] - t * (r[1] - q[1])); }))).sort((a, b) => a - b), m = D[D.length >> 1]; return m > .35 && m < 2.6 && D[Math.floor(D.length * .1)] > m * .85 && D[Math.floor(D.length * .9)] < m * 1.15 ? m : 0; };
    const sa = g.length === 2 ? evenly(g[0], g[1]) : 0;
    return sa ? {sizes: [g[0]], sa: r2(sa)} : {sizes: g, sa: 0};
  });
}
/* Do the pages form one big sheet? pages: [{w, h, segs}]. Returns {from, n, cols, down, box} or null */
function findTiles(pages) {
  const N = pages.length; if (N < 2) return null;
  const frames = pages.map(p => p.segs.filter(closedSeg).map(s => bbox(s.pts)).filter(b => b.w > p.w * .6 && b.h > p.h * .6 && b.w <= p.w + .1));
  let box = null, most = 1; for (const b of frames.flat()) { const c = frames.filter(F => F.some(q => Math.abs(q.x - b.x) + Math.abs(q.y - b.y) + Math.abs(q.w - b.w) + Math.abs(q.h - b.h) < .2)).length; if (c > most) { most = c; box = b; } }
  const framed = !!box;
  const cut = pages.map(p => p.segs.flatMap(s => clipLine(s, {x: 0, y: 0, w: p.w, h: p.h})));
  if (!box) { const A = cut.flatMap(c => c.flatMap(s => s.pts)); if (!A.length) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of A) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } box = {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; }
  const isFrame = s => { const b = bbox(s.pts); return Math.abs(b.w - box.w) + Math.abs(b.h - box.h) < .3; };
  const hits = pages.map(p => { const S = {l: [], r: [], t: [], b: []}; for (const s of p.segs) { if (framed && isFrame(s)) continue; for (const c of clipLine(s, box)) { if (closedSeg(c)) continue; for (const q of [c.pts[0], c.pts.at(-1)]) { if (Math.abs(q[0] - box.x) < .05) S.l.push(q[1]); else if (Math.abs(q[0] - box.x - box.w) < .05) S.r.push(q[1]); else if (Math.abs(q[1] - box.y) < .05) S.t.push(q[0]); else if (Math.abs(q[1] - box.y - box.h) < .05) S.b.push(q[0]); } } } return S; });
  const fit = (a, b) => { let m = 0; const B = [...b]; for (const x of a) { const k = B.findIndex(y => Math.abs(x - y) < .12); if (k >= 0) { m++; B.splice(k, 1); } } return m - (a.length - m) * .6 - B.length * .6; };
  const X = hits.map(a => hits.map(b => fit(a.r, b.l))), Y = hits.map(a => hits.map(b => fit(a.b, b.t))); let best = {s: 1.5};
  for (let from = 0; from < N - 1; from++) for (let n = N - from; n > 1; n--) for (let cols = 1; cols <= n; cols++) for (const down of cols > 1 && cols < n ? [false, true] : [false]) {
    const rows = Math.ceil(n / cols), id = (c, r) => down ? c * rows + r : r * cols + c, ok = (c, r) => id(c, r) < n; if (down && Math.ceil(n / rows) !== cols) continue; let s = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (!ok(c, r)) continue; const i = from + id(c, r); if (c + 1 < cols && ok(c + 1, r)) s += X[i][from + id(c + 1, r)]; else s -= hits[i].r.length * .6; if (r + 1 < rows && ok(c, r + 1)) s += Y[i][from + id(c, r + 1)]; else s -= hits[i].b.length * .6; if (!c) s -= hits[i].l.length * .6; if (!r) s -= hits[i].t.length * .6; }
    if (s > best.s + 1e-6) best = {s, from, n, cols, down};
  }
  return best.n ? {from: best.from, n: best.n, cols: best.cols, down: best.down, box, framed} : null;
}
const tileAt = (T, i) => { const rows = Math.ceil(T.n / T.cols), c = T.down ? Math.floor(i / rows) : i % T.cols, r = T.down ? i % rows : Math.floor(i / T.cols); return {x: c * T.box.w, y: r * T.box.h}; };
/* ---------- words ---------- */
const UNIT = {cm: 1, mm: .1, in: 2.54, inch: 2.54, inches: 2.54, '"': 2.54, '”': 2.54, '″': 2.54, "''": 2.54};
const FRAC = {'½': .5, '¼': .25, '¾': .75, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875, '⅓': 1 / 3, '⅔': 2 / 3};
const number = s => { const m = String(s).trim().match(/^(\d+(?:[.,]\d+)?)?(?:\s*[- ]?\s*(\d+)\/(\d+))?\s*([½¼¾⅛⅜⅝⅞⅓⅔])?$/); return m ? (m[1] ? +m[1].replace(',', '.') : 0) + (m[2] ? m[2] / m[3] : 0) + (m[4] ? FRAC[m[4]] : 0) : NaN; };
const NUM = String.raw`(\d+\s*[½¼¾⅛⅜⅝⅞⅓⅔]|[½¼¾⅛⅜⅝⅞⅓⅔]|\d+[- ]\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)`, UN = String.raw`(cm|mm|inches|inch|in\b|"|”|″|'')`;
function sizesIn(s) {                              // "30 x 40 cm" -> [{w, h}] in cm
  const R = [...s.matchAll(new RegExp(`${NUM}\\s*${UN}?\\s*(?:[wWbB]\\b\\s*)?(?:x|×|X|by|bij|op)\\s*${NUM}\\s*${UN}`, 'gi'))].map(m => { const k = UNIT[m[4].toLowerCase()], j = m[2] ? UNIT[m[2].toLowerCase()] : k; return {w: r2(number(m[1]) * j), h: r2(number(m[3]) * k), at: m.index, metric: k <= 1, raw: m[0]}; }).filter(q => q.w > 0 && q.h > 0 && q.w <= 300 && q.h <= 300);
  const cm = R.filter(q => q.metric); return cm.length && cm.length < R.length ? cm : R;
}
const LINE = /lining|voering|futter|doublure/i, SKIP = /interfacing|fusible|vlieseline|vliesline|plakvlies|batting|wadding|tussenvulling|foam/i;
const OUTER = /exterior|outer|main|buiten|hoofdstof|self|shell|fabric|stof/i;
const fixOne = s => s.replace(/\b[Il|]\s?([x×])(?![a-z])/g, '1$1');
function countIn(line) { const m = fixOne(line).match(/(?:cut|knip|schneide|zuschneiden|couper)\D{0,14}?(\d{1,2})(?![\d.,]*\s*(?:cm|mm|in\b|"))|(?:^|[^\d.,\/])(\d{1,2})\s*[x×](?!\s*\d)|(?:^|\s)[x×]\s?(\d{1,2})(?![\d.,])|(\d{1,2})\s*(?:times|keer|pieces|stuks|stuk)\b/i); return m ? +(m[1] || m[2] || m[3] || m[4]) : 0; }
/* what the words on a piece say: name, how many, which fabric, on the fold */
function readWords(lines) {
  const o = {name: '', main: 0, lining: 0, pair: false, fold: false}; let big = 0;
  for (const l of lines) {
    const s = fixOne(l.s.trim()); if (!s) continue;
    if (/\bfold\b|stofvouw|aan de vouw|aan vouw|stoffbruch|pliure/i.test(s)) o.fold = true;
    if (/mirror|gespiegeld|\bpairs?\b|\bpaar\b|links en rechts|left and right/i.test(s)) o.pair = true;
    const n = countIn(s), skip = SKIP.test(s);
    if (n && !skip && !o.name) { const t = s.replace(/\b(cut|knip|knippen|schneide)\b|\b\d{1,2}\s*[x×]?(?=\s|$)|[x×]\s*\d+|\b(on|the|fold|aan|de|stofvouw|from|of|uit|van|in|pairs?|mirrored|gespiegeld|main|outer|exterior|lining|voering|fabric|stof|pieces?|stuks?|times|keer)\b|[^\p{L}\d\s-]/giu, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, ''); if (/\p{L}{3}/u.test(t) && t.length < 40) o.name = t; }
    if (n && n <= 40 && !skip) { if (LINE.test(s) && !/exterior|outer|main|buiten/i.test(s)) o.lining += n; else if (LINE.test(s)) { o.main += n; o.lining += n; } else o.main += n; }
    const title = s.replace(/\(?\b\d+\s*(?:\/|of|van)\s*\d+\)?/gi, '').replace(/^[\s\-–—•*.:,_]+|[\s\-–—•*:,_]+$/g, '').replace(/\s*[-–—]\s*/g, ' – ').trim();
    if (!n && !skip && !/grain|draadrichting|fadenlauf|\bfold\b|vouw|www\.|https?:|©|copyright|seam allowance|naadtoeslag|^size|^maat|free pattern|not for sale/i.test(s) && /[a-z]/i.test(title) && title.length < 60 && (title.length > 2 || (l.h || 0) > .4) && !sizesIn(s).length && (l.h || .1) > big * 1.15) { big = l.h || .1; o.name = title; }
  }
  return o;
}
function seamWords(text) {                         // {sa, included} or null
  const t = text.replace(/\s+/g, ' '), m = t.match(/seam allowances?|naadtoeslag|naden|nahtzugabe/i); if (!m) return null;
  const near = t.slice(Math.max(0, m.index - 90), m.index + 150), hit = [...near.matchAll(new RegExp(`${NUM}\\s*${UN}`, 'gi'))].map(q => ({v: number(q[1]) * UNIT[q[2].toLowerCase()], m: UNIT[q[2].toLowerCase()] <= 1})).filter(q => q.v >= .3 && q.v <= 3), v = hit.find(q => q.m) || hit[0];
  const not = /(?:not|n['’]t) (?:been )?(?:included?|added)|without|add (?:a |your |an? )?\S* ?\S* ?seam allowance|zonder|niet inbegrepen|exclusief|excl\b|exclud|ohne/i.test(near), yes = /includ|inbegrepen|inclusief|incl\b|enthalten|met naadtoeslag/i.test(near);
  return {sa: v ? r1(v.v) : null, included: not ? false : yes ? true : null};
}
/* sizes that are only written down: "Cut 2 rectangles 30 x 40 cm from lining" */
function cutList(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const s = fixOne(lines[i].s), S = sizesIn(s); if (!S.length || /finished|afgewerkt|eindmaat|fat quarter|\bA[345]\b|test|control|scale|yard|meter|print|hoop/i.test(s)) continue;
    for (const q of S) {
      const rest = s.replace(q.raw, ' '), n = countIn(rest) || +(rest.match(/(?:^|[\s(])(\d{1,2})(?=\s+[a-z])/i)?.[1] || 0), sure = !!n || /cut|knip/i.test(s);
      const name = rest.replace(new RegExp(`\\(?${NUM}\\s*${UN}?\\s*(?:x|×|by|bij)\\s*${NUM}\\s*${UN}\\)?`, 'gi'), ' ').replace(/\b(cut|knip|pieces?|stuks?|rectangles?|rechthoek(en)?|squares?|of|from|uit|van|the|de|het|x|measuring|fabric|stof|each|lining|voering|exterior|outer|main)\b|\d+\s*[x×]?|[^\p{L}\s-]/giu, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '').trim();
      if (SKIP.test(s)) continue;
      out.push({name: (name ? name[0].toUpperCase() + name.slice(1) : 'Rectangle').slice(0, 33) + (LINE.test(s) ? ' lining' : ''), w: q.w, h: q.h, n: n || 1, lining: LINE.test(s), sure});
    }
  }
  return out.filter((a, i) => !out.slice(0, i).some(b => b.w === a.w && b.h === a.h && b.name === a.name && b.lining === a.lining)).slice(0, 60);
}
/* a pattern often calls every piece "A - Beach Bag", "B - Beach Bag": keep only what differs */
function shortNames(names) {
  const W = names.map(n => (n || '').split(/[\s–]+/).filter(Boolean)), real = W.filter(w => w.length); if (real.length < 3) return names;
  let tail = 0; for (let k = 1; k < 6; k++) { const count = {}; real.forEach(w => { if (w.length > k) { const t = w.slice(-k).join(' ').toLowerCase(); count[t] = (count[t] || 0) + 1; } }); const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= real.length * .6) tail = top[0]; else break; }
  if (!tail) return names; const k = tail.split(' ').length;
  return W.map((w, i) => { if (w.length <= k || w.slice(-k).join(' ').toLowerCase() !== tail) return names[i]; const q = w.slice(0, -k).join(' ').replace(/^[|l1]$/, 'I'); return q.length < 3 ? 'Piece ' + q : q; });
}
/* ---------- to the app's own pieces ---------- */
function outlineShape(pc, keep) {                  // pc: {V, circle, fold, k: scale}
  const k = pc.k || 1;
  if (pc.circle) { const R = pc.circle * k, s = fromPoints([{x: R, y: R, r: R}], 'xy', {}, 1, keep), w = s.pts[0].x; s.o = -1; delete s.par[s.pts[0].y]; s.pts[0].y = w; s.par[w].name = 'Diameter'; Object.assign(s.par[s.pts[0].r], {v: 100, name: 'Rounding'}); return s; }
  let V = pc.V.map(p => ({...p, x: p.x * k, y: p.y * k, d: (p.d || 0) * k, r: (p.r || 0) * k})); const o = ringV(V), n = V.length;
  if (pc.fold === undefined || pc.fold === null) { const c = {}; V.forEach((p, i) => { if (Math.abs(p.d) > .02) c[i === n - 1 ? 'b' : i] = p.d * o; }); return fromPoints(V, '', c, o, keep); }
  const e = pc.fold, a = V[e], b = V[(e + 1) % n]; V = spin(V, turn(b.x - a.x, b.y - a.y, 0, -o), a, {x: 0, y: 0});      // fold upright, cloth on the right
  const P = Array.from({length: n}, (_, t) => V[(e + 1 + t) % n]), c = {}; P.forEach((p, i) => { if (i < n - 1 && Math.abs(p.d) > .02) c[i] = p.d * o; });
  P[0].x = P[n - 1].x = 0; P[0].r = P[n - 1].r = 0; return fromPoints(P.map(p => ({...p, x: Math.max(0, p.x)})), 'x', c, o, keep);
}
