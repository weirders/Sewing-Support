/* Test fit on the page: the flat pieces with their seams, and the 3D view */
const SEAMC = ['#ffd23f', '#ff8fc4', '#7fd4ff', '#ffa04d', '#c8f26b', '#d3a6ff', '#ffffff', '#3fe0c5'];
const seamCol = i => SEAMC[i % SEAMC.length];
const F0 = () => ({set: null, on: false, a: [], b: [], side: 'a', sel: null, at: null, fold: null, spots: false});
const view3 = () => ({c: null, gl: null, run: 0, yaw: -.55, pitch: .38, zoom: 1, res: null});
const Fit = view3(), Mini = view3();               // the test fit, and the small window on the drawing board
const fitState = d => { if (UI.fitFor !== d.id) { UI.fitFor = d.id; UI.fit = F0(); Fit.stop?.(); } const S = SETS(d).map(s => s[0]); if (!S.includes(UI.fit.set)) UI.fit = {...F0(), set: S[0]}; return UI.fit; };
/* pieces side by side, for the flat view and for the start of the animation */
function fitFlat(M) {
  const B = M.P.map(p => bbox(p.cut)), gap = Math.max(3, Math.max(0, ...B.map(b => Math.max(b.w, b.h))) * .14), W = Math.max(...B.map(b => b.w), Math.sqrt(B.reduce((t, b) => t + (b.w + gap) * (b.h + gap), 0) * 1.9)), at = [];
  let x = 0, y = 0, row = 0, right = 0;
  B.forEach(b => { if (x && x + b.w > W + .01) { x = 0; y += row + gap; row = 0; } at.push([x - b.x, y - b.y]); x += b.w + gap; row = Math.max(row, b.h); right = Math.max(right, x - gap); });
  return {at, w: right, h: y + row, gap};
}
const inSeams = (M, pi, si) => M.S.filter(m => elts(m).some(([e]) => e.pi === pi && e.si === si));
function flatSVG(d, M) {
  const U = UI.fit, L = fitFlat(M), pad = L.gap * .7 + Math.max(L.w, L.h) * .02, w = L.w + pad * 2, h = L.h + pad * 2, u = Math.max(w, h * 1.5) / 100, f = u * fine();
  const from = UI.fit.fold?.a, pick = (pi, si) => ['a', 'b'].find(k => U[k].some(e => e.pi === pi && e.si === si));
  return `<svg class="flat" viewBox="${-pad} ${-pad} ${w} ${h}" role="group" aria-label="Flat pieces and their seams">${M.P.map((p, pi) => {
    const R = ringOf(p.sides), b = bbox(R), on = contrast(d[p.fab].color), cx = b.x + b.w / 2;
    const marks = [], taken = [], edges = p.sides.map((z, si) => {
      if (z.len < .05) return ''; const Z = inSeams(M, pi, si), m = Z.find(m => m.i === U.sel) || Z[0], k = pick(pi, si), D = pathD(z.pts), sel = m && U.sel === m.i && M.own, tags = k ? [k === 'a' ? '1st' : '2nd'] : Z.map(m => m.i + 1);
      tags.forEach((tag, j) => { const c = f * (k ? .95 : .7), [a, b] = along(z.pts, Math.max(.05, Math.min(.95, .5 + (j - (tags.length - 1) / 2) * c * 2.1 / z.len))); taken.push([a - c, b - c, 2 * c, 2 * c]); marks.push(`<g transform="translate(${a} ${b})" class="tag"><circle r="${c}" fill="${k ? '#fff' : seamCol(tag - 1)}"/><text y="${f * .33}" font-size="${f * (k ? .8 : .95)}" text-anchor="middle">${tag}</text></g>`); });
      const say = `${p.name}, edge ${z.name}, ${cm(z.len)}${Z.map(m => ', ' + m.name).join('')}${k ? ', chosen' : ''}`;
      return `<path d="${D}" class="under" style="stroke-width:${u * (m || k ? 1.5 : .9)}"/><path d="${D}" fill="none" stroke="${k ? '#fff' : m ? seamCol(m.i) : '#ffffff8c'}" style="stroke-width:${u * (k || sel ? 1.5 : m ? .9 : .4)}${m || k ? '' : `;stroke-dasharray:${u} ${u * .7}`}"/>${k ? '' : Z.filter(x => x !== m).map((x, j, L) => `<path d="${D}" fill="none" stroke="${seamCol(x.i)}" style="stroke-width:${u * .9};stroke-dasharray:${u * 1.6} ${u * 1.6 * (L.length + .2)};stroke-dashoffset:${-u * 1.7 * j}"/>`).join('')}${M.own ? `<path d="${D}" class="hit" data-fe="${pi}.${si}" tabindex="0" role="button" aria-label="${esc(say)}" style="stroke-width:${u * 5}"><title>${esc(say)}</title></path>` : ''}`;
    }).join('');
    const fs = Math.min(f * 1.15, b.w / Math.max(5, p.name.length) * 1.5), slim = Math.min(b.w, b.h) < f * 6, o = nameOn(R, p.name, f * 1.15), inn = !slim || o.text !== p.name || o.size > f * .6, side = slim && inn && o.text !== p.name && Math.abs(o.x - cx) < .01 ? b.h > b.w * 2 ? 1 : b.w > b.h * 2 ? 2 : 0 : 0, nx = side === 2 ? b.x + b.w * .27 : inn ? o.x : cx, ny = side === 1 ? b.y + b.h * .27 : inn ? o.y : bbox(p.cut).y - fs * .9, tiny = slim && inn && o.size < f * .9 && o.text !== p.name, ns = tiny ? f : inn ? o.size : fs, text = inn ? o.text : p.name; if (inn) taken.push([nx - text.length * ns * .3, ny - ns * .6, text.length * ns * .6, ns * 1.2]);
    const tags = new Map();
    for (const q of M.folds) if (q.pi === pi) {     // its label sits where the line is free
      const [a, b] = [q.a, q.b].map(e => foldEnd(p, e)), box = t => [a[0] + (b[0] - a[0]) * t - f, a[1] + (b[1] - a[1]) * t - f * .7, f * 2, f * 1.4], hit = t => { const [x, y, w, h] = box(t); return taken.filter(([X, Y, W, H]) => x < X + W && X < x + w && y < Y + H && Y < y + h).length; };
      const t = [.5, .35, .65, .25, .75, .15, .85].reduce((m, t) => hit(t) < hit(m) ? t : m, .5); tags.set(q, t); taken.push(box(t));
    }
    const nums = numbersSVG(edgeNumbers(p.sides.filter(z => z.len >= .05).map(z => ({pts: z.pts, text: String(r1(z.len))})), p.sgn, f, taken, R, u * .8), f);
    return `<g style="--on:${on}" transform="translate(${L.at[pi].join(' ')})"><path d="${pathD(p.cut)}Z" fill="${d[p.fab].color}" class="cutl" style="stroke-width:${u * .25}"/>${edges}<text x="${nx}" y="${ny + ns * .36}" font-size="${ns}" text-anchor="middle" fill="${inn ? on : '#fff'}" class="pn"${tiny ? ` style="paint-order:stroke;stroke:${d[p.fab].color};stroke-width:${u * .9}"` : ''}>${esc(text)}</text>${M.folds.filter(q => q.pi === pi).map(q => foldSVG(p, q, u, f, tags.get(q))).join('')}${marks.join('')}${nums}${from?.pi === pi ? (([x, y]) => `<circle cx="${x}" cy="${y}" r="${f * .6}" fill="#fff" stroke="#1b1d1f" style="stroke-width:${u * .2}"/>`)(foldEnd(p, from)) : ''}</g>`;
  }).join('')}</svg>`;
}
const foldSVG = (p, q, u, f, t) => { const [a, b] = [q.a, q.b].map(e => foldEnd(p, e)), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, D = pathD([a, b]); return `<path d="${D}" class="under" style="stroke-width:${u * .8}"/><path d="${D}" class="foldl${q.ok ? '' : ' no'}" style="stroke-width:${u * .45};stroke-dasharray:${u * 2} ${u * .6} ${u * .4} ${u * .6}"/><g class="tag" transform="translate(${x} ${y})"><rect x="${-f}" y="${-f * .7}" width="${f * 2}" height="${f * 1.4}" rx="${f * .3}" fill="#fff"/><text y="${f * .33}" font-size="${f * .95}" text-anchor="middle">F${q.i + 1}</text></g>`; };
/* the folds, with everything that can be set. Shown under the flat pieces and under the 3D view. */
function foldsHTML(d, M) {
  const L = M.folds.filter((f, i, A) => A.findIndex(x => x.i === f.i) === i), end = (f, k, n) => { const z = M.P[f.pi].sides[f[k].si]; return `<label class="inl">${n} ${esc(z.name)} at<input type="number" min="0" max="${r1(z.len)}" step="any" value="${r2(f[k].t * z.len)}" data-fold="${f.i}" data-k="${k}"> cm</label>`; };
  return `${L.length ? `<h3>Folds</h3><ul class="folds">${L.map(f => `<li><b>F${f.i + 1}</b><span class="grow">${esc(foldName(M, f))}</span><label class="inl">Direction<select data-fold="${f.i}" data-k="dir">${[[1, 'Ridge outside'], [-1, 'Valley outside'], [0, 'Follows the shape']].map(([v, n]) => `<option value="${v}" ${v === f.dir ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${f.dir ? `<label class="inl">Angle<input type="range" min="5" max="180" step="5" value="${f.deg}" data-fold="${f.i}" data-k="deg"><output>${f.deg}°</output></label>` : ''}${end(f, 'a', 'From')}${end(f, 'b', 'To')}<button data-act="fdelfold" data-id="${f.i}">Remove fold</button></li>`).join('')}</ul><p class="hint">0° is flat, 90° is a corner, 180° is folded double.</p>` : ''}`;
}
/* the chosen edges divided over both sides so that the lengths match, or null when that is not needed or not possible */
function balance(M, U) {
  const L = [...U.a, ...U.b], len = L.map(e => M.P[e.pi].sides[e.si].len), T = len.reduce((a, b) => a + b, 0), n = L.length; if (n < 3 || n > 12 || Math.abs(chainLen(M, U.a) - chainLen(M, U.b)) <= .25) return null;
  let best = null; for (let k = 1; k < 1 << (n - 1); k++) { const t = len.reduce((s, v, i) => s + (k >> i & 1 ? v : 0), 0), off = Math.abs(2 * t - T); if (off <= .25 && (!best || off < best.off - .01)) best = {off, k}; }
  return best && {a: L.filter((_, i) => best.k >> i & 1), b: L.filter((_, i) => !(best.k >> i & 1))};
}
const edgeSay = (M, [pi, si]) => `${M.P[pi].name} ${M.P[pi].sides[si].name}`;
const overNote = (M, m) => { const on = overSeams(M).get(m); return on ? ` It goes over ${on.map(x => x.name.toLowerCase()).join(' and ')}, so sew ${on.length > 1 ? 'those' : 'that one'} first.` : ''; };
function seamBar(M) {                             // what is being chosen now
  if (UI.fit.fold) { const a = UI.fit.fold.a; return `<div class="selbar"><b>New fold</b><button data-act="fclear">Cancel</button><p>${a ? `From ${esc(M.P[a.pi].name)}, ${esc(placeName(M.P[a.pi], a))}. Now tap the outline of the same piece where the fold ends.` : 'Tap the outline of a piece where the fold starts. Corners and middles of edges catch your tap.'}</p></div>`; }
  const U = UI.fit, m = M.S.find(m => m.i === U.sel), sum = L => chainLen(M, L), both = U.a.length && U.b.length;
  if (m) { const q = seamInfo(M, m); return `<div class="selbar"><b>${m.name}</b><button data-act="fswap" ${m.f ? 'disabled' : ''}>Swap the ends</button><label class="inl"><input type="checkbox" id="fgather" ${m.g ? 'checked' : ''} ${m.f ? 'disabled' : ''}>Gathered on purpose</label><button data-act="fmove" data-id="-1" ${U.sel ? '' : 'disabled'}>Sew earlier</button><button data-act="fmove" data-id="1" ${U.sel < M.S.length - 1 ? '' : 'disabled'}>Sew later</button><button data-act="fdel">Remove seam</button><button data-act="fclear">Done</button>${U.at ? `<button class="wide" data-act="fagain">Sew another seam on ${esc(edgeSay(M, U.at))}</button>` : ''}<p>${m.f ? `${esc(sideName(M, m.a))}, folded in half: ${cm(q.a)} on ${cm(q.a)}.` : `${esc(sideName(M, m.a))} (${cm(q.a)}) to ${esc(sideName(M, m.b))} (${cm(q.b)}).`}${overNote(M, m)}${U.at && inSeams(M, ...U.at).length > 1 ? ' Tap the edge again for its other seam.' : ''}</p></div>`; }
  if (!U.a.length) return curDesign().auto ? `<p class="hint">${M.S.length ? 'These seams were made automatically, and they follow when you change or add pieces.' : 'Seams are made automatically as soon as edges match. Nothing matches clearly yet.'} Tap two edges to make a seam yourself, or a numbered edge to change it or to sew over it again. After that the seams stay as you leave them.</p>` : `<div class="selbar"><button data-act="fauto">Make seams automatically</button><p>Seams that already fit stay. Or tap an edge, then the edge it is sewn to. Tap a numbered edge to change that seam, or to sew another seam over it.</p></div>`;
  const box = (k, n) => `<button data-act="fside" data-id="${k}" aria-pressed="${U.side === k}"><span><b>${n}</b> ${U[k].length ? `${esc(sideName(M, U[k]))}, ${cm(sum(U[k]))}` : 'tap an edge'}</span></button>`;
  return `<div class="selbar"><div class="seg two-s" role="group" aria-label="Sides of the seam">${box('a', 'First side:')}${box('b', 'Second side:')}</div><button class="pri" data-act="fsew" ${both ? '' : 'disabled'}>Make this seam</button>${both && balance(M, U) ? '<button data-act="fbal">Group them so they match</button>' : ''}<button data-act="fround">Use the whole outline</button>${U.a.length === 1 && !U.b.length ? '<button data-act="fhalf">Fold this edge in half</button>' : ''}<button data-act="fclear">Cancel</button><p>${both && Math.abs(sum(U.a) - sum(U.b)) > .25 ? `These differ by ${cm(Math.abs(sum(U.a) - sum(U.b)))}. ${balance(M, U) ? 'The same edges match when they are grouped differently.' : 'You can still make the seam.'}` : 'Every next edge you tap joins the second side. To add one to the first side, choose First side before you tap it.'}</p></div>`;
}
function checksHTML(M) {
  const C = fitChecks(M), R = UI.fit.on && Fit.res, n = M.S.length;
  if (R) { if (R.tight.length) C.push({level: 'bad', text: `The cloth is pulled tight in: ${R.tight.join(', ')}.`}); if (R.loose.length) C.push({level: 'bad', text: `There is too much cloth in: ${R.loose.join(', ')}.`}); if (R.gap > .5) C.push({level: 'bad', text: 'Some seams do not close. Check which edges are sewn together.'}); }
  C.sort((a, b) => (a.level !== 'bad') - (b.level !== 'bad'));
  const bad = C.some(c => c.level === 'bad');
  return `${n && !bad ? `<p class="fine"><b>It fits.</b> ${n === 1 ? 'The two sides of the seam match.' : `All ${n} seams match.`}</p>` : ''}${C.length ? `<ul class="chk2">${C.map(c => `<li class="${c.level}"><b>${{bad: 'Problem', note: 'Good to know', open: 'Open'}[c.level]}</b> ${esc(c.text)}${c.seam !== undefined && M.own ? ` <button data-act="fsel" data-id="${c.seam}">Show seam</button>` : ''}${c.fix ? ` <button data-act="ford" data-id="${c.seam}">Put it in the right order</button>` : ''}</li>`).join('')}</ul>` : ''}`;
}
const sizeHTML = () => { const R = Fit.res; return R ? R.parts.map(p => `<span>${R.parts.length > 1 ? esc(p.names.slice(0, 3).join(', ')) + ': ' : ''}<b>${Math.round(p.w)} × ${Math.round(p.h)} × ${Math.round(p.d)} cm</b></span>`).join('') + '<small>Width × height × depth at the widest points, standing open or filled. Real cloth will differ a little.</small>' : '<span>Sewing together…</span>'; };
function fitInner(d) {
  const U = fitState(d), S = SETS(d), M = fitModel(d, U.set), seg = S.length > 1 ? `<div class="seg mini" role="group" aria-label="What to fit">${S.map(([k, n]) => `<button data-act="fset" data-id="${k}" aria-pressed="${k === U.set}">${n}</button>`).join('')}</div>` : '';
  const head = `<div class="head"><h2>Test fit</h2>${seg}</div>`;
  if (!M.P.length) return head + '<p>Draw at least one piece. Then choose here which edges are sewn together, and see it in 3D.</p>';
  if (U.on && !M.S.length) U.on = false;
  if (U.on && Fit.key !== fitKey(d)) Fit.res = null;            // the size and spots belong to an earlier shape
  const over = overSeams(M), row = m => { const q = seamInfo(M, m), on = over.get(m), t = `<i ${M.own ? 'data-grip' : ''} style="background:${seamCol(m.i)}">${m.i + 1}</i><span>${M.own ? esc(m.f ? sideName(M, m.a) + ', folded in half' : `${sideName(M, m.a)} to ${sideName(M, m.b)}`) : esc(m.name)}<small>${q.bad === 'bad' || (m.g && q.diff > .25) ? `${cm(q.a)} to ${cm(q.b)}${m.g ? ', gathered' : ''}` : cm(q.a)}${on ? `, over ${on.map(x => `seam ${x.i + 1}`).join(' and ')}` : ''}</small></span>`; return M.own ? `<li data-seam="${m.i}"><button data-act="fsel" data-id="${m.i}" aria-pressed="${U.sel === m.i}">${t}</button><button data-act="fmv" data-id="${m.i}" data-by="-1" aria-label="Sew seam ${m.i + 1} earlier" ${m.i ? '' : 'disabled'}>↑</button><button data-act="fmv" data-id="${m.i}" data-by="1" aria-label="Sew seam ${m.i + 1} later" ${m.i < M.S.length - 1 ? '' : 'disabled'}>↓</button></li>` : `<span>${t}</span>`; };
  const list = !M.S.length ? '' : M.own ? `<h3>Sewing order</h3><p class="hint">Drag a number, or use the arrows. The order is also used in Steps. The 3D shape is the same in any order.</p><ol class="seams order">${M.S.map(row).join('')}</ol>` : `<div class="seams">${M.S.map(row).join('')}</div>`;
  const stage = U.on ? `<div id="fit3d"></div><div class="tools"><button data-act="fback">Back to flat pieces</button><button data-act="fzoom" data-id="1.2" aria-label="Zoom in">+</button><button data-act="fzoom" data-id=".83" aria-label="Zoom out">−</button><div class="seg" role="group" aria-label="Colours"><button data-act="fspots" data-id="" aria-pressed="${!U.spots}">Fabric</button><button data-act="fspots" data-id="1" aria-pressed="${U.spots}">Problem spots</button></div></div>
      <p class="key" ${U.spots ? '' : 'hidden'}><i style="background:#e0202e"></i>Pulled tight <i style="background:#2b62f0"></i>Too much cloth <i style="background:#cfcfca"></i>Fine</p><div class="size" id="fsize" role="status">${sizeHTML()}</div>`
    : `${flatSVG(d, M)}${M.own ? seamBar(M) : '<p class="hint">Edges with the same number are sewn together.</p>'}<div class="tools"><button class="pri" data-act="fgo" ${M.S.length ? '' : 'disabled'}>Sew together in 3D</button>${M.own ? `<button data-act="faddfold" ${U.fold ? 'disabled' : ''}>Add a fold</button>` : ''}</div>`;
  return `${head}${stage}<div id="fitchecks">${checksHTML(M)}</div>${list}${M.own ? `<div id="folds">${foldsHTML(d, M)}</div>` : ''}${sizesHTML(d, M)}`;
}
/* which size is cut and which is sewn, with the setting that decides it */
function sizesHTML(d, M) {
  return `<div class="sizes"><h3>Sizes used</h3><p class="hint">Solid outline: where you cut. Coloured and dashed edges: where you sew. All lengths here are on the sewing line.</p>${M.P.filter(p => !p.copy && (M.own || p.id === 'Front')).map(p => {
    const s = M.own && d.shapes.find(s => s.id === p.shape), c = bbox(p.cut), q = bbox(ringOf(p.sides)), z = b => `${r1(b.w)} × ${r1(b.h)} cm`;
    return `<div class="szrow" ${s ? `data-shape="${esc(s.id)}"` : ''}><span><b>${esc(s ? s.name : 'Front and back')}</b> Cut ${z(c)}, ${p.thin ? 'too narrow to sew' : `sewn ${z(q)}`}</span>${s ? `<label class="inl">I drew the<select data-s="add"><option value="1">finished size</option><option value="0" ${s.add ? '' : 'selected'}>cutting line</option></select></label><label class="inl">Seam allowance<input type="number" data-s="sa" min="0" max="10" step="any" value="${s.sa}"> cm</label>` : ''}</div>`;
  }).join('')}</div>`;
}
const fitSection = d => `<section class="board fit" id="fit" aria-label="Test fit">${fitInner(d)}</section>`;
const fitDraw = focus => { const b = $('#fit'), d = curDesign(); if (!b || !d) return; b.innerHTML = fitInner(d); fitMount(); if (focus) $(focus, b)?.focus({preventScroll: true}); };
let fitT;
/* seams that follow the pieces by themselves, until the person changes one */
function autoApply(d) {
  if (!(d.auto ?? !d.seams.length) || (UI.fitFor === d.id && UI.fit.a.length)) return false;
  const S = d.shapes.length ? autoSeams(d, true) : [], key = L => JSON.stringify(L); if (key(S) === key(d.seams)) return false;
  d.seams = S; d.auto = true; if (UI.fitFor === d.id) UI.fit.sel = null; Store.set('design:' + d.id, d); return true;
}
let autoT;
function autoLater() { clearTimeout(autoT); autoT = setTimeout(() => { const d = curDesign(); if (!d || !$('#fit')) return; if (ptr) return autoLater(); if (autoApply(d)) { fitDraw(); $('#steps').innerHTML = stepList(d); } if (!!$('#mini3d') !== !!miniHTML(d)) redrawBoard(); else miniMount(); }, 300); }
/* the small 3D window at the top right of the drawing board */
const miniHTML = d => d.shapes.length && d.seams.length ? `<aside class="mini3" aria-label="3D preview">${UI.miniOff ? '' : '<div id="mini3d"></div>'}<div><button data-act="minibig">Open in 3D</button><button data-act="minioff">${UI.miniOff ? 'Show' : 'Hide'}</button></div></aside>` : '';
function miniMount() { const h = $('#mini3d'), d = curDesign(); if (!h || !d) return Mini.stop?.(); if (!Mini.c) fitGL(Mini); h.append(Mini.c); Mini.key !== fitKey(d, 'own') ? fitStart(d, false, Mini) : Mini.paint?.(); }
function fitChanged(d) {                          // a slider moved: the checks follow at once, the 3D shape a moment later
  if (!$('#fit')) return; const U = fitState(d); autoLater();
  if (!U.on) return fitDraw();
  Fit.res = null; const M = fitModel(d, U.set); $('#fitchecks').innerHTML = checksHTML(M); $('#fit .sizes').outerHTML = sizesHTML(d, M); $('#fsize').innerHTML = sizeHTML();
  Fit.stop?.(); clearTimeout(fitT); fitT = setTimeout(() => { if (UI.fit.on && curDesign()?.id === d.id) fitStart(d, false); }, 160);
}
function fitMount() {                             // the canvas itself survives redraws of the page
  const h = $('#fit3d'); if (!h) return Fit.stop?.();
  if (!Fit.c) fitGL(Fit); h.append(Fit.c); Fit.key !== fitKey(curDesign()) ? fitStart(curDesign(), !Fit.key) : Fit.paint?.();
}
const fitKey = (d, set = UI.fit.set) => JSON.stringify([d.id, set, d.p, d.shapes, d.seams, d.folds || [], d.main.cloth, d.lining.cloth, d.type]);
/* ---------- 3D drawing ---------- */
function fitGL(V) {
  const c = V.c = document.createElement('canvas'); c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The sewn shape in 3D. Drag or use the arrow keys to turn it.');
  const init = () => {
    const gl = V.gl = c.getContext('webgl', {antialias: true, alpha: true}); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec3 p,n;attribute vec4 c;uniform mat3 r;uniform vec3 o;uniform vec4 k;varying vec3 N;varying vec4 C;void main(){vec3 q=r*(p-o)*k.x;N=r*n;C=c;float w=1.-q.z*.22;gl_Position=vec4(q.x*k.y,q.y*k.z,-q.z*.4*w,w);}'));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 N;varying vec4 C;void main(){vec3 n=normalize(N);float f=1.;if(!gl_FrontFacing){n=-n;f=.62;}float l=.6+.38*max(0.,dot(n,normalize(vec3(-.35,.6,.75))))+.14*max(0.,dot(n,normalize(vec3(.8,.1,.4))));gl_FragColor=vec4(C.rgb*mix(l*f,1.,C.a),1.);}'));
    gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [['p', 3, 0], ['n', 3, 12], ['c', 4, 24]].forEach(([k, n, o]) => { const l = gl.getAttribLocation(P, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    V.u = Object.fromEntries(['r', 'o', 'k'].map(k => [k, gl.getUniformLocation(P, k)])); gl.enable(gl.DEPTH_TEST);
  };
  init(); c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', () => { init(); V.paint?.(); });
  const on = new Map(); let pinch = 0;
  const turn = (dx, dy) => { V.yaw += dx; V.pitch = Math.max(-1.5, Math.min(1.5, V.pitch + dy)); V.paint?.(); };
  c.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); pinch = 0; });
  c.addEventListener('pointermove', e => {
    const a = on.get(e.pointerId); if (!a) return; on.set(e.pointerId, [e.clientX, e.clientY]);
    if (on.size === 2) { const [p, q] = [...on.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) fitZoom(l / pinch, V); pinch = l; } else if (on.size === 1) turn((e.clientX - a[0]) * .01, (e.clientY - a[1]) * .01);
  });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { on.delete(e.pointerId); pinch = 0; });
  c.addEventListener('keydown', e => { const k = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15]}[e.key]; if (k) { e.preventDefault(); turn(...k); } });
  new ResizeObserver(() => V.paint?.()).observe(c);
}
const fitZoom = (f, V = Fit) => { V.zoom = Math.max(.5, Math.min(4, V.zoom * f)); V.paint?.(); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* a spot on a flat piece, as a mix of three mesh points, so that things drawn on the cloth move with it */
function pinOn(G, pi, x, y) {
  let best = null, bd = 1e9;
  for (const t of G.tris) {
    if (G.piece[t[0]] !== pi) continue; const [a, b, c] = t, d = (G.fx[b] - G.fx[a]) * (G.fy[c] - G.fy[a]) - (G.fx[c] - G.fx[a]) * (G.fy[b] - G.fy[a]);
    const v = ((x - G.fx[a]) * (G.fy[c] - G.fy[a]) - (G.fx[c] - G.fx[a]) * (y - G.fy[a])) / d, w = ((G.fx[b] - G.fx[a]) * (y - G.fy[a]) - (x - G.fx[a]) * (G.fy[b] - G.fy[a])) / d, out = Math.max(-v, -w, v + w - 1, 0);
    if (out < bd) { bd = out; best = [[a, 1 - v - w], [b, v], [c, w]]; if (!out) break; }
  }
  return best;
}
function fitStart(d, fly, V = Fit) {
  const mini = V === Mini, set = mini ? 'own' : UI.fit.set;
  V.stop?.(); clearTimeout(fitT); V.key = fitKey(d, set); V.res = null; const run = ++V.run, M = fitModel(d, set), G = fitMesh(M, mini ? 420 : 850), slow = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const size = () => { if (mini) return; const s = $('#fsize'); if (s) s.innerHTML = sizeHTML(); };
  if (!G) { V.paint = null; const gl = V.gl; gl?.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const s = !mini && $('#fsize'); if (s) s.textContent = 'No seam can be closed yet. See the problems below.'; return; }
  const X = fitPlace(G), sim = clothSim(G, X, f => CLOTHFEEL[d[f].cloth]), L = fitFlat(M), from = new Float64Array(G.N * 3), to = Float64Array.from(sim.x), mid = [0, 1, 2].map(k => { let s = 0; for (let i = 0; i < G.N; i++) s += to[i * 3 + k] / G.N; return s; });
  const box = new Map(G.info.map(q => { const b = bbox(ringOf(M.P[q.pi].sides)); return [q.pi, {t: q.turn, c: b.x * 2 + b.w}]; }));
  for (let i = 0; i < G.N; i++) { const a = L.at[G.piece[i]], b = box.get(G.piece[i]); from[i * 3] = (b.t < 0 ? b.c - G.fx[i] : G.fx[i]) + a[0] - L.w / 2 + mid[0]; from[i * 3 + 1] = L.h / 2 - G.fy[i] - a[1] + mid[1]; from[i * 3 + 2] = mid[2]; }
  const pins = {hand: [], pocket: null}, top = M.handles;
  if (top) for (const pi of [0, 1]) pins.hand.push([-1, 1].map(s => [pinOn(G, pi, top.mid + s * top.at, top.top + .2), pinOn(G, pi, top.mid + s * top.at, top.top + 4)]));
  if (M.pocket) { const q = M.pocket, n = 9; pins.pocket = Array.from({length: n + 1}, (_, r) => Array.from({length: n + 1}, (_, c) => pinOn(G, 0, q.x + q.w * c / n, q.y + q.h * r / n))); }
  let x = sim.x, cam = null;
  V.paint = () => { if (run === V.run) cam = fitPaint(curDesign() || d, G, x, pins, cam, V); };
  let t0 = 0, raf = 0, last = 0; const shown = new Float64Array(G.N * 3);
  V.stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const finish = () => {
    V.res = fitResult(G, sim.x); if (mini) return V.paint(); if (V.res.tight.length || V.res.loose.length) UI.fit.spots = true;
    size(); const c = $('#fitchecks'); if (c) c.innerHTML = checksHTML(M); fitSpotsUI(); V.paint();
  };
  const tick = t => {
    t0 ||= t; const f = fly && !slow ? Math.min(1, (t - t0) / 1100) : 1;
    if (f < 1) { const e = f * f * (3 - 2 * f); for (let i = 0; i < x.length; i++) shown[i] = from[i] + (to[i] - from[i]) * e; x = shown; V.paint(); raf = requestAnimationFrame(tick); return; }
    x = sim.x; const s = performance.now(); let n = 0; while (!sim.done && (performance.now() - s < 13) && n++ < 6) sim.step();
    if (!slow || sim.done) V.paint();
    sim.done ? finish() : raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
function fitSpotsUI() { const on = UI.fit.spots; $$('#fit [data-act=fspots]').forEach(b => b.setAttribute('aria-pressed', String(!!b.dataset.id === on))); const k = $('#fit .key'); if (k) k.hidden = !on; }
function fitPaint(d, G, x, pins, cam, V = Fit) {
  const gl = V.gl, c = V.c, M = G.M; if (!gl) { const s = V === Fit && $('#fsize'); if (s) s.textContent = 'This browser cannot show 3D. The checks below still work.'; return cam; }
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr); if (!W) return cam; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const at = i => [x[i * 3], x[i * 3 + 1], x[i * 3 + 2]], X = Array.from({length: G.N}, (_, i) => at(i)), N = normalsOf(G, X), out = [], R = V === Fit && UI.fit.spots && V.res;
  const put = (p, n, q, a = 0) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], q[0], q[1], q[2], a), cloth3 = {main: rgb(d.main.color), lining: rgb(d.lining.color)};
  const tone = i => { const q = cloth3[M.P[G.piece[i]].fab]; if (!R) return q; const g = [.81, .81, .79], p = Math.min(1, Math.max(0, (R.pull[i] - .015) / .045)), l = Math.min(1, Math.max(0, (R.room[i] - .015) / .045)), [k, to] = p >= l ? [p, [.9, .08, .14]] : [l, [.1, .34, .95]]; return g.map((v, j) => v + (to[j] - v) * k); };
  const col = X.map((_, i) => tone(i));
  const sharp = new Set(G.creases.filter(c => c.q.dir ? c.q.deg > 25 : true).flatMap(c => [c.u, c.v]));   // no smooth shading across a fold
  for (const t of G.tris) { const n = sharp.size && t.some(i => sharp.has(i)) ? V3.unit(V3.x(V3.sub(X[t[1]], X[t[0]]), V3.sub(X[t[2]], X[t[0]]))) : null; for (const i of t) put(X[i], n && sharp.has(i) ? n : N[i], col[i]); }
  const quad = (a, b, q, r, n, m, k, s) => { put(a, n, k, s); put(b, n, k, s); put(r, m, k, s); put(b, n, k, s); put(q, m, k, s); put(r, m, k, s); };
  const ribbon = (P, Nn, w, k, s, lift) => { for (let i = 1; i < P.length; i++) { const t = V3.sub(P[i], P[i - 1]); if (Math.hypot(...t) < 1e-4) continue; const S = [i - 1, i].map(j => { const side = V3.unit(V3.x(Nn[j], V3.sub(P[Math.min(P.length - 1, j + 1)], P[Math.max(0, j - 1)]))); return [V3.add(V3.add(P[j], side, w / 2), Nn[j], lift), V3.add(V3.add(P[j], side, -w / 2), Nn[j], lift)]; }); quad(S[0][0], S[0][1], S[1][1], S[1][0], Nn[i - 1], Nn[i], k, s); } };
  const unit = Math.sqrt(M.P.reduce((t, p) => t + p.area, 0)) * .006 + .05;
  const overS = overSeams(M);
  for (const {m, A, B} of G.lines) {
    const up = overS.has(m) ? 1 : 0;
    const bad = seamInfo(M, m).bad === 'bad', half = m.f ? A.slice(0, (A.length >> 1) + 1) : A, other = m.f ? B.slice(0, half.length) : B;
    for (const [E] of [[half], [other]]) { const P = E.map(v => X[v[0]]), Q = E.map((v, i) => V3.unit(V3.add(V3.mean(v.map(a => N[a])), V3.mean(other[i].map(a => N[a])), .6))); ribbon(P, Q, unit * (bad ? 3 : up ? .8 : 1.5), bad ? [.9, .08, .14] : rgb(m.zip ? '#2b2b2f' : seamCol(m.i)), .75, unit * (bad ? .7 : .5 + up * .5)); if (m.zip) { ribbon(P, Q, 1.1, [.17, .17, .18], .2, .12); ribbon(P, Q, .3, [.85, .85, .86], .5, .2); } }
  }
  for (const c of G.creases) ribbon([X[c.u], X[c.v]], [N[c.u], N[c.v]], unit * .7, [1, 1, 1], .9, unit * .5);
  const pin = (P, V) => P.reduce((t, [i, w]) => V3.add(t, V[i], w), [0, 0, 0]);
  for (const H2 of pins.hand) {
    const h = M.handles, [a, b] = H2.map(q => pin(q[0], X)), dn = H2.map(q => pin(q[1], X)), up = V3.unit(V3.add(V3.unit(V3.sub(a, dn[0])), V3.unit(V3.sub(b, dn[1])))), ab = V3.sub(b, a), l = Math.hypot(...ab), e = V3.unit(ab), n = V3.unit(V3.x(e, up));
    let lo = 0, hi = h.hl; const arc = r => { let s = 0, p = [-l / 2, 0]; for (let i = 1; i <= 40; i++) { const t = Math.PI * i / 40, q = [-Math.cos(t) * l / 2, r * Math.sin(t)]; s += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return s; };
    for (let i = 0; i < 22; i++) { const r = (lo + hi) / 2; arc(r) > h.hl ? hi = r : lo = r; }
    const P = [], Nn = [], Mi = V3.mean([a, b]); for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40; P.push(V3.add(V3.add(Mi, e, -Math.cos(t) * l / 2), up, lo * Math.sin(t))); Nn.push(n); } ribbon(P, Nn, h.hw, R ? [.7, .7, .68] : cloth3.main.map(v => v * .86), 0, 0);
  }
  if (pins.pocket) { const s = M.pocket.inside ? -1 : 1, P = pins.pocket.map(r => r.map(q => { const n = V3.unit(pin(q, N)).map(v => v * s); return [V3.add(pin(q, X), n, .35 + unit * .6), n]; })), k = R ? [.72, .72, .7] : cloth3[M.P[0].fab].map(v => Math.min(1, v * 1.12 + .05)); for (let r = 1; r < P.length; r++) for (let q = 1; q < P.length; q++) { const [a, b, e, f] = [P[r - 1][q - 1], P[r][q - 1], P[r][q], P[r - 1][q]]; s > 0 ? quad(a[0], b[0], e[0], f[0], a[1], e[1], k, 0) : quad(a[0], f[0], e[0], b[0], a[1], e[1], k, 0); } const rim = [...P[0], ...P.slice(1).map(r => r.at(-1)), ...P.at(-1).slice(0, -1).reverse(), ...P.slice(0, -1).reverse().map(r => r[0])]; ribbon(rim.map(p => p[0]), rim.map(p => p[1]), unit * 1.1, [1, 1, 1], .8, unit * .3); }
  // camera: keep the whole shape in view, and follow it calmly while it moves
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < out.length; i += 10) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], out[i + k]); hi[k] = Math.max(hi[k], out[i + k]); }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), rad = Math.hypot(...hi.map((v, k) => v - lo[k])) / 2, f = cam ? .2 : 1; cam ||= {o: mid, r: rad}; const o = V.res ? mid : V3.add(cam.o, V3.sub(mid, cam.o), f), r = V.res ? rad : cam.r + (rad - cam.r) * f;
  const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch), asp = W / H;
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
  gl.uniformMatrix3fv(V.u.r, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]); gl.uniform3fv(V.u.o, o); gl.uniform4f(V.u.k, 1 / r, V.zoom * (asp > 1 ? 1 / asp : 1), V.zoom * (asp > 1 ? 1 : asp), 0); gl.drawArrays(gl.TRIANGLES, 0, out.length / 10);
  return {o, r};
}
/* ---------- actions ---------- */
const fitM = () => fitModel(curDesign(), UI.fit.set), refs = (M, L) => L.map(e => [`${M.P[e.pi].id}/${M.P[e.pi].sides[e.si].key}`, e.dir]);
const seamEdit = (fn, auto = false) => { const d = curDesign(); userEdit(); UI.lastChange = 0; change(d, d => { d.auto = auto; fn(d); }); UI.lastChange = 0; };
const clearPick = () => Object.assign(UI.fit, {a: [], b: [], side: 'a', sel: null, at: null, fold: null});
function moveSeam(from, to) {                     // seams keep following the pieces; only the order is now the person's
  const d = curDesign(), n = d.seams.length; to = Math.max(0, Math.min(n - 1, to)); if (to === from) return;
  const s = UI.fit.sel, at = UI.fit.at; seamEdit(d => { d.seams.splice(to, 0, d.seams.splice(from, 1)[0]); d.ordered = true; }, d.auto);
  if (s !== null) { UI.fit.sel = s === from ? to : s > from && s <= to ? s - 1 : s < from && s >= to ? s + 1 : s; UI.fit.at = at; } fitDraw();
}
/* where on the outline was tapped: the nearest corner or middle of an edge when one is close, otherwise every half cm. Looks at all edges of the piece, because short edges lie under each other's tap area. */
function placeAt(M, pi, si, e) {
  if (!e.clientX && !e.clientY) return {pi, si, t: .5};
  const m = $('#fit .flat').getScreenCTM(), o = fitFlat(M).at[pi], q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), x = q.x - o[0], y = q.y - o[1], S = M.P[pi].sides, off = (si, t) => { const [a, b] = foldEnd(M.P[pi], {si, t}); return Math.hypot(a - x, b - y); };
  const stops = S.flatMap((z, si) => z.len < .05 ? [] : [0, .5, 1].map(t => ({pi, si, t, d: off(si, t)}))).sort((a, b) => a.d - b.d); if (stops[0].d < 14 / m.a) return {pi, si: stops[0].si, t: stops[0].t};
  let best = {d: 1e9}; S.forEach((z, si) => { for (let c = 0; c <= z.len; c += .5) { const d = off(si, c / z.len); if (d < best.d) best = {d, t: c / z.len, si}; } }); return {pi, si: best.si, t: best.t};
}
function tapFold(pi, si, e) {
  const M = fitM(), F = UI.fit.fold, b = placeAt(M, pi, si, e), a = F.a; if (!a) { F.a = b; return fitDraw(); }
  if (a.pi !== pi) return toast(`A fold stays in one piece. Tap the outline of ${M.P[a.pi].name}.`);
  if (!foldFits(M.P[pi], a, b)) return toast('That line runs along the edge or outside the piece. Tap another place.');
  const p = M.P[pi], at = e => [p.sides[e.si].key, r2(e.t * 1000) / 1000]; clearPick(); seamEdit(d => { d.folds = [...(d.folds || []), {s: p.shape, a: at(a), b: at(b), dir: 1, deg: 90}]; }, curDesign().auto); fitDraw(); toast('Fold made. Set its direction and angle below.', () => A.undo());
}
function tapEdge(pi, si, e = {}) {
  if (UI.fit.fold) return tapFold(pi, si, e);
  const U = UI.fit, M = fitM(), Z = inSeams(M, pi, si), had = ['a', 'b'].find(k => U[k].some(e => e.pi === pi && e.si === si));
  if (Z.length && !U.a.length) { const i = Z.findIndex(m => m.i === U.sel); U.sel = Z[(i + 1) % Z.length].i; U.at = [pi, si]; }   // again: the next seam on this edge
  else if (had) { U[had] = U[had].filter(e => e.pi !== pi || e.si !== si); if (!U.a.length) { U.a = U.b; U.b = []; } U.side = U.a.length && had === 'b' ? 'b' : U.a.length ? 'b' : 'a'; }
  else { U.sel = null; U[U.side].push({pi, si}); if (U.side === 'a' && U.a.length === 1 && !U.b.length) U.side = 'b'; }
  fitDraw(`[data-fe="${pi}.${si}"]`);
}
Object.assign(A, {
  fitgo: () => $('#fit').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start'}),
  faddfold: () => { clearPick(); UI.fit.fold = {a: null}; fitDraw('[data-act=fclear]'); $('#fit .flat')?.scrollIntoView({block: 'nearest'}); },
  fdelfold: b => { const i = +b.dataset.id; seamEdit(d => d.folds.splice(i, 1), curDesign().auto); fitDraw(); toast('Fold removed.', () => A.undo()); },
  ford: b => { const M = fitM(), i = +b.dataset.id, m = betterOrder(M, M.S.find(m => m.i === i)); if (!m) return; clearPick(); seamEdit(d => { Object.assign(d.seams[i], {a: refs(M, m.a), b: refs(M, m.b)}); }); fitDraw(); toast(`Seam ${i + 1} is in the right order now.`, () => A.undo()); },
  fauto: () => {
    const d = curDesign(), key = L => JSON.stringify(L.map(m => [...m.a, ...m.b].map(e => e[0]).sort().join()).sort()), S = autoSeams(d), had = new Set(d.seams.map(m => JSON.stringify(m))), n = S.filter(m => !had.has(JSON.stringify(m))).length, same = key(S) === key(autoSeams(d, true));
    clearPick(); if (!n) return toast(d.seams.length ? 'No other edges clearly belong together.' : 'No edges clearly belong together yet.'); seamEdit(d => { d.seams = S; }, same); fitDraw(); toast(`${n} seam${n > 1 ? 's' : ''} made automatically.`, () => A.undo());
  },
  fbal: () => { const b = balance(fitM(), UI.fit); if (b) Object.assign(UI.fit, b); fitDraw('[data-act=fsew]'); },
  minibig: () => { const s = curDesign(); fitState(s); if (UI.fit.set !== 'own') UI.fit = {...F0(), set: 'own'}; A.fgo(); A.fitgo(); },
  minioff: () => { UI.miniOff = !UI.miniOff; redrawBoard(); },
  fset: b => { const on = UI.fit.on; UI.fit = {...F0(), set: b.dataset.id, on}; Fit.key = null; fitDraw(`[data-act=fset][data-id="${b.dataset.id}"]`); },
  fgo: () => { clearPick(); UI.fit.on = true; UI.fit.spots = false; Fit.key = null; fitDraw('canvas'); },
  fback: () => { UI.fit.on = false; fitDraw('[data-act=fgo]'); },
  fzoom: b => fitZoom(+b.dataset.id),
  fspots: b => { UI.fit.spots = !!b.dataset.id; fitSpotsUI(); Fit.paint?.(); },
  fside: b => { UI.fit.side = b.dataset.id; fitDraw(`[data-act=fside][data-id=${b.dataset.id}]`); },
  fclear: () => { clearPick(); fitDraw(); },
  fmv: b => { const i = +b.dataset.id, by = +b.dataset.by; moveSeam(i, i + by); const all = $$(`#fit .order [data-seam="${i + by}"] [data-act=fmv]`); (all.find(x => +x.dataset.by === by && !x.disabled) || all.find(x => !x.disabled))?.focus({preventScroll: true}); },
  fmove: b => { moveSeam(UI.fit.sel, UI.fit.sel + +b.dataset.id); $(`#fit .selbar [data-act=fmove][data-id="${b.dataset.id}"]:not([disabled])`)?.focus({preventScroll: true}); },
  fagain: () => { const [pi, si] = UI.fit.at; clearPick(); Object.assign(UI.fit, {a: [{pi, si}], side: 'b'}); fitDraw('[data-act=fside][data-id=b]'); },
  fsel: b => { const on = UI.fit.on; clearPick(); UI.fit.on = false; UI.fit.sel = +b.dataset.id; fitDraw(`#fit .selbar button:not([disabled])`); if (on) A.fitgo(); },
  fround: () => {
    const U = UI.fit, M = fitM(), k = U[U.side].length ? U.side : 'a', e = U[k].at(-1), free = M.P[e.pi].sides.map((z, si) => ({pi: e.pi, si, z})).filter(x => x.z.len >= .05), o = k === 'a' ? 'b' : 'a';
    if (free.some(x => U[o].some(y => y.pi === x.pi && y.si === x.si))) return toast('Part of this outline is already on the other side of this seam.');
    const i = free.findIndex(x => x.si === e.si); U[k] = [...U[k].filter(x => x.pi !== e.pi), ...[...free.slice(i), ...free.slice(0, i)].map(({pi, si}) => ({pi, si}))]; if (!U[o].length) U.side = o; fitDraw();
  },
  fhalf: () => { const M = fitM(), a = refs(M, UI.fit.a.map(e => ({...e, dir: 1}))); clearPick(); seamEdit(d => d.seams.push({a, b: [], f: true, g: false})); },
  fsew: () => { const M = fitM(), m = makeSeam(M, UI.fit.a, UI.fit.b), id = seamId({a: refs(M, m.a), b: refs(M, m.b)}), same = curDesign().seams.findIndex(x => seamId(x) === id); if (same >= 0) return toast(`These edges are already sewn together in seam ${same + 1}.`); clearPick(); seamEdit(d => d.seams.push({a: refs(M, m.a), b: refs(M, m.b), g: false, f: false})); toast('Seam made.', () => A.undo()); },
  fswap: () => { const i = UI.fit.sel; seamEdit(d => { d.seams[i].b = [...d.seams[i].b].reverse().map(([r, k]) => [r, -k]); }); },
  fdel: () => { const i = UI.fit.sel; clearPick(); seamEdit(d => d.seams.splice(i, 1)); toast('Seam removed.', () => A.undo()); },
});
/* drag a seam to another place in the order */
let drag = null;
document.addEventListener('pointerdown', e => { const g = e.target.closest?.('[data-grip]'); if (!g || e.button) return; const li = g.closest('li'); drag = {id: e.pointerId, li, from: +li.dataset.seam, to: +li.dataset.seam, y: e.clientY}; g.setPointerCapture(e.pointerId); });
document.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; const dy = e.clientY - drag.y; if (!drag.on && Math.abs(dy) < 5) return; drag.on = true;
  drag.li.classList.add('held'); drag.li.style.transform = `translateY(${dy}px)`; const L = $$('#fit .order li'); drag.to = L.filter(x => x !== drag.li && e.clientY > x.getBoundingClientRect().top + x.offsetHeight / 2).length;
  L.forEach(x => { const o = x === drag.li ? -1 : +x.dataset.seam - (+x.dataset.seam > drag.from ? 1 : 0); x.classList.toggle('before', o === drag.to); x.classList.toggle('after', o === drag.to - 1 && drag.to === L.length - 1); });
});
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, e => { if (!drag || drag.id !== e.pointerId) return; const g = drag; drag = null; if (!g.on) return; const stop = x => { x.stopPropagation(); x.preventDefault(); }; addEventListener('click', stop, true); setTimeout(() => { removeEventListener('click', stop, true); if (k === 'pointerup' && g.to !== g.from) moveSeam(g.from, g.to); else fitDraw(); }, 0); });
document.addEventListener('click', e => { const h = e.target.closest?.('[data-fe]'); if (h) tapEdge(...h.dataset.fe.split('.').map(Number), e); });
document.addEventListener('keydown', e => { const h = e.target.closest?.('[data-fe]'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapEdge(...h.dataset.fe.split('.').map(Number)); } });
document.addEventListener('input', e => { if (e.target.dataset?.k === 'deg') e.target.nextElementSibling.textContent = e.target.value + '°'; });
document.addEventListener('change', e => {
  const {fold, k} = e.target.dataset || {}; if (fold === undefined) return; const i = +fold, v = +e.target.value, M = fitM(), f = M.folds.find(f => f.i === i); if (!f || !isFinite(v)) return;
  seamEdit(d => { const q = d.folds[i]; if (k === 'dir' || k === 'deg') q[k] = v; else q[k] = [q[k][0], Math.max(0, Math.min(1, v / (M.P[f.pi].sides[f[k].si].len || 1)))]; }, curDesign().auto);
  const box = $('#folds'); if (box && UI.fit.on) box.innerHTML = foldsHTML(curDesign(), fitM()); $(`#folds [data-fold="${i}"][data-k="${k}"]`)?.focus({preventScroll: true});
});
document.addEventListener('change', e => { if (e.target.id === 'fgather') { const i = UI.fit.sel, g = e.target.checked; seamEdit(d => { d.seams[i].g = g; }); } });
