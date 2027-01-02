/* Projector maths. The table is flat with sizes in cm: x to the right and y towards you, from corner A.
   H is a 3 x 3 matrix (9 numbers, row by row) from a place on the table to a pixel of the projector. */
function solveH(from, to) {                       // four places and the four pixels they land on
  const M = [];
  from.forEach(([x, y], i) => { const [u, v] = to[i]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const k = M[r][c] / M[c][c]; if (k) for (let j = c; j < 9; j++) M[r][j] -= k * M[c][j]; }
  }
  return [...M.map((r, i) => r[8] / r[i]), 1];    // the last number is 1, so the part in front of the lens has a positive third value near A
}
const mulH = (A, B) => Array.from({length: 9}, (_, i) => { const r = i / 3 | 0, c = i % 3; return A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]; });
const invH = ([a, b, c, d, e, f, g, h, i]) => { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(x => x / D); };
const deepH = (H, [x, y]) => H[6] * x + H[7] * y + H[8];
const atH = (H, p) => { const w = deepH(H, p); return [(H[0] * p[0] + H[1] * p[1] + H[2]) / w, (H[3] * p[0] + H[4] * p[1] + H[5]) / w]; };
/* Fabric that lies h cm above the table catches the light earlier. To hit place p on top of the fabric, the light has to aim at the
   place on the table that lies behind p as seen from the lens. lens = {x, y, z}: the spot straight below it, and its height. */
const aimAt = (p, lens, h) => { const k = lens.z / (lens.z - h); return [lens.x + (p[0] - lens.x) * k, lens.y + (p[1] - lens.y) * k]; };
const raiseH = (H, lens, h) => { const k = lens.z / (lens.z - h); return mulH(H, [k, 0, lens.x * (1 - k), 0, k, lens.y * (1 - k), 0, 0, 1]); };
/* corners in order A B C D: 'ok', 'flip' when they run the other way round, 'bad' when they cross or lie on one line */
function quadState(Q) {
  const c = Q.map((a, i) => { const b = Q[(i + 1) % 4], d = Q[(i + 2) % 4]; return ((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - b[0], d[1] - b[1]) || 1); });
  return c.every(x => x > .03) ? 'ok' : c.every(x => x < -.03) ? 'flip' : 'bad';
}
/* an outline on the table as pixels; what lies at or beyond the horizon of a very slanted projection is cut off */
function projectPoly(H, P, closed = true) {
  const e = .02, out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i], da = deepH(H, a) - e; if (da > 0) out.push(atH(H, a));
    if (!closed && i === n - 1) break;
    const b = P[(i + 1) % n], db = deepH(H, b) - e;
    if (da > 0 !== db > 0) { const t = da / (da - db); out.push(atH(H, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }
  }
  return out;
}
/* where a piece lies: x, y = its middle, a = turned clockwise in degrees, m = turned over */
const placeOf = (q, s) => { const g = s.a * Math.PI / 180, c = Math.cos(g), n = Math.sin(g); return ([x, y]) => { const u = (x - q.w / 2) * (s.m ? -1 : 1), v = y - q.h / 2; return [s.x + u * c - v * n, s.y + u * n + v * c]; }; };
/* every piece to cut from one fabric, placed as in the fabric layout. Keys stay the same when other pieces change. */
function projectItems(P, fab, width) {
  const Q = P.filter(q => q.fab === fab), L = layout(Q, width), seen = {}, out = [], base = Q.map(q => { const b = seen[q.name] || 0; seen[q.name] = b + q.qty; return b; });
  let y = L.len ? L.len + 1 : 0; const n = Q.map(() => 0);
  for (const it of L.items) { const k = n[it.pi]++; out.push({key: `${it.q.name}|${base[it.pi] + k}`, q: it.q, n: k + 1, pi: it.pi, at: {x: it.x + it.w / 2, y: it.y + it.h / 2, a: it.rot ? 90 : 0, m: it.flip}}); }
  Q.forEach((q, pi) => { while (n[pi] < q.qty) { const k = n[pi]++; out.push({key: `${q.name}|${base[pi] + k}`, q, n: k + 1, pi, at: {x: q.w / 2, y: y + q.h / 2, a: 0, m: !!q.pair && k % 2 === 1}}); y += q.h + 1; } });
  return out.sort((a, b) => a.pi - b.pi || a.n - b.n);
}
