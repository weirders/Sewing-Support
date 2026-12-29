/* Fuzzy matching: exact > start > word start > inside > letters in order > small typos. 0 = no match. */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
function edit(a, b, max) {                       // edit distance with swapped letters, stops early
  if (Math.abs(a.length - b.length) > max) return 99;
  let pp = [], p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
    }
    if (Math.min(...c) > max) return 99;
    pp = p; p = c;
  }
  return p[b.length];
}
function score1(q, t) {
  if (!q) return 1;
  if (t === q) return 1000;
  if (t.startsWith(q)) return 900 - t.length;
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const wi = words.findIndex(w => w.startsWith(q));
  if (wi >= 0) return 800 - wi * 10 - t.length;
  const at = t.indexOf(q);
  if (at >= 0) return 700 - at - t.length;
  const qs = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (qs.length > 1) {                           // every typed word must match some word
    const each = qs.map(x => score1(x, t));
    if (each.every(x => x > 0)) return Math.min(600, Math.min(...each) - 50);
    return 0;
  }
  if (q.length >= 4) {
    const max = q.length > 7 ? 2 : 1;
    let best = 99;
    for (const w of words) for (const cut of [w, w.slice(0, q.length), w.slice(0, q.length + 1)]) best = Math.min(best, edit(q, cut, max));
    if (best <= max) return 500 - best * 60 - t.length;
  }
  if (q.length >= 2) {
    let i = 0, first = -1, last = 0;
    for (let j = 0; j < t.length && i < q.length; j++) if (t[j] === q[i]) { if (first < 0) first = j; last = j; i++; }
    if (i === q.length && last - first < q.length * 3) return 300 - (last - first) * 5 - first;
  }
  return 0;
}
function fuzzy(q, items, keys, limit = 8) {
  q = norm(q);
  return items.map(it => {
    let best = 0, via = '';
    keys(it).forEach((k, i) => { const s = score1(q, norm(k)) - (i ? 15 : 0); if (s > best) { best = s; via = i ? k : ''; } });
    return {it, s: best, via};
  }).filter(r => r.s > 0).sort((a, b) => b.s - a.s || keys(a.it)[0].localeCompare(keys(b.it)[0])).slice(0, limit);
}
