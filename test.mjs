// node test.mjs : checks the design maths, the search and the links between starter pages
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const c = vm.createContext({assert, console, Math});
for (const f of ['stitches', 'fuzzy', 'pages', 'shapes', 'model']) vm.runInContext(fs.readFileSync(new URL(`./src/${f}.js`, import.meta.url), 'utf8'), c);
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
console.log('all good');`, c);
