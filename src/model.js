/* Design maths. All sizes in cm. Every piece size includes seam allowance. */
const CLOTH = [
  {id: 'cotton', name: 'Quilting cotton', w: 'm', t: .3}, {id: 'linen', name: 'Linen', w: 'm', t: .45},
  {id: 'canvas', name: 'Canvas', w: 'h', t: .7}, {id: 'denim', name: 'Denim', w: 'h', t: .8},
  {id: 'light', name: 'Thin cotton or silk', w: 'l', t: .15}, {id: 'knit', name: 'Jersey', w: 'k', t: .6},
  {id: 'vinyl', name: 'Vinyl or oilcloth', w: 'v', t: .8}];
const cloth = id => CLOTH.find(c => c.id === id) || CLOTH[0];
const r1 = n => Math.round(n * 10) / 10;
const TYPES = {
  pouch: {name: 'Zip pouch', def: {w: 20, h: 14, d: 8, sa: 1, zsa: .7}, presets: [['Pencils', {w: 21, h: 8, d: 5}], ['Toiletries', {w: 24, h: 16, d: 12}], ['Flat, fits A5', {w: 25, h: 18, d: 0}]],
    f: [['w', 'Width', 8, 50, .5], ['h', 'Height', 5, 40, .5], ['d', 'Depth', 0, 24, .5], ['sa', 'Seam allowance', .5, 2, .1], ['zsa', 'Allowance at the zip', .5, 1.5, .1]]},
  tote: {name: 'Tote bag', def: {w: 34, h: 38, d: 10, sa: 1, lined: true, hl: 60, hw: 2.5, pocket: true, pw: 18, ph: 16}, presets: [['Groceries', {w: 34, h: 38, d: 14, hl: 60}], ['Books', {w: 30, h: 36, d: 4, hl: 64}], ['Big market bag', {w: 45, h: 42, d: 18, hl: 66}]],
    f: [['w', 'Width', 12, 70, .5], ['h', 'Height', 12, 70, .5], ['d', 'Depth', 0, 30, .5], ['hl', 'Handle length', 20, 130, 1], ['hw', 'Handle width', 1.5, 6, .5], ['lined', 'Lining'], ['pocket', 'Pocket'], ['pw', 'Pocket width', 6, 50, .5, 'pocket'], ['ph', 'Pocket height', 6, 40, .5, 'pocket'], ['sa', 'Seam allowance', .5, 2, .1]]},
  free: {name: 'Own drawing', def: {sa: 1}, presets: [], f: []},
};
function build(d) {
  const p = {...TYPES[d.type].def, ...d.p}, sa = p.sa, P = [], warn = [];
  const add = (name, fab, qty, w, h, x = {}) => P.push({name, fab, qty, w: r1(w), h: r1(h), sa, ...x});
  const main = cloth(d.main.cloth), lin = cloth(d.lining.cloth);
  let bulk = null;
  if (d.type === 'pouch') {
    const c = p.d / 2, w = p.w + p.d + 2 * sa, h = p.h + c + sa + p.zsa;
    add('Outer', 'main', 2, w, h, {c, top: 'zip edge', tsa: p.zsa}); add('Lining', 'lining', 2, w, h, {c, top: 'zip edge', tsa: p.zsa});
    bulk = {n: 6, mm: 3 * main.t + 3 * lin.t + 1, where: 'where the side seam crosses the end of the zip', plus: ' plus the zip'};
  }
  if (d.type === 'tote') {
    const c = p.d / 2, top = p.lined ? sa : 4, w = p.w + p.d + 2 * sa, h = p.h + c + sa + top;
    add('Bag', 'main', 2, w, h, {c, top: p.lined ? 'top edge' : 'top edge, 4 cm hem', tsa: top});
    if (p.lined) add('Bag lining', 'lining', 2, w, h, {c, top: 'top edge', tsa: sa});
    add('Handle', 'main', 2, 4 * p.hw, p.hl + 2 * (p.lined ? sa + 1 : 3), {strip: 1, sa: 0});
    if (p.pocket) {
      add('Pocket', p.lined ? 'lining' : 'main', 1, p.pw + 2 * sa, p.ph + sa + 3, {top: '3 cm hem', tsa: 3});
      if (p.pw > p.w - 2) warn.push(`The pocket is ${p.pw} cm wide and the bag front is ${p.w} cm. Make the pocket at least 2 cm narrower.`);
      if (p.ph > p.h - 6) warn.push('The pocket is almost as high as the bag. Leave at least 6 cm above it.');
    }
    bulk = p.lined ? {n: 8, mm: 6 * main.t + 2 * lin.t, where: 'where a handle meets the topstitched top edge', plus: ''}
      : {n: 7, mm: 7 * main.t, where: 'where a handle crosses the hem', plus: ''};
    if (p.hw * 2 + 4 > p.w) warn.push('The handles do not fit next to each other on this width.');
  }
  for (const s of d.shapes || []) {
    const q = shapePiece(s); P.push(q);
    if (q.thin && !q.bad) warn.push(`“${s.name}” is too narrow somewhere for a seam allowance of ${s.sa} cm.`);
    if (q.bad) warn.push(`The outline of “${s.name}” crosses itself or is empty. Move a point or a slider back.`);
  }
  return {p, P, bulk, warn};
}
/* Place rectangles on cloth of a given width: tallest first, each row filled left to right. */
function layout(pieces, width, gap = 1) {
  const items = [], bad = [];
  pieces.forEach((q, pi) => { for (let i = 0; i < q.qty; i++) {
    let w = q.w, h = q.h, rot = false;
    if (w > width) { if (h <= width && !q.c) { [w, h] = [h, w]; rot = true; } else { if (!i) bad.push(q); continue; } }
    items.push({pi, q, w, h, rot, flip: !!q.pair && i % 2 === 1});
  } });
  items.sort((a, b) => b.h - a.h || b.w - a.w);
  const rows = [];
  for (const it of items) {
    let row = rows.find(r => r.x + it.w <= width && it.h <= r.h);
    let spot = null;
    if (!row) for (const r of rows) for (const col of r.cols) if (!spot && it.w <= col.w && col.y + it.h <= r.h) spot = [r, col];
    if (row) { it.x = row.x; it.y = row.y; row.cols.push({x: row.x, w: it.w, y: it.h + gap}); row.x += it.w + gap; }
    else if (spot) { const [r, col] = spot; it.x = col.x; it.y = r.y + col.y; col.y += it.h + gap; }
    else { const y = rows.reduce((s, r) => s + r.h + gap, 0); row = {x: it.w + gap, y, h: it.h, cols: [{x: 0, w: it.w, y: it.h + gap}]}; rows.push(row); it.x = 0; it.y = y; }
  }
  return {items, bad, len: rows.length ? rows.reduce((s, r) => s + r.h + gap, -gap) : 0};
}
/* Outline of a piece as points, with square cut-outs at the bottom corners when c > 0 */
function outline(q) {
  const {w, h, c = 0} = q;
  if (q.poly) return q.poly;
  return c > 0 ? [[0, 0], [w, 0], [w, h - c], [w - c, h - c], [w - c, h], [c, h], [c, h - c], [0, h - c]] : [[0, 0], [w, 0], [w, h], [0, h]];
}
function seamline(q) {
  const {w, h, c = 0, sa} = q, t = q.tsa || sa;
  if (q.poly) return q.seam;
  return c > 0 ? [[sa, t], [w - sa, t], [w - sa, h - c - sa], [w - c - sa, h - c - sa], [w - c - sa, h - sa], [c + sa, h - sa], [c + sa, h - c - sa], [sa, h - c - sa]] : [[sa, t], [w - sa, t], [w - sa, h - sa], [sa, h - sa]];
}
function steps(d) {
  const {p, P, bulk} = build(d), fm = cloth(d.main.cloth).w, fl = cloth(d.lining.cloth).w, S = [];
  const st = (job, s, fab = fm) => { const o = JOBS.find(j => j.id === job).opts.find(x => x.s === s); return settings(o, fab); };
  const add = (t, x, set) => S.push({t, x, set});
  const seam = st('join', fm === 'k' ? 'B1' : 'A1'), top = st('top', fm === 'k' ? 'B1' : 'A1'), slow = {...seam, slow: 1};
  add('Cut the pieces', P.map(q => `- ${q.qty} × **${q.name}** ${q.w} × ${q.h} cm${q.drawn ? ' (drawn shape)' : ''}${q.pair ? ', half of them mirrored' : ''}, ${q.fab === 'main' ? 'main fabric' : 'lining fabric'}`).join('\n') + `\n\nCheck the [[Grainline]]. ${P.some(q => q.c) ? `Cut the ${r1(p.d / 2)} cm squares out of the bottom corners too.` : ''}`);
  if (d.type === 'free') {
    const M = fitModel(d, 'own'), over = overSeams(M), F = M.folds.filter(f => f.ok);
    if (F.length) add('Press the folds', F.map(f => `- ${foldName(M, f)}: ${f.dir ? `fold ${f.dir > 0 ? 'the wrong sides' : 'the right sides'} towards each other` : 'a crease both ways'}`).join('\n'));
    for (const m of M.S) { const q = seamInfo(M, m), on = over.get(m); add(`Sew ${m.f ? `${sideName(M, m.a)}, folded in half` : `${sideName(M, m.a)} to ${sideName(M, m.b)}`}`, `Right sides together, ${r1(q.a)} cm${m.g ? ', gather the longer side first' : ''}.${on ? ` This goes over ${on.map(x => `${sideName(M, x.a)} to ${x.f ? 'itself' : sideName(M, x.b)}`).join(' and ')}, so there are more layers. [[Sewing thick layers]]` : ''}`, on ? slow : seam); }
  }
  if (d.type === 'free') { add('Your own steps', `${d.seams?.length ? 'You set the order of the seams under Test fit. Write anything else' : 'This design has only your own pieces. Write the steps'} in the notes, or in a wiki page. Help: [[Drawing your own pieces]]`); return S; }
  if (d.type === 'pouch') {
    if (['m', 'l'].includes(fm)) add('Reinforce the outer pieces', 'Iron medium [[Interfacing]] onto the wrong side of both outer pieces.');
    const z = {...st('zip', 'A1')};
    add('Sew the first side of the zip', `Outer piece right side up. Zip on it, teeth down, along the zip edge. One lining piece on top, right side down. Sew ${p.zsa} cm from the edge.\n\nUse a plastic zip of at least **${Math.ceil(p.w + p.d + 2 * sa(p) + 3)} cm**. More help: [[Zip in a lined pouch]]`, z);
    add('Press and topstitch', 'Fold both fabrics away from the zip, wrong sides together. Press, then topstitch 3 mm from the fold. [[Topstitching]]', top);
    add('Sew the other side of the zip', 'Do the same on the other half of the zip with the second outer and lining. Press and topstitch.', z);
    add('Open the zip halfway', 'Do it now. If the zip stays closed, you cannot turn the pouch later.');
    add('Sew round the pouch', `Open everything out. Outer pieces right sides together on one side, linings right sides together on the other. Sew all round with ${p.sa} cm, and leave a **10 cm gap in the bottom of the lining**.${p.d ? ' Do **not** sew the cut-out corners.' : ''}\n\nTurn the handwheel by hand over the ends of the zip. Trim the zip ends afterwards.`, slow);
    if (p.d) add('Box the four corners', `Two in the outer, two in the lining. Pull each corner open until side seam and bottom seam lie on each other, and sew across. [[Boxed corners]]`, seam);
    else add('Trim the corners', 'Cut the corners off at an angle, about 3 mm from the stitching.');
    add('Turn it and close the gap', 'Turn everything through the gap and the open zip. Push the corners out, press, and sew the gap closed close to the edge. [[Lining and turning]]', st('join', fl === 'k' ? 'B1' : 'A1', fl));
    return S;
  }
  const fin = p.lined ? null : st('fray', fm === 'k' ? 'B11' : 'A3', fm === 'v' ? 'm' : fm);
  if (!p.lined && fm !== 'v') add('Finish the raw edges', 'Zigzag round the bag pieces' + (p.pocket ? ' and the pocket' : '') + ', because there is no lining to hide them. [[Finishing raw edges]]', fin);
  add('Make the handles', `Fold each strip in four lengthwise to ${p.hw} cm wide, press, and topstitch both long sides. [[Making straps]]`, top);
  if (p.pocket) add('Sew on the pocket', `Fold the top edge 1 cm and then 2 cm, and sew. Fold in ${p.sa} cm on the other sides and press. Centre it on the right side of one ${p.lined ? 'lining' : 'bag'} piece, about 8 cm below the top, and sew the sides and the bottom. Go back and forth at the top corners.`, {...(p.lined ? st('join', fl === 'k' ? 'B1' : 'A1', fl) : seam)});
  add('Sew the sides and bottom', `Bag pieces right sides together. Sew both sides and the bottom with ${p.sa} cm.${p.d ? ' Leave the cut-out corners open.' : ''} [[Sewing a straight seam]]`, seam);
  if (p.lined) add('Sew the lining', 'The same with the lining, but leave a **12 cm gap in the bottom** to turn the bag through.', st('join', fl === 'k' ? 'B1' : 'A1', fl));
  if (p.d) add('Box the corners', `Two in the bag${p.lined ? ' and two in the lining' : ''}. Side seam on bottom seam, sew across, twice. [[Boxed corners]]`, seam);
  const at = r1(Math.max(p.hw, p.w / 4));
  if (p.lined) {
    add('Baste the handles on', `Bag right side out. Pin each handle to the top edge, hanging **down**, with 1 cm sticking out above the edge. Put the middle of each end ${at} cm from the centre of the bag. Baste inside the seam allowance.`, fm === 'v' ? null : st('baste', 'A1'));
    add('Join bag and lining', `Lining wrong side out. Put the bag inside it, right sides together, handles in between. Match the side seams and sew round the top with ${p.sa} cm. [[Lining and turning]]`, slow);
    add('Turn it and close the gap', 'Pull the bag through the gap in the lining. Sew the gap closed. Push the lining into the bag and press the top edge.', st('join', fl === 'k' ? 'B1' : 'A1', fl));
    add('Topstitch the top edge', `Sew round the top, 5 mm from the edge. This is the thickest spot: about ${bulk.n} layers under the handles. Turn the handwheel there. [[Sewing thick layers]]`, {...top, slow: 1});
  } else {
    add('Hem the top', 'Fold the top edge 1 cm to the inside and press, then 3 cm and press.', null);
    add('Attach the handles', `Push 3 cm of each handle end under the hem, handle hanging down, its middle ${at} cm from the centre of the bag. Sew round the lower edge of the hem. Then fold the handles up and sew a square with a cross over each end. [[Sewing thick layers]]`, {...seam, slow: 1});
  }
  return S;
}
const sa = p => p.sa;
