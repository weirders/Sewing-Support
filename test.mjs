// node test.mjs : checks the design maths, the search and the links between starter pages
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const c = vm.createContext({assert, console, Math});
for (const f of ['stitches', 'fuzzy', 'pages', 'model']) vm.runInContext(fs.readFileSync(new URL(`./src/${f}.js`, import.meta.url), 'utf8'), c);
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
console.log('all good');`, c);
