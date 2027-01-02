// node test.mjs : checks the design maths, the search and the links between starter pages
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const c = vm.createContext({assert, console, Math});
for (const f of ['stitches', 'fuzzy', 'pages', 'shapes', 'model', 'fit', 'edges', 'auto', 'pdf', 'project']) vm.runInContext(fs.readFileSync(new URL(`./src/${f}.js`, import.meta.url), 'utf8'), c);
vm.runInContext(`
const D = {type: 'tote', p: {}, main: {cloth: 'canvas'}, lining: {cloth: 'cotton'}, extra: []};
const bag = build(D).P[0];
assert.equal(bag.w, 34 + 10 + 2); assert.equal(bag.h, 38 + 5 + 1 + 1); assert.equal(bag.c, 5);
const R = (a, b) => a + Math.random() * (b - a);
for (let k = 0; k < 2000; k++) {
  const W = R(60, 150), L = layout(build({...D, type: k % 2 ? 'tote' : 'pouch', p: {w: R(12, 70), h: R(12, 70), d: R(0, 30), hl: R(20, 130), hw: R(1.5, 6), lined: k % 3 > 0}}).P, W);
  for (const a of L.items) { assert.ok(a.x + a.w <= W + .01 && a.y + a.h <= L.len + .01); for (const b of L.items) assert.ok(a === b || a.x >= b.x + b.w - .001 || b.x >= a.x + a.w - .001 || a.y >= b.y + b.h - .001 || b.y >= a.y + a.h - .001); }
}
const find = q => fuzzy(q, SEED, s => [s[1], ...s[3]])[0]?.it[1];
assert.equal(find('tenson'), 'Thread tension'); assert.equal(find('threding'), 'Threading the machine'); assert.equal(find('knoopsgat'), 'Buttonholes'); assert.equal(find('xyzzy'), undefined);
const known = new Set(SEED.flatMap(s => [s[1], ...s[3]].map(norm)));
const check = t => { for (const m of t.replace(/\`[^\`]*\`/g, '').matchAll(/\\[\\[([^\\]|]+)/g)) assert.ok(known.has(norm(m[1])), 'broken link ' + m[1]); };
SEED.forEach(s => check(s[4]));
for (const type of ['tote', 'pouch']) for (const m of CLOTH) for (const l of CLOTH) for (const lined of [true, false]) for (const pocket of [true, false]) steps({...D, type, main: {cloth: m.id}, lining: {cloth: l.id}, p: {lined, pocket}}).forEach(s => check(s.x));
assert.equal(ALLST.length, 34); assert.equal(ALLST.filter(s => !s.same).length, 32);

/* drawn shapes */
const near = (a, b, e = .02, m = '') => assert.ok(Math.abs(a - b) <= e, m + ' ' + a + ' is not ' + b), A = s => Math.abs(area(flatten(s).poly)), ext = s => bbox(flatten(s).poly);
const draw = (mirror, ...p) => finishDrawing({mirror, pts: p.map(([x, y, d]) => ({x, y, d}))}, {id: 's', name: 'S'});
const trap = draw('', [5, 0], [25, 0], [30, 20], [0, 20]);
near(A(trap), 500); assert.equal(Object.values(trap.par).filter(q => q.k === 'x').length, 3);
const half = draw('x', [10, 0], [15, 20]); near(A(half), 500); assert.deepEqual(Object.values(half.par).map(q => q.v).sort((a, b) => a - b), [20, 20, 30]);
near(A(draw('xy', [10, 5])), 200); near(A(draw('y', [0, 5], [20, 5])), 200);
near(A(draw('xy', [0, 10], [10, 10], [10, 0])), 400); near(A(draw('xy', [10, 0], [10, 10], [0, 10])), 400);
for (const s of [half, trap]) for (const m of ['', 'x', 'y', 'x', 'xy', '', 'xy']) { const t = setMirror(s, m); if (m === '' || m === 'x') { near(A(t), 500, .3, 'mirror ' + m); near(ext(t).w, 30); } assert.ok(!shapeGeom(t).bad); }
const arch = draw('', [0, 10], [0, 0], [20, 0, 5], [20, 10]); near(ext(arch).h, 15, .1); near(A(arch), 200 + 20 * 5 * 2 / 3, .6);
const arch2 = draw('', [20, 10], [20, 0], [0, 0, -5], [0, 10]); near(A(arch2), A(arch));
for (const s of [arch, arch2]) for (const m of ['x', 'y', 'xy']) if (m === 'x') near(A(setMirror(s, m)), A(s), .3, 'arch');
near(A(setMirror(draw('', [0, 0], [30, 0], [30, 20], [0, 20]), 'xy')), 600);
const el = setMirror(arch, 'x'); near(A(setMirror(el, '')), A(el), .1);
for (const o of [1, -1]) { const c = fromPoints(o > 0 ? [{x: 0, y: 5, r: 0}, {x: 5, y: 5, r: 5}, {x: 5, y: 0, r: 0}] : [{x: 5, y: 0, r: 0}, {x: 5, y: 5, r: 5}, {x: 0, y: 5, r: 0}], 'xy', {}, 1); near(A(c), Math.PI * 25, .4, 'circle'); near(bbox(shapeGeom(c).cut).w, 12, .06); }
const fl = flipShape(trap, 'x'); near(A(fl), 500); near(A(flipShape(arch, 'x')), A(arch)); near(A(flipShape(arch, 'y')), A(arch));
near(Math.abs(area(offset(flatten(draw('', [0, 0], [10, 0], [10, 10], [0, 10])).poly, 1))), 144); near(Math.abs(area(offset([[0, 0], [10, 0], [10, 10], [5, 10], [5, 5], [0, 5]], 1))), 75 + 40 + 4, 1.1);
/* freehand: a wobbly circle and a wobbly rectangle */
const wob = () => (Math.random() - .5) * .3, circ = Array.from({length: 120}, (_, i) => ({x: 20 + 10 * Math.cos(i / 119 * 6.283) + wob(), y: 20 + 10 * Math.sin(i / 119 * 6.283) + wob()}));
const fit = R => [{...R[0]}, ...fitStroke(R, .7)], cp = fit(circ); assert.ok(cp.length < 12, 'points ' + cp.length); near(Math.abs(area(strokePath(cp))), 314, 16);
const rc = []; for (const [a, b] of [[[0, 0], [30, 0]], [[30, 0], [30, 20]], [[30, 20], [0, 20]], [[0, 20], [0, 0]]]) for (let i = 0; i < 40; i++) rc.push({x: a[0] + (b[0] - a[0]) * i / 40 + wob(), y: a[1] + (b[1] - a[1]) * i / 40 + wob()});
const rp = fit(rc); assert.ok(rp.length <= 6, 'corners ' + rp.length); near(Math.abs(area(strokePath(rp))), 600, 25);
/* links */
const LD = {...D, p: {...TYPES.tote.def}, shapes: [trap], links: []}, w = Object.entries(trap.par).find(([, q]) => q.name === 'Width')[0], h = Object.entries(trap.par).find(([, q]) => q.name === 'Height')[0], W = 'q:s.' + w, H = 'q:s.' + h;
setLink(LD, ['p:w', W], 'ratio', 'p:w'); setParam(LD, 'p:w', 17); near(getParam(LD, W), 15); setParam(LD, W, 30); near(getParam(LD, 'p:w'), 34);
setParam(LD, W, 299); near(getParam(LD, 'p:w'), 70); near(getParam(LD, W), 61.76);
setLink(LD, [W, H], 'diff', W); assert.equal(LD.links.length, 1); const gap = getParam(LD, W) - getParam(LD, H); setParam(LD, H, 40); near(getParam(LD, W), 40 + gap); setLink(LD, [W, H], 'same', W); near(getParam(LD, H), getParam(LD, W));
// a deep narrow notch keeps a clean cutting line, both ways round
{ const N = [[0, 0], [80, 0], [80, 20], [0, 20], [40, 10]]; for (const P of [N, [...N].reverse()]) if (crosses(offset(P, 1))) throw Error('notch'); }

/* test fit */
const TD = {main: {cloth: 'cotton'}, lining: {cloth: 'cotton'}, shapes: [], links: [], seams: []};
const close = (d, set) => { const M = fitModel(d, set), G = fitMesh(M), X = fitPlace(G), s = clothSim(G, X, f => CLOTHFEEL[d[f].cloth]); assert.ok(G.ok, 'mesh'); while (!s.done) s.step(); const r = fitResult(G, s.x); assert.ok([...s.x].every(Number.isFinite)); near(r.gap, 0, .1, 'seams closed'); return r; };
const badOf = (d, set = 'own') => fitChecks(fitModel(d, set)).filter(k => k.level === 'bad').map(k => k.text);
for (const type of ['pouch', 'tote']) for (const p of [{}, {d: 0}, {w: 50, h: 12, d: 24}, {lined: false}]) { const d = {...TD, type, p: {...TYPES[type].def, ...p}}; for (const [set] of SETS(d)) assert.deepEqual(badOf(d, set), [], type); }
{ const r = close({...TD, type: 'pouch', p: {...TYPES.pouch.def}}, 'main'); near(r.parts[0].h, 15, 1.5, 'pouch height'); near(r.parts[0].w, 27, 2, 'pouch width'); assert.ok(!r.tight.length && !r.loose.length); }
{ const r = close({...TD, type: 'tote', main: {cloth: 'canvas'}, p: {...TYPES.tote.def}}, 'main'); assert.ok(!r.tight.length && !r.loose.length, 'stiff cloth, good fit'); }
const box = (id, w, h, qty = 1, x = {}) => ({...fromPoints([{x: 0, y: 0}, {x: w, y: 0}, {x: w, y: h}, {x: 0, y: h}], '', {}, 1, {id, name: id, qty}), ...x}), disc = (id, D) => { const s = fromPoints([{x: D / 2, y: D / 2, r: 150}], 'xy', {}, 1, {id, name: id}); s.o = -1; return s; };
/* seams as a person taps them: 'piece/copy/A-B', or 'piece/copy/*' for the whole outline */
const sewn = (shapes, list) => { const d = {...TD, type: 'free', p: {sa: 1}, shapes, seams: []}; for (const [a, b, x] of list) { const M = fitModel(d, 'own'), f = L => L.flatMap(r => { const [n, c, k] = r.split('/'), pi = M.P.findIndex(p => p.id === n + '/' + c); return M.P[pi].sides.map((z, si) => ({pi, si, z})).filter(e => k === '*' || e.z.key === k + '.0').map(({pi, si}) => ({pi, si})); }), m = b ? makeSeam(M, f(a), f(b)) : {a: f(a).map(e => ({...e, dir: 1})), b: []}, r = L => L.map(e => [M.P[e.pi].id + '/' + M.P[e.pi].sides[e.si].key, e.dir]); d.seams.push({a: r(m.a), b: r(m.b), f: !b, g: false, ...x}); } const n = normSeams(JSON.parse(JSON.stringify(d.seams)), shapes); assert.equal(n.length, list.length, 'seams kept'); d.seams = n; return d; };
const drum = (w, x) => sewn([box('wall', w, 18), disc('base', 14)], [[['wall/0/D-A'], ['wall/0/B-C']], [['wall/0/C-D'], ['base/0/*'], x]]);
near(seamInfo(fitModel(drum(44), 'own'), fitModel(drum(44), 'own').S[1]).b, Math.PI * 14, .1, 'round base');
{ const d = drum(44), r = close(d, 'own'); assert.deepEqual(badOf(d), []); near(r.parts[0].w, 14, .6); near(r.parts[0].h, 18.5, 1); assert.ok(!r.tight.length && !r.loose.length, 'a good fit shows no spots'); }
{ const d = drum(50), r = close(d, 'own'); assert.ok(/6 cm longer than base/.test(badOf(d)[0]), badOf(d)[0]); assert.ok(r.loose.length + r.tight.length, 'a bad fit shows spots'); assert.deepEqual(badOf(drum(66, {g: true})), []); }
/* six sides of a box, top and bottom sewn on all round in one go, whichever edge is tapped first */
const six = [[['face/0/B-C'], ['side/0/D-A']], [['face/1/B-C'], ['side/0/B-C']], [['face/0/D-A'], ['side/1/D-A']], [['face/1/D-A'], ['side/1/B-C']], [['lid/0/*'], ['side/0/A-B', 'face/1/A-B', 'face/0/A-B', 'side/1/A-B']], [['face/0/C-D', 'side/1/C-D', 'face/1/C-D', 'side/0/C-D'], ['lid/1/*']]];
{ const d = sewn([box('face', 30, 20, 2), box('side', 10, 20, 2), box('lid', 30, 10, 2)], six), r = close(d, 'own'); assert.deepEqual(badOf(d), []); near(r.parts[0].h, 22, 2); assert.ok(!r.tight.length && !r.loose.length, 'box corners meet'); d.seams[0].b = d.seams[0].b.map(([q, k]) => [q, -k]); assert.ok(badOf(d).some(t => /twists/.test(t))); }
{ const d = sewn([box('front', 30, 20, 2), box('strip', 70, 8)], [[['strip/0/A-B'], ['front/0/B-C', 'front/0/D-A', 'front/0/C-D']], [['front/1/D-A', 'front/1/C-D', 'front/1/B-C'], ['strip/0/C-D']]]), r = close(d, 'own'); assert.deepEqual(badOf(d), []); assert.ok(!r.tight.length); d.seams[1] = {}; assert.equal(normSeams(d.seams, d.shapes).length, 1); }
close(sewn([box('cloth', 40, 25)], [[['cloth/0/D-A'], ['cloth/0/B-C']], [['cloth/0/C-D'], null]]), 'own');
/* a body that wraps round and is closed by a narrow zip, with flaps that fold into the ends: in any tapping order */
{
  const body = {...fromPoints([[0, 0], [0, 5], [5, 5], [5, 10], [3, 10], [3, 20], [5, 20], [5, 25], [0, 25], [0, 30], [26, 30], [26, 25], [25, 25], [25, 20], [31, 20], [31, 10], [25, 10], [25, 5], [26, 5], [26, 0]].map(([x, y]) => ({x, y, r: 0})), '', {}, 1, {id: 'body', name: 'body', sa: 1, add: false})}, zip = box('zip', 26, 4, 1, {add: false}), e = k => k[0] === 'z' ? 'zip/0/' + k.slice(1) : 'body/0/' + k;
  const tube = [[['J-K'], ['zA-B']], [['zC-D'], ['T-A']]], corners4 = [[['C-D'], ['B-C', 'D-E']], [['H-I', 'F-G'], ['G-H']], [['M-N'], ['N-O', 'L-M']], [['Q-R'], ['P-Q', 'R-S']]], ends = [[['E-F'], ['A-B', 'zD-A', 'I-J']], [['S-T', 'zB-C', 'K-L'], ['O-P']]], S = L => sewn([body, zip], L.map(([a, b]) => [a.map(e), b.map(e)]));
  const r = close(S(tube), 'own'); assert.ok(Math.max(...r.pull) < .01 && Math.max(...r.room) < .01, 'the wrapped body lies smooth'); near(r.parts[0].w, 29, 1);
  for (const L of [[...tube, ...corners4, ...ends], [...corners4, ...tube, ...ends], [...ends, ...corners4, ...tube], [...tube, ...ends, ...corners4]]) { const d = S(L), r = close(d, 'own'); assert.deepEqual(badOf(d), []); assert.ok(!r.tight.length && !r.loose.length, 'whole bag ' + r.tight + r.loose); const q = r.parts[0]; assert.ok(Math.max(...r.pull) < .03, 'whole bag lies smooth'); assert.ok(q.h < 12 && q.d < 12 && q.w < 24, 'stands straight ' + [q.w, q.h, q.d]); }
}
/* an L shape cut twice the same way needs one turned over; cut mirrored it fits */
const ell = x => sewn([{...fromPoints([{x: 0, y: 0}, {x: 20, y: 0}, {x: 20, y: 10}, {x: 10, y: 10}, {x: 10, y: 30}, {x: 0, y: 30}], '', {}, 1, {id: 'ell', name: 'ell', qty: 2}), ...x}], [[['ell/0/A-B', 'ell/0/B-C', 'ell/0/C-D', 'ell/0/D-E'], ['ell/1/A-B', 'ell/1/B-C', 'ell/1/C-D', 'ell/1/D-E']]]);
assert.ok(badOf(ell({})).some(t => /turned over/.test(t))); assert.deepEqual(badOf(ell({pair: true})), []);
/* drawn as cutting line: seams are measured on the stitching line */
near(shapeSides(box('b', 30, 20, 1, {add: false})).sides[0].pts.at(-1)[0] - shapeSides(box('b', 30, 20, 1, {add: false})).sides[0].pts[0][0], 28);
/* cutting line: the stitching line lies exactly the allowance inside it, also with roundings and edges smaller than the allowance */
const R4 = (r, sa, add) => fromPoints([[0, 0], [30, 0], [30, 20], [0, 20]].map(([x, y]) => ({x, y, r})), '', {}, 1, {id: 'r', name: 'r', sa, add});
for (const [r, sa] of [[0, 1], [.5, 1], [1, 1], [4, 1], [.3, 2], [2, .5]]) for (const add of [false, true]) {
  const s = R4(r, sa, add), q = build({...TD, type: 'free', p: {sa: 1}, shapes: [s]}).P[0], M = fitModel({...TD, type: 'free', p: {sa: 1}, shapes: [s]}, 'own').P[0], fitB = bbox(ringOf(M.sides)), print = bbox(q.seam), k = add ? 0 : 2 * sa;
  near(q.w, 30 + (add ? 2 * sa : 0)); near(print.w, 30 - k); near(print.h, 20 - k); near(fitB.w, 30 - k); near(fitB.h, 20 - k); assert.ok(!M.bad && !crosses(q.seam));
  const rr = add ? r : Math.max(0, r - sa); near(M.sides.reduce((t, z) => t + plen(z.pts), 0), 2 * (30 - k + 20 - k) - 8 * rr + 2 * Math.PI * rr, .1, 'stitching line length');
}
{ const P = [[.4, 0], [29.6, 0], [30, .4], [30, 20], [0, 20], [0, .4]], s = {...fromPoints(P.map(([x, y]) => ({x, y, r: 0})), '', {}, 1, {id: 'c', name: 'c', sa: 1, add: false})}, M = fitModel({...TD, type: 'free', p: {}, shapes: [s]}, 'own').P[0], b = bbox(ringOf(M.sides)); near(b.w, 28); near(b.h, 18); near(M.sides[0].len, 28, .05, 'small cut corners'); assert.ok(M.sides[1].len < .05 && !M.bad); }
assert.ok(fitModel({...TD, type: 'free', p: {}, shapes: [box('thin', 30, 1.5, 1, {add: false})]}, 'own').P[0].thin);
for (const s of [half, trap, arch, el, disc('o', 10), setMirror(trap, 'xy')]) { const g = shapeSides(s), K = sideKeys(s); near(Math.abs(area(ringOf(g.sides))), A(s), .5, 'edges go all round'); for (const z of g.sides) assert.ok(K.has(z.key), z.key); }
assert.deepEqual(normSeams([null, {a: 'x', b: [[1, 2]]}, {a: [['nope/0/A-B.0', 1]], b: [['ell/0/A-B.0', 1]]}], ell({}).shapes), []);
/* automatic seams: which edges belong together */
{
  const poly = (id, P, qty = 1, x = {}) => ({...fromPoints(P.map(([x, y]) => ({x, y, r: 0})), '', {}, 1, {id, name: id, qty}), ...x}), auto = (shapes, seams = []) => { const d = {...TD, type: 'free', p: {sa: 1}, shapes, seams}; d.seams = autoSeams(d, !seams.length); assert.deepEqual(normSeams(d.seams, shapes), d.seams); return d; };
  const list = d => { const M = fitModel(d, 'own'), k = L => L.map(e => M.P[e.pi].id.replace('/', '') + ':' + M.P[e.pi].sides[e.si].key.slice(0, -2)).sort().join('+'); return M.S.map(m => [k(m.a), k(m.b)].sort().join(' = ')).sort(); }, is = (d, L, m) => assert.deepEqual(list(d), L.map(x => x.split(' = ').map(s => s.split('+').sort().join('+')).sort().join(' = ')).sort(), m), count = (shapes, n, m) => { const d = auto(shapes); assert.equal(d.seams.length, n, m); assert.deepEqual(badOf(d), [], m); return d; };
  const body = poly('body', [[0, 0], [0, 5], [5, 5], [5, 10], [3, 10], [3, 20], [5, 20], [5, 25], [0, 25], [0, 30], [26, 30], [26, 25], [25, 25], [25, 20], [31, 20], [31, 10], [25, 10], [25, 5], [26, 5], [26, 0]], 1, {sa: 1, add: false}), B = k => 'body0:' + k;
  const want = ['C-D = B-C+D-E', 'G-H = F-G+H-I', 'M-N = L-M+N-O', 'Q-R = P-Q+R-S'].map(x => x.replace(/[A-Z]-[A-Z]/g, B)).concat([B('J-K') + ' = zip0:A-B', B('T-A') + ' = zip0:C-D', B('E-F') + ' = ' + B('A-B') + '+' + B('I-J') + '+zip0:D-A', B('O-P') + ' = ' + B('K-L') + '+' + B('S-T') + '+zip0:B-C']);
  const bag = auto([body, box('zip', 24, 2)]); is(bag, want, 'wrapped bag'); assert.deepEqual(badOf(bag), []); close(bag, 'own');
  is(auto([body, box('zip', 26, 2)]), want, 'a zip that is a little too long is still placed'); assert.equal(badOf(auto([body, box('zip', 26, 2)])).length, 2);
  const e = k => ['body/0/' + k + '.0', 1]; is(auto([body, box('zip', 24, 2)], [{a: [e('B-C')], b: [e('C-D'), e('D-E')], g: false, f: false}]), want, 'a wrongly grouped seam is made again');
  const mine = [{a: [['front/0/A-B.0', 1]], b: [['front/1/A-B.0', 1]], g: false, f: false}]; assert.deepEqual(auto([box('front', 30, 20, 2)], mine).seams[0], mine[0], 'seams that fit stay');
  is(auto([box('front', 30, 20, 2)]), ['front0:B-C = front1:B-C', 'front0:C-D = front1:C-D', 'front0:D-A = front1:D-A'], 'the top stays open');
  count([box('front', 30, 20), box('back', 30, 20)], 3); count([box('front', 30, 20, 2), box('zip', 30, 3)], 5); count([box('front', 30, 20, 2), box('strip', 70, 8)], 2); count([box('front', 30, 20, 2), box('strip', 70, 4), box('zip', 30, 4)], 3);
  count([box('face', 30, 20, 2), box('side', 10, 20, 2), box('lid', 30, 10, 2)], 6, 'box'); count([box('face', 30, 20, 2), box('side', 10, 20, 2), box('base', 30, 10)], 5); count([box('wall', 44, 18), disc('base', 14)], 2, 'drum');
  count([poly('front', [[0, 0], [40, 0], [40, 25], [35, 25], [35, 30], [5, 30], [5, 25], [0, 25]], 2)], 7, 'boxed corners'); count([poly('one', [[0, 0], [40, 0], [40, 25], [35, 25], [35, 35], [40, 35], [40, 60], [0, 60], [0, 35], [5, 35], [5, 25], [0, 25]])], 4);
  count([poly('net', [[10, 0], [20, 0], [20, 10], [30, 10], [30, 20], [20, 20], [20, 40], [10, 40], [10, 20], [0, 20], [0, 10], [10, 10]])], 3, 'cube');
  count([poly('top', [[0, 0], [10, 0], [15, 10], [20, 0], [30, 0], [30, 40], [0, 40]], 2)], 3, 'a neckline stays open'); count([box('cloth', 40, 30)], 0); count([box('front', 40, 40, 2), box('handle', 60, 5, 2), box('pocket', 18, 16)], 3); count([], 0);
}
/* folds: a crease along a line in a piece */
{
  const two = [[['front/0/A-B'], ['front/1/A-B']], [['front/0/B-C'], ['front/1/D-A']], [['front/0/D-A'], ['front/1/B-C']]], d = sewn([box('front', 20, 20, 2)], two), fold = (a, b, x = {}) => ({s: 'front', a, b, dir: 1, deg: 90, ...x});
  const bend = f => { const M = fitModel({...d, folds: [f]}, 'own'), G = fitMesh(M), q = clothSim(G, fitPlace(G), () => CLOTHFEEL.cotton), own = G.creases.filter(c => M.P[c.q.pi].id === 'front/0'); while (!q.done) q.step(); assert.ok(G.ok && own.length > 2, 'the mesh follows the fold');
    const X = i => [q.x[i * 3], q.x[i * 3 + 1], q.x[i * 3 + 2]], n = (a, b, e) => V3.unit(V3.x(V3.sub(X(b), X(a)), V3.sub(X(e), X(a))));
    return own.reduce((t, c) => t + Math.acos(Math.max(-1, Math.min(1, V3.dot(n(c.u, c.v, c.w), n(c.v, c.u, c.o))))) * 180 / Math.PI, 0) / own.length; };
  near(bend(fold(['B-C.0', .5], ['D-A.0', .5])), 90, 20); near(bend(fold(['B-C.0', .5], ['D-A.0', .5], {dir: -1, deg: 40})), 40, 20);
  assert.equal(normFolds([fold(['B-C.0', .5], ['D-A.0', .5]), fold(['X-Y.0', .5], ['D-A.0', .5]), {s: 'gone'}, null], d.shapes).length, 1, 'folds of edges that are gone are dropped');
  assert.deepEqual(badOf({...d, folds: [fold(['B-C.0', .5], ['D-A.0', .5])]}), []); assert.ok(badOf({...d, folds: [fold(['B-C.0', .1], ['B-C.0', .9])]}).some(t => t.startsWith('Fold 1')), 'a fold on the edge itself is left out');
  assert.ok(steps({...d, folds: [fold(['B-C.0', .5], ['D-A.0', .5])]}).some(s => s.t === 'Press the folds'));
}
/* the parts of one side in the wrong order, on a pouch with boxed ends */
{
  const P = [[0, 0], [24, 0], [24, 4], [20, 4], [23, 8], [24, 8], [24, 16], [23, 16], [20, 20], [24, 20], [24, 24], [0, 24], [0, 20], [4, 20], [1, 16], [0, 16], [0, 8], [1, 8], [4, 4], [0, 4]].map(([x, y]) => ({x, y, r: 0}));
  const d = sewn([{...fromPoints(P, '', {}, 1, {id: 'body', name: 'body', qty: 1})}, box('zip', 24, 1)], [[['zip/0/C-D'], ['body/0/K-L']], [['zip/0/A-B'], ['body/0/A-B']], [['body/0/I-J'], ['body/0/H-I']], [['body/0/D-E'], ['body/0/C-D']], [['body/0/F-G'], ['body/0/B-C', 'body/0/J-K']]]);
  const M = fitModel(d, 'own'), keys = L => L.map(e => M.P[e.pi].sides[e.si].key); assert.ok(!badOf(d).some(t => /wrong order/.test(t)), 'the right order passes');
  const bad = {...d, seams: d.seams.map((m, i) => i === 4 ? {...m, b: [...m.b].reverse()} : m)}; assert.ok(badOf(bad).some(t => /wrong order/.test(t)), 'the wrong order is found');
  const W = fitModel(bad, 'own'), fix = betterOrder(W, W.S[4]); assert.ok(fix); assert.deepEqual(keys(fix.b), keys(M.S[4].b));
}
/* an edge in several seams: a layer sewn over a seam that is already there */
{
  const front = box('front', 30, 20, 2), L = [[['front/0/B-C'], ['front/1/B-C']], [['front/0/C-D'], ['front/1/C-D']], [['front/0/D-A'], ['front/1/D-A']]], tab = box('tab', 20, 6), flap = box('flap', 30, 12);
  const d = sewn([front, tab, flap], [...L, [['front/0/B-C'], ['tab/0/D-A']], [['front/1/C-D', 'front/1/B-C'], ['flap/0/A-B', 'flap/0/B-C']]]), M = fitModel(d, 'own');
  assert.deepEqual([...overSeams(M)].map(([m, on]) => [m.i, on.map(x => x.i)]), [[3, [0]], [4, [0, 1]]]);
  const d3 = sewn([front, box('tab', 6, 20)], [...L, [['tab/0/D-A'], ['front/0/B-C']]]), r = close(d3, 'own'); assert.deepEqual(badOf(d3), []); assert.ok(!r.tight.length && !r.loose.length, 'three layers'); near(r.parts.length, 1);
  const all3 = sewn([front, box('tab', 6, 20)], [...L, [['tab/0/D-A'], ['front/0/B-C']], [['front/1/B-C'], ['tab/0/D-A']]]); assert.deepEqual(badOf(all3), [], 'a layer on both sides is no twist'); close(all3, 'own');
  close(sewn([front, box('strip', 70, 5)], [...L, [['strip/0/A-B'], ['front/0/B-C', 'front/0/C-D', 'front/0/D-A']]]), 'own');
  assert.equal(normSeams([...d3.seams, {a: d3.seams[3].b, b: d3.seams[3].a}], d3.shapes).length, 4, 'the same seam twice is one seam');
  const S = steps(d3); assert.equal(S.length, 6); assert.ok(/goes over/.test(S[4].x) && !/goes over/.test(S[3].x)); S.forEach(s => check(s.x));
  // the order the person chose survives new automatic seams
  const a = {...TD, type: 'free', p: {sa: 1}, shapes: [front, box('zip', 30, 3)], auto: true}; a.seams = autoSeams(a, true); assert.ok(a.seams.slice(0, 2).every(m => [...m.a, ...m.b].some(e => /^zip/.test(e[0]))), 'zip first');
  const turned = [...a.seams].reverse(); assert.deepEqual(autoSeams({...a, seams: turned, ordered: true}, true).map(seamId), turned.map(seamId));
}
/* cut and sewn length of every edge */
{ const z = shapeSides(box('b', 30, 20, 1, {add: false})).sides[0], y = shapeSides(box('b', 30, 20)).sides[0]; near(plen(z.cut), 30); near(plen(z.pts), 28); near(plen(y.cut), 32); near(plen(y.pts), 30); }
/* patterns from a PDF */
{ const ext = (V, c) => { const b = bbox(flatten(outlineShape({V, circle: c}, {id: 'p', name: 'P'})).poly); return [b.w, b.h]; }, size = (q, w, h, e = .02) => { const [a, b] = ext(q.V, q.circle); near(a, w, e, 'width'); near(b, h, e, 'height'); };
  const sq = (x, y, w, h, o = {}) => ({pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], dash: false, style: '', layer: '', ...o});
  const arc = (cx, cy, r, a, b) => Array.from({length: 17}, (_, i) => { const g = (a + (b - a) * i / 16) * Math.PI / 180; return [cx + r * Math.cos(g), cy + r * Math.sin(g)]; });
  const U = [[0, 0], [17, 0], [17, 21], ...arc(5, 16, 5, 90, 180)], f = fitOutline(U); size(f, 17, 21); assert.equal(f.V.length, 4); near(f.V.find(p => p.r).r, 5, .05);
  assert.ok(fitOutline([0, 90, 180, 270].flatMap(g => arc(9, 9, 6, g, g + 90).slice(1))).circle > 5.9); size({V: f.V, circle: 6}, 12, 12);
  /* a scan: 60 dots per cm, one dashed side with a mark, two sheets */
  const ppc = 60, W = 1260, H = 900, scan = dashAt => { const G = new Uint8Array(W * H).fill(250), dot = (x, y) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) G[(y + b) * W + x + a] = 10; };
    for (let x = 120; x <= 900; x++) { dot(x, 120); dot(x, 720); } for (let y = 120; y <= 720; y++) { if (dashAt !== 120 || y % 10 > 2) dot(120, y); if (dashAt !== 900 || y % 10 > 2) dot(900, y); } return G; };
  const sheet = (d, n) => { const G = scan(d), L = traceScan(G, W, H, ppc); assert.equal(L.length, 1); const V = shrink(fitOutline(L[0].pts, 1 / ppc).V, L[0].lw / 2); V.forEach((p, i) => p.dash = dashed(G, W, H, ppc, p, V[(i + 1) % V.length])); size({V}, 13, 10, .05); assert.equal(V.filter(p => p.dash).length, 1); return {V, pages: [n], marks: [{s: 'A', x: d === 900 ? 14 : 3, y: 7}]}; };
  const J = autoJoin([sheet(900, 2), sheet(120, 3)]); assert.equal(J.length, 1); assert.equal(J[0].V.length, 4); size(J[0], 26, 10, .08);
  const turned = {V: spin(f.V.map((p, i) => ({...p, dash: edgeLen(f.V, i) > 20.9 && p.x > 16})), Math.PI / 2), pages: [3], marks: []}, whole = autoJoin([{V: f.V.map(p => ({...p, dash: p.x > 16 && edgeLen(f.V, f.V.indexOf(p)) > 20.9})), pages: [2], marks: []}, turned]); assert.equal(whole.length, 1); size(whole[0], 34, 21);
  /* drawn over six pages with a frame, loose lines */
  const art = [[[3, 3], [40, 3]], [[40, 3], [40, 45]], [[40, 45], [3, 45]], [[3, 45], [3, 3]]].map(pts => ({pts, dash: false, style: '', layer: ''})), box = {x: 1, y: 1, w: 18, h: 26};
  const P = Array.from({length: 6}, (_, i) => ({w: 21, h: 29.7, segs: [sq(1, 1, 18, 26), ...art.map(s => ({...s, pts: s.pts.map(p => [p[0] + 1 - (i % 3) * 18, p[1] + 1 - (i / 3 | 0) * 26])})).flatMap(s => clipLine(s, box))]})), T = findTiles([{w: 21, h: 29.7, segs: []}, ...P]); assert.equal([T.from, T.n, T.cols, T.down].join(), '1,6,3,false');
  const all = P.flatMap((p, i) => p.segs.slice(1).map(s => ({...s, pts: s.pts.map(q => { const o = tileAt(T, i); return [q[0] - 1 + o.x, q[1] - 1 + o.y]; })}))), g = sheetLoops(chain(all, .12), 54, 52); assert.equal(g.length, 1); size(fitOutline(g[0].sizes[0].pts), 37, 42);
  const two = sheetLoops([sq(2, 2, 20, 30), sq(3, 3, 18, 28), sq(30, 2, 10, 10), sq(30, 2, 11, 12), sq(30, 2, 12, 14)], 60, 60); assert.equal(two.map(g => g.sizes.length + ':' + g.sa).sort().join(), '1:1,3:0'); assert.equal(sheetLoops([sq(0, 0, 20, 29), sq(2, 2, 8, 8), sq(12, 2, 6, 20)], 21, 29.7).length, 2);
  size({V: f.V}, 17, 21); { const s = outlineShape({V: f.V, fold: f.V.findIndex((p, i) => p.x > 16 && edgeLen(f.V, i) > 20.9)}, {id: 'p', name: 'P'}), b = bbox(flatten(s).poly); assert.equal(s.mirror, 'x'); near(b.w, 34); near(b.h, 21); }
  const w = readWords([{s: 'A - Beach Bag (1/10)', h: .7}, {s: '- Exterior fabric 1x', h: .3}, {s: '- Lining fabric 2x', h: .3}]); assert.equal([w.name, w.main, w.lining, w.fold].join(), 'A – Beach Bag,1,2,false'); assert.equal(readWords([{s: 'knip 2x aan de stofvouw', h: .3}]).fold, true);
  assert.equal(shortNames(['A Beach Bag', 'B – Beach Bag', '| Beach Bag']).join(), 'Piece A,Piece B,Piece I');
  const s1 = seamWords('pieces include a seam allowance of 1 cm or 3/8 inch'), s2 = seamWords('Exclusief naadtoeslag van 1,5 cm'); assert.equal([s1.sa, s1.included, s2.sa, s2.included].join(), '1,true,1.5,false');
  const C = cutList(['Cut 2 rectangles 37 x 42 cm from lining', '1x zak 8 1/2" x 7"', 'Finished size 30 x 40 cm'].map(s => ({s}))); assert.equal(C.map(c => [c.n, c.w, c.h, c.lining].join(' ')).join('; '), '2 37 42 true; 1 21.59 17.78 false');
}
/* names on pieces */
{ const U = [[0, 0], [6, 0], [6, 20], [40, 20], [40, 0], [46, 0], [46, 26.5], [0, 26.5]], s = labelSpot(U); assert.ok(inside(U, s.x, s.y) && s.r > 2.5); assert.equal(nameOn([[0, 0], [3, 0], [3, 40], [0, 40]], 'Piece H lining 2', 4).text, 'H'); assert.equal(nameOn([[0, 0], [30, 0], [30, 20], [0, 20]], 'Piece A', 3).text, 'Piece A');
  const q = outlineShape({V: [[0, 0], [9, 0], [9, 5], [0, 5]].map(([x, y]) => ({x, y}))}, {id: 'p', name: 'P', note: 'A, cut 2'}); assert.equal(setMirror(q, 'x').note, 'A, cut 2'); }
/* projector: a real lens in space, slanted, with the picture shifted off its axis, aimed at a table and at fabric above it */
{ const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => a.map(x => x / Math.hypot(...a));
  for (const C of [[30, 20, 150], [-40, 90, 110], [80, -30, 60]]) {
    const z = un(sub([32, 18, 0], C)), x = un(cr(z, [.2, 1, 0])), y = cr(z, x), see = (p, h) => { const v = sub([...p, h], C); return [960 + 1700 * dot(v, x) / dot(v, z), 1000 + 1700 * dot(v, y) / dot(v, z)]; };
    const R = [[0, 0], [60, 0], [60, 40], [0, 40]], px = R.map(p => see(p, 0)), H = solveH(R, px), lens = {x: C[0], y: C[1], z: C[2]};
    for (const h of [0, .3, 2, 8, -1.5]) { const T = raiseH(H, lens, h); for (const p of [[3, 5], [30, 20], [58, 39], [-10, 50]]) { const a = atH(T, p), b = see(p, h); near(a[0], b[0], 1e-5, 'x'); near(a[1], b[1], 1e-5, 'y'); const q = atH(invH(T), b); near(q[0], p[0], 1e-6); near(q[1], p[1], 1e-6); } }
    assert.notEqual(quadState(px), 'bad'); assert.ok(R.every(p => deepH(H, p) > 0));
  }
  near(aimAt([50, 0], {x: 0, y: 0, z: 100}, 2)[0], 50 * 100 / 98, 1e-9);
  const S = [[0, 0], [9, 0], [9, 5], [0, 5]]; assert.equal(quadState(S), 'ok'); assert.equal(quadState([...S].reverse()), 'flip'); assert.equal(quadState([S[0], S[2], S[1], S[3]]), 'bad'); assert.equal(quadState([S[0], [4, 0], S[1], S[3]]), 'bad');
  const far = projectPoly([1, 0, 0, 0, 1, 0, .1, 0, 1], [[-30, 0], [5, 0], [5, 5], [-30, 5]]); assert.ok(far.length === 4 && far.flat().every(isFinite));
  const P = build({...D, type: 'tote', p: {}}).P, I = projectItems(P, 'main', 140); assert.equal(I.length, 4); assert.equal(new Set(I.map(i => i.key)).size, 4); assert.equal(projectItems(P, 'main', 20).length, 4, 'pieces wider than the roll are still there');
  const f = placeOf({w: 10, h: 4}, {x: 20, y: 30, a: 90, m: false}); near(f([0, 0])[0], 22); near(f([0, 0])[1], 25); near(placeOf({w: 10, h: 4}, {x: 0, y: 0, a: 0, m: true})([0, 0])[0], 5);
}
/* edge sliders */
{
  const sq = (add, sa) => fromPoints([{x: 0, y: 0}, {x: 30, y: 0}, {x: 30, y: 20}, {x: 0, y: 20}], '', {}, 1, {id: 's', sa, add}), L = (s, k) => measure(s).out[k];
  for (const [add, sa] of [[true, 1], [false, 1], [true, 0], [false, 0]]) { const s = sq(add, sa), in2 = add ? 0 : 2 * sa; near(L(s, 'A'), 30 - in2); setEdge(s, 'A', 26); near(L(s, 'A'), 26); near(L(s, 'C'), 26); near(L(s, 'B'), 20 - in2); near(ext(s).w, 26 + in2); setEdge(s, 'D', 11); near(L(s, 'B'), 11); }
  // a step: lengthening an edge in the middle leaves the edges beyond it alone
  const st = fromPoints([[0, 0], [10, 0], [10, 5], [20, 5], [20, 12], [30, 12], [30, 20], [0, 20]].map(([x, y]) => ({x, y})), '', {}, 1, {id: 's', sa: 0});
  setEdge(st, 'C', 14); near(L(st, 'C'), 14); near(L(st, 'A'), 10); near(L(st, 'E'), 10); near(L(st, 'G'), 34); setEdge(st, 'C', 3); near(L(st, 'C'), 3); near(L(st, 'E'), 10); near(L(st, 'G'), 23);
  // slanted, curved, rounded and mirrored edges reach the asked length
  const odd = [trap, half, draw('', [0, 0], [30, 0, 4], [30, 20], [0, 20]), fromPoints([{x: 15, y: 10, r: 4}], 'xy', {}, -1, {id: 's', sa: 1}), draw('x', [0, 0], [12, 3], [9, 25]), draw('y', [0, 6], [14, 9], [25, 4]), draw('xy', [0, 10], [10, 10], [10, 0])];
  let n = 0;
  for (const s0 of odd) for (const sa of [0, 1]) for (const add of [true, false]) for (const k of edgeKs(s0)) for (const f of [.8, 1.3, 2]) {
    const s = JSON.parse(JSON.stringify({...s0, sa, add})), key = edgeKey(s, k), was = L(s, key); if (!was) continue; setEdge(s, key, was * f); near(L(s, key), was * f, .06, key + s.mirror + f); n++;
    assert.equal(edgeK(s, key), k); }
  assert.ok(n > 200);
  // links between edges of pieces, also when a corner is dragged or a neighbouring edge pulls the linked one along
  const a = sq(false, 1), b = {...sq(true, 1), id: 't'}, E = {type: 'tote', p: {...TYPES.tote.def}, shapes: [a, b], links: []};
  setLink(E, ['e:s.A', 'e:t.A'], 'same', 'e:s.A'); near(L(b, 'A'), 28); setParam(E, 'e:t.A', 40); near(L(a, 'A'), 40); near(ext(a).w, 42);
  setParam(E, 'e:s.C', 33); near(L(b, 'A'), 33); setParam(E, 'q:s.' + a.pts[1].x, 22); near(L(b, 'A'), 20);
  setLink(E, ['e:t.B', 'p:w'], 'ratio', 'p:w'); const r = L(b, 'B') / E.p.w; setParam(E, 'p:w', E.p.w + 10); near(L(b, 'B') / E.p.w, r, .01);
  assert.equal(edgeTitle(a, 'b'), 'Edge D'); assert.equal(edgeTitle({...a, en: {D: 'Zip side'}}, 'b'), 'Zip side'); assert.equal(parName({...a, par: {...a.par, [a.pts[1].x]: {k: 'x', v: 30, name: 'B, C from the left'}}}, a.pts[1].x), 'Corner A/B, B/C from the left');
}
console.log('all good');`, c);
