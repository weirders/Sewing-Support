/* The drawing board: draw a piece, select points and edges, drag them */
const MIRR = [['', 'None'], ['x', 'Left–right'], ['y', 'Top–bottom'], ['xy', 'Both']];
const curShape = d => d.shapes.find(s => s.id === UI.shape) || d.shapes[0];
const fine = () => innerWidth < 700 ? 2.6 : 1.5;     // letter height of the sizes, in hundredths of the drawing's width
const pathD = P => 'M' + P.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L');
const gridDefs = (x, y, w, h) => `<defs><pattern id="gb" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M1 0V10M2 0V10M3 0V10M4 0V10M5 0V10M6 0V10M7 0V10M8 0V10M9 0V10M0 1H10M0 2H10M0 3H10M0 4H10M0 5H10M0 6H10M0 7H10M0 8H10M0 9H10" class="g1"/><path d="M0 0H10M0 0V10" class="g2"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gb)"/>`;
const folds = (m, x, y, w, h) => (m.includes('x') ? `<path class="fold" d="M0 ${y}V${y + h}"/>` : '') + (m.includes('y') ? `<path class="fold" d="M${x} 0H${x + w}"/>` : '');
/* What the board shows: the whole board, or the part that is zoomed in on. UI.cam = {k: times bigger, x, y: middle} */
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function baseView() {
  const D = UI.draw;
  if (D) { const w = D.zoom, h = w * .72; return {x: D.mirror.includes('x') ? -w / 2 : -2, y: D.mirror.includes('y') ? -h / 2 : -2, w, h}; }
  const V = UI.view || bbox(shapeGeom(curShape(curDesign())).cut), pad = Math.max(V.w, V.h) * .13 + 2;
  return {x: V.x - pad, y: V.y - pad, w: V.w + pad * 2, h: V.h + pad * 2};
}
function camView() {
  const b = baseView(), c = UI.cam; if (!c) return {...b, k: 1, b};
  const k = clampN(c.k, 1, maxZoom(b)), w = b.w / k, h = b.h / k;
  return {x: clampN(c.x - w / 2, b.x, b.x + b.w - w), y: clampN(c.y - h / 2, b.y, b.y + b.h - h), w, h, k, b};
}
const maxZoom = b => Math.max(1, Math.max(b.w, b.h) / 5);
const snapStep = () => UI.snap || (w => w > 40 ? 1 : w > 14 ? .5 : .1)(camView().w);
const cmText = v => v < .5 ? '1 mm' : v + ' cm';
const fineGrid = v => v.w > 26 ? '' : `<defs><pattern id="gm" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M.1 0V1M.2 0V1M.3 0V1M.4 0V1M.5 0V1M.6 0V1M.7 0V1M.8 0V1M.9 0V1M0 .1H1M0 .2H1M0 .3H1M0 .4H1M0 .5H1M0 .6H1M0 .7H1M0 .8H1M0 .9H1" class="g0"/></pattern></defs><rect x="${v.b.x}" y="${v.b.y}" width="${v.b.w}" height="${v.b.h}" fill="url(#gm)"/>`;
const zoomTools = () => { const v = camView(), z = v.k > 1.01; return `<div class="tools zoomt"><span>Zoom</span><button data-act="zoomout" aria-label="Zoom out" ${z ? '' : 'disabled'}>−</button><output id="zoomv">${Math.round(v.k * 100)}%</output><button data-act="zoomin" aria-label="Zoom in">+</button><button data-act="zoomall" ${z ? '' : 'disabled'}>Show all</button>${UI.draw ? `<button data-act="zoommove" aria-pressed="${!!UI.pan}" ${z ? '' : 'disabled'}>Move the view</button>` : ''}
      <label class="inl">Snap<select id="dsnap">${[[0, `Auto (${cmText(UI.snap ? (s => { const o = UI.snap; UI.snap = 0; const r = snapStep(); UI.snap = o; return r; })() : snapStep())})`], [1, '1 cm'], [.5, '0.5 cm'], [.1, '1 mm']].map(([v, t]) => `<option value="${v}" ${v === UI.snap ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>`; };
function drawInner() {                            // redrawn while the pointer moves
  const D = UI.draw, u = camView().w / 100, P = D.pts, live = D.raw ? D.raw.map(p => [p.x, p.y]) : [], line = P.length ? strokePath(P) : [];
  const all = [...line, ...(live.length ? live : D.hover && P.length ? [[D.hover.x, D.hover.y]] : [])];
  const one = all.length ? `<path d="${pathD(all)}" class="ink"/>` : '', m = D.mirror;
  const gh = (a, b) => `<g transform="scale(${a} ${b})" opacity=".55">${one}</g>`;
  const L = D.hover && P.length && !D.raw ? Math.hypot(D.hover.x - P.at(-1).x, D.hover.y - P.at(-1).y) : 0;
  return one + (m.includes('x') ? gh(-1, 1) : '') + (m.includes('y') ? gh(1, -1) : '') + (m === 'xy' ? gh(-1, -1) : '')
    + P.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="${u * (i ? .8 : 1.2)}" class="pt${i ? '' : ' first'}"/>`).join('')
    + (D.hover ? `<circle cx="${D.hover.x}" cy="${D.hover.y}" r="${u * .6}" class="hov"/>` : '')
    + (L > .2 ? `<text x="${(D.hover.x + P.at(-1).x) / 2 + u}" y="${(D.hover.y + P.at(-1).y) / 2 - u}" font-size="${u * 2.8}" class="len">${r1(L)} cm</text>` : '');
}
function board(d) {
  const D = UI.draw, seg = (cur, act) => `<div class="seg mini" role="group" aria-label="Mirror"><span>Mirror</span>${MIRR.map(([k, n]) => `<button data-act="${act}" data-id="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
  if (D) {
    const v = camView(), {x, y, w, h} = v.b, n = D.pts.length;
    const hint = D.mirror ? `Draw one ${D.mirror === 'xy' ? 'quarter' : 'half'}. The other side follows. Start and end near the dashed fold line, or leave a gap there for a straight edge.` : 'Tap to place corners, or hold and draw a line freehand. Tap the first point to close the shape.';
    return `<section class="board">${miniHTML(d)}<h2>Draw a piece</h2>${seg(D.mirror, 'dmirror')}<p class="hint">${hint}</p>
      <svg id="canvas" style="--z:${v.w / 60};--g:${1 / v.k}" class="drawing${v.k > 1.01 ? ' zoomed' : ''}${UI.pan ? ' pan' : ''}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="img" aria-label="Drawing board">${gridDefs(x, y, w, h)}${fineGrid(v)}${folds(D.mirror, x, y, w, h)}<g id="ink">${drawInner()}</g></svg>${zoomTools()}
      <label class="bsize">Board width<input type="range" id="dzoom" min="10" max="300" step="5" value="${D.zoom}"><output id="dzoomv">${D.zoom} cm</output></label><p class="hint">Zoom in to place a point precisely: pinch with two fingers, or hold Ctrl and scroll. Snapping gets finer as you zoom in.</p>
      <div class="tools"><button class="pri" data-act="dfinish" ${n ? '' : 'disabled'}>Finish shape</button><button data-act="dback" ${n ? '' : 'disabled'}>Undo last</button><button data-act="dcancel">Cancel</button></div></section>`;
  }
  const add = `<div class="tools"><button class="pri" data-act="dstart">Draw a piece</button><button data-act="dquick" data-id="rect">Rectangle</button><button data-act="dquick" data-id="circle">Circle</button><button data-act="dquick" data-id="round">Rounded rectangle</button><button data-act="pdf" data-id="here">From a PDF</button></div>`;
  const s = curShape(d);
  if (!s) return `<section class="board"><h2>Draw your own pieces</h2><p>Draw a shape and every size in it becomes a slider.</p>${add}</section>`;
  const g = shapeGeom(s), V = UI.view || bbox(g.cut), v = camView(), {x, y, w, h} = v.b, u = Math.max(v.w, v.h * 1.4) / 100;
  const src = source(s), hot = UI.hot, cx = V.x + V.w / 2, cy = V.y + V.h / 2, f = u * fine(), G = shapeSides(s), sg = Math.sign(area(ringOf(G.sides))) || 1;
  const sel = UI.sel || {}, sp = s.pts[sel.pt], se = sel.edge !== undefined && (g.edges.find(e => e.k === sel.edge));
  const dots = src.map(p => [p.x - u, p.y - u, u * 2, u * 2]), R0 = f * .8, tags = g.edges.filter((e, i) => edgeLens(s)[edgeKey(s, e.k)] && g.edges.findIndex(z => z.k === e.k) === i && plen(e.pts) > R0 * 2 + u * 2.5).map(e => { const [X, Y] = along(e.pts, .5), key = edgeKey(s, e.k); return {k: e.k, X, Y, text: edgeTag(s, e.k), on: sel.edge === e.k || hot === 'e:' + key, B: [X - R0, Y - R0, R0 * 2, R0 * 2]}; });
  const two = s.sa > 0 && !g.thin, real = (z, k) => plen(z[k]) >= .05, nums = [...G.sides.filter(z => two && real(z, 'pts')).map(z => ({pts: z.pts, text: String(r1(plen(z.pts)))})), ...G.sides.filter(z => real(z, 'cut')).map(z => ({pts: z.cut, text: String(r1(plen(z.cut))), out: true}))];
  const labels = numbersSVG([false, true].flatMap(out => edgeNumbers(nums.filter(n => !!n.out === out), sg, f, [...tags.map(t => t.B), ...dots, ...(s.mirror.includes('x') ? [[-.3, y, .6, h]] : []), ...(s.mirror.includes('y') ? [[x, -.3, w, .6]] : [])], out ? G.cut : ringOf(G.sides))), f);
  const sb = bbox(ringOf(G.sides)), seNow = se && G.sides.filter(z => z.key.startsWith(sideKey(s, sel.edge) + '.'))[0], big = b => `${r1(b.w)} × ${r1(b.h)} cm`;
  const others = d.shapes.length > 1 ? `<div class="seg mini" role="group" aria-label="Piece">${d.shapes.map(z => `<button data-act="pickshape" data-id="${esc(z.id)}" aria-pressed="${z === s}">${esc(z.name)}</button>`).join('')}</div>` : '';
  const panel = sp ? `<div class="selbar"><b>Corner ${esc(cornerName(s, sel.pt))}</b>${sp.r ? '' : '<button data-act="round">Round this corner</button>'}<button data-act="apart">Move separately</button><button data-act="delpt">Delete point</button><p>${sp.x || sp.y ? 'Drag it to resize. Points that share a slider move with it.' : 'This point is the fixed corner everything is measured from.'}</p></div>`
    : se ? `<div class="selbar"><b>${esc(edgeTitle(s, sel.edge))}</b>${seNow ? (v => v ? `<label class="inl">${two ? 'Sewn length' : 'Length'}<input type="number" min="0.5" max="300" step="any" value="${snap1(v)}" data-ref="e:${s.id}.${edgeKey(s, sel.edge)}"> cm</label>` : '')(edgeLens(s)[edgeKey(s, sel.edge)]) : ''}${s.curves[sel.edge] ? '<button data-act="straight">Make it straight</button>' : '<button data-act="curve">Curve this edge</button>'}<button data-act="addpt">Add a point here</button><p>${seNow ? (two ? `Cut ${r1(plen(seNow.cut))} cm, sewn ${r1(plen(seNow.pts))} cm.` : `${r1(plen(seNow.cut))} cm long.`) : ''}</p></div>`
    : '<p class="hint">Each letter is an edge with its own slider under “Sizes”. Tap an edge or a corner to change it, or drag a corner.</p>';
  return `<section class="board">${miniHTML(d)}<div class="head"><h2>Drawn pieces</h2>${others}</div>${seg(s.mirror, 'smirror')}
    <svg id="canvas" class="${v.k > 1.01 ? 'zoomed' : ''}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" style="--on:${contrast(d[s.fab].color)};--z:${v.w / 60};--g:${1 / v.k}" role="img" aria-label="${esc(s.name)}">${gridDefs(x, y, w, h)}${fineGrid(v)}
      <path d="${pathD(g.cut)}Z" fill="${d[s.fab].color}" class="cut" style="stroke-width:${u * .35}"/>${g.seam ? `<path d="${pathD(g.seam)}Z" class="seamline" style="stroke-width:${u * .25};stroke-dasharray:${u} ${u * .7}"/>` : ''}${folds(s.mirror, x, y, w, h)}
      ${g.edges.map(e => `<path d="${pathD(e.pts)}" class="ed${sel.edge === e.k ? ' on' : ''}${hot && (s.curves[e.k] === hot || hot === 'e:' + edgeKey(s, e.k)) ? ' on' : ''}" style="stroke-width:${u * .7}"/><path d="${pathD(e.pts)}" class="hit" data-edge="${e.k}" style="stroke-width:${u * 5}"/>`).join('')}${(o => `<text x="${o.x}" y="${o.y + o.size * .36}" font-size="${o.size}" text-anchor="middle" class="onpc">${esc(o.text)}</text>`)(nameOn(g.cut, s.name, u * 6))}${labels}
      ${tags.map(t => `<g class="etag${t.on ? ' on' : ''}" data-edge="${t.k}"><circle cx="${t.X}" cy="${t.Y}" r="${R0}"/><text x="${t.X}" y="${t.Y + f * .36}" font-size="${f}" text-anchor="middle">${t.text}</text></g>`).join('')}
      ${src.map((p, i) => { const q = s.pts[i], on = sel.pt === i, h = hot && [q.x, q.y, q.r].includes(hot); return `<g data-pt="${i}" class="hd${on ? ' on' : ''}${h ? ' hot' : ''}"><circle cx="${p.x}" cy="${p.y}" r="${u * 3.6}" fill="transparent"/><circle cx="${p.x}" cy="${p.y}" r="${u}" class="dot" style="stroke-width:${u * .3}"/></g>`; }).join('')}
    </svg>${zoomTools()}<p class="nums">${two ? `<span><b class="cutn">Outside the piece:</b> cut size, ${big(bbox(G.cut))}</span><span><b>Inside the dashed line:</b> sewn size, ${big(sb)}</span>` : g.thin ? 'This piece is too narrow somewhere to sew with this seam allowance. The numbers are cut sizes.' : `Cut size ${big(bbox(G.cut))}. There is no seam allowance, so it is also the sewn size.`}</p>${panel}
    <div class="tools">${s.mirror.includes('x') ? '' : '<button data-act="flip" data-id="x">Flip left–right</button>'}${s.mirror.includes('y') ? '' : '<button data-act="flip" data-id="y">Flip top–bottom</button>'}<button data-act="dupshape">Duplicate piece</button><button data-act="delshape">Delete piece</button></div>
    <p class="hint">Add another piece:</p>${add}</section>`;
}
/* sliders for drawn pieces, shown next to the template sliders: first the edges, then curves and roundings */
const linkBtn = (d, ref, name) => { const L = linkOf(d, ref); return `<button class="lk${L ? ' on' : ''}" data-act="link" data-ref="${ref}" aria-label="Link ${esc(name)}">${L ? `Linked ${d.links.indexOf(L) + 1}` : 'Link'}</button>`; };
function sizeRows(d, s) {
  const row = (ref, name, v, k) => { const [lo, hi] = LIM[k], top = Math.min(hi, Math.max(k === 'c' ? 10 : 20, Math.ceil(Math.abs(v) * 2 / 10) * 10)); return `<div class="num"><input class="pname" value="${esc(name)}" data-pname="${ref}" maxlength="40" aria-label="Slider name">${linkBtn(d, ref, name)}<input type="range" min="${k === 'c' ? -top : lo}" max="${top}" step="${'ce'.includes(k) ? .1 : .5}" value="${v}" data-ref="${ref}" aria-label="${esc(name)}"><input type="number" min="${lo}" max="${hi}" step="any" value="${snap1(v)}" data-ref="${ref}" aria-label="${esc(name)} in cm"><span>cm</span></div>`; };
  const more = (id, title, rows, open) => rows.length ? `<details data-more="${s.id}.${id}" ${open || UI.more?.[s.id + '.' + id] ? 'open' : ''}><summary>${title}</summary>${rows.join('')}</details>` : '';
  const L = edgeLens(s), E = edgeKs(s).map(k => ({k, key: edgeKey(s, k)})).map(e => ({...e, v: L[e.key], ref: `e:${s.id}.${e.key}`})).filter(e => e.v), cut = [...E].sort((a, b) => b.v - a.v)[11]?.v || 0;
  const eRow = e => row(e.ref, edgeTitle(s, e.k), e.v, 'e'), big = E.filter(e => e.v >= cut - .001 || s.en?.[e.key] || linkOf(d, e.ref)), small = E.filter(e => !big.includes(e));
  const P = Object.entries(s.par).map(([id, q]) => ({ref: `q:${s.id}.${id}`, id, q})), place = E.length ? P.filter(p => isPlace(p.q)) : [], pRow = p => row(p.ref, parName(s, p.id), p.q.v, p.q.k);
  return `${E.length ? `<p class="hint">${s.sa && !shapeGeom(s).thin ? 'Sewn length' : 'Length'} of each edge:</p>` : ''}${big.map(eRow).join('')}${more('small', `${small.length} shorter edges`, small.map(eRow))}${P.filter(p => !place.includes(p)).map(pRow).join('')}${more('place', 'Overall size and corner positions', place.map(pRow), place.some(p => linkOf(d, p.ref)))}`;
}
function shapeControls(d) {
  return d.shapes.map(s => `<fieldset class="shp" data-shape="${esc(s.id)}"><legend>Sizes: ${esc(s.name)}</legend>
    ${sizeRows(d, s)}
    <div class="own"><label class="wide">Piece name<input data-s="name" value="${esc(s.name)}" maxlength="40"></label><label>Count<input type="number" data-s="qty" min="1" max="40" value="${s.qty}"></label><label>Fabric<select data-s="fab"><option value="main">Main</option><option value="lining" ${s.fab === 'lining' ? 'selected' : ''}>Lining</option></select></label><label>Seam allowance<input type="number" data-s="sa" min="0" max="10" step="any" value="${s.sa}"></label><label>I drew the<select data-s="add"><option value="1">finished size</option><option value="0" ${s.add ? '' : 'selected'}>cutting line</option></select></label></div>
    ${s.note ? `<p class="note">In the PDF: ${esc(s.note)}</p>` : ''}<label class="chk"><input type="checkbox" data-s="pair" ${s.pair ? 'checked' : ''}>Cut half of them mirrored (left and right)</label></fieldset>`).join('');
}
/* ---------- actions ---------- */
const stopDraw = () => { UI.cam = null; UI.pan = false; UI.draw = null; UI.sel = null; UI.hot = null; UI.view = null; };
const editShape = (fn, msg) => { const d = curDesign(), s = curShape(d), had = d.links.length, sm = d.seams.length; let ok = true; change(d, d => { const i = d.shapes.findIndex(z => z.id === s.id), n = fn(s, d); if (n === null) ok = false; else if (n) d.shapes[i] = n; }, true); const lost = [curDesign().links.length < had && 'links', curDesign().seams.length < sm && 'seams'].filter(Boolean).join(' and '); if (!ok) toast('That does not work for this shape.'); else if (msg || lost) toast((msg || '') + (lost ? ` Some ${lost} of this piece were removed.` : ''), () => A.undo()); };
const freeName = (d, n) => { let x = n, i = 2; while (d.shapes.some(s => s.name === x)) x = `${n} ${i++}`; return x; };
const lastKind = d => d.shapes.length ? {sa: d.shapes.at(-1).sa, add: d.shapes.at(-1).add} : {};   // a new piece is drawn the same way as the one before
const addShape = s => { change(curDesign(), d => { d.shapes.push(s); UI.shape = s.id; }, true); userEdit(); };
const newPar = (s, k, v, name) => { let i = 0; while (s.par['q' + i]) i++; s.par['q' + i] = {k, v: r2(v), name}; return 'q' + i; };
Object.assign(A, {
  zoomin: () => zoomBy(1.6), zoomout: () => zoomBy(1 / 1.6),
  zoomall: () => { UI.cam = null; UI.pan = false; paint(); },
  zoommove: () => { UI.pan = !UI.pan; paint(); },
  dstart: () => { stopDraw(); UI.draw = {mirror: UI.lastMirror || '', pts: [], zoom: UI.zoom || 60}; render(); $('.board:not(.fit)')?.scrollIntoView({block: 'nearest'}); },
  dcancel: () => { stopDraw(); render(); },
  dback: () => { UI.draw.pts.pop(); UI.draw.hover = null; redrawBoard(); },
  dmirror: b => { const D = UI.draw; D.mirror = UI.lastMirror = b.dataset.id; if (D.pts.length) toast('Started again with the new mirror setting.'); D.pts = []; UI.cam = null; UI.pan = false; redrawBoard(); },
  dfinish: () => {
    const d = curDesign(), s = finishDrawing(UI.draw, {id: uid(), name: freeName(d, 'Piece'), sa: d.p.sa ?? 1, ...lastKind(d)});
    if (!s) return toast(UI.draw.mirror ? 'Draw a line that stays away from the fold in at least one place.' : 'A shape needs at least three points.');
    stopDraw(); addShape(s); toast('Every size is now a slider.');
  },
  dquick: b => {
    const d = curDesign(), k = b.dataset.id, keep = {id: uid(), name: freeName(d, {rect: 'Rectangle', circle: 'Circle', round: 'Rounded piece'}[k]), sa: d.p.sa ?? 1, ...lastKind(d)};
    stopDraw();
    let s = k === 'rect' ? fromPoints([{x: 0, y: 0}, {x: 30, y: 0}, {x: 30, y: 20}, {x: 0, y: 20}], '', {}, 1, keep) : k === 'round' ? fromPoints([{x: 15, y: 10, r: 4}], 'xy', {}, 1, keep) : fromPoints([{x: 10, y: 10, r: 10}], 'xy', {}, 1, keep);
    if (k !== 'rect') s.o = -1;
    if (k === 'circle') { const w = s.pts[0].x; delete s.par[s.pts[0].y]; s.pts[0].y = w; s.par[w].name = 'Diameter'; s.par[s.pts[0].r].v = 150; s.par[s.pts[0].r].k = 'r'; s.par[s.pts[0].r].name = 'Rounding'; }
    addShape(s);
  },
  pickshape: b => { stopDraw(); UI.shape = b.dataset.id; redrawBoard(); },
  smirror: b => { UI.sel = null; if (curShape(curDesign()).mirror !== b.dataset.id) editShape((s, d) => { const n = setMirror(s, b.dataset.id); if (n) d.folds = (d.folds || []).filter(f => f.s !== s.id); if (n) d.links = d.links.map(l => ({...l, m: l.m.filter(m => m[0] === 'p' || m.slice(2).split('.')[0] !== s.id)})); if (n) d.seams = d.seams.filter(m => ![...m.a, ...m.b].some(e => e[0].startsWith(s.id + '/'))); return n; }, 'Mirror changed. The sliders were made again.'); },
  flip: b => { UI.sel = null; editShape(s => flipShape(s, b.dataset.id), 'Flipped.'); },
  dupshape: () => { const d = curDesign(), s = JSON.parse(JSON.stringify(curShape(d))); s.id = uid(); s.name = freeName(d, s.name); stopDraw(); addShape(s); },
  delshape: () => { stopDraw(); const n = curShape(curDesign()).name; editShape((s, d) => { d.shapes = d.shapes.filter(z => z.id !== s.id); }, `Deleted “${n}”.`); },
  round: () => editShape(s => { const p = s.pts[UI.sel.pt]; p.r = newPar(s, 'r', 3, `Rounding at ${p.l}`); }),
  apart: () => editShape(s => {
    const p = s.pts[UI.sel.pt];
    for (const [ax, W] of [['x', 'Width'], ['y', 'Height']]) {
      if (!s.mirror.includes(ax) || p[ax]) { if (p[ax] && !s.pts.some(q => q !== p && q[ax] === p[ax])) continue; p[ax] = newPar(s, ax, pval(s, p[ax]), s.mirror.includes(ax) ? `${W} at ${p.l}` : `${p.l} from the ${ax === 'x' ? 'left' : 'top'}`); }
    }
  }, 'This point now has its own sliders.'),
  delpt: () => { const i = UI.sel.pt; UI.sel = null; editShape(s => {
    if (s.pts.length <= (s.mirror === 'xy' ? 1 : s.mirror ? 2 : 3)) return null;
    s.pts.splice(i, 1); const c = {}; for (const k in s.curves) if (/[ab]/.test(k)) c[k] = s.curves[k]; else if (+k < i - 1) c[k] = s.curves[k]; else if (+k > i) c[k - 1] = s.curves[k]; s.curves = c;
  }); },
  curve: () => editShape(s => { const k = UI.sel.edge; s.curves[k] = newPar(s, 'c', 2, `Curve ${edgeTag(s, k)}`); }),
  straight: () => editShape(s => { delete s.curves[UI.sel.edge]; }),
  addpt: () => { const k = UI.sel.edge; editShape(s => {
    const P = source(s), n = P.length, fold = s.mirror && /[ab]/.test(k), a = k === 'a' ? 0 : k === 'b' ? n - 1 : +k, b = k === 'b' ? 0 : a + 1, l = freeLetter(s), at = k === 'a' ? 0 : k === 'b' ? n : a + 1;
    let ax = s.mirror.includes('x') ? 'x' : 'y'; if (s.mirror === 'xy') ax = (P[a].x < P[n - 1 - a].x) || (n === 1 && k === 'b') ? 'x' : 'y';
    const np = {x: null, y: null, r: null, l};
    for (const q of ['x', 'y']) {
      if (fold && q === ax) continue;
      const A0 = s.pts[a], B0 = fold ? A0 : s.pts[b], m = fold ? P[a][q] : (P[a][q] + P[b][q]) / 2;
      np[q] = newPar(s, q, m / axisK(s, q), s.mirror.includes(q) ? `${q === 'x' ? 'Width' : 'Height'} at ${l}` : `${l} from the ${q === 'x' ? 'left' : 'top'}`);
    }
    const c = {}; for (const j in s.curves) if (j === k) continue; else if (/[ab]/.test(j)) c[j] = s.curves[j]; else c[+j >= at ? +j + 1 : j] = s.curves[j];
    s.curves = c; s.pts.splice(at, 0, np); UI.sel = {pt: at};
  }, 'Point added. Drag it.'); },
  link: b => {
    const d = curDesign(), ref = b.dataset.ref, all = paramRefs(d).filter(x => x.ref[0] !== 'e' || getParam(d, x.ref)), me = all.find(x => x.ref === ref), L = linkOf(d, ref), groups = [...new Set(all.map(x => x.group))];
    dialog(`<h2>Link “${esc(me.name)}”</h2><p>Linked sliders size together. Move one and the others follow.</p><div class="lks">${groups.map(g => { const R = all.filter(x => x.group === g && x.ref !== ref).sort((a, b) => !!a.place - !!b.place); return R.length ? `<h3>${esc(g)}</h3>${R.map(x => `<label class="chk"><input type="checkbox" name="lk" value="${esc(x.ref)}" ${L?.m.includes(x.ref) ? 'checked' : ''}><span>${esc(x.name)} <small>${snap1(getParam(d, x.ref))} cm${!L?.m.includes(x.ref) && linkOf(d, x.ref) ? ', linked elsewhere, will move here' : ''}</small></span></label>`).join('')}` : ''; }).join('') || '<p>There are no other sliders yet.</p>'}</div>
      <h3>How</h3>${[['ratio', 'Keep proportions', 'one doubles, the others double'], ['diff', 'Keep the difference', '2 cm more here is 2 cm more there'], ['same', 'Make them equal', `all become ${snap1(me && getParam(d, ref))} cm`]].map(([k, n, t], i) => `<label class="chk"><input type="radio" name="lm" value="${k}" ${(L ? L.mode === k : !i) ? 'checked' : ''}><span>${n} <small>${t}</small></span></label>`).join('')}`,
      [['Save link', () => {
        const m = [ref, ...$$('[name=lk]:checked').map(x => x.value)], mode = $('[name=lm]:checked').value;
        if (mode === 'ratio' && m.length > 1 && m.some(r => Math.abs(getParam(d, r)) < .05)) return toast('A slider at 0 has no proportion. Choose “Keep the difference”.');
        $('#dlg').close(); change(d, d => { if (L) d.links = d.links.filter(z => z !== linkOf(d, ref)); setLink(d, m, mode, ref); }, true); toast(m.length > 1 ? `${m.length} sliders are linked.` : 'Link removed.'); userEdit();
      }]]);
  },
});
/* ---------- pointer ---------- */
const redrawBoard = () => {
  const b = $('.board:not(.fit)'); if (!b) return;
  if (ptr) {                                      // keep the canvas itself while a finger is on it, or the browser drops the touch
    paint();
  } else { b.outerHTML = board(curDesign()); miniMount(); }
};
function paint() {                                 // redraw the canvas and the zoom buttons, nothing else
  const n = document.createElement('div'), a = $('#canvas'); if (!a) return;
  n.innerHTML = board(curDesign()); const c = n.querySelector('#canvas');
  a.setAttribute('viewBox', c.getAttribute('viewBox')); for (const k of ['class', 'style']) a.setAttribute(k, c.getAttribute(k)); a.innerHTML = c.innerHTML;
  const had = document.activeElement?.dataset.act; $('.zoomt').innerHTML = n.querySelector('.zoomt').innerHTML; if (/^zoom/.test(had || '')) $(`.zoomt [data-act=${had}]:not(:disabled)`)?.focus();
  const z = $('#dzoomv'); if (z) z.textContent = UI.draw.zoom + ' cm';
}
const scaleNow = () => $('#canvas').getScreenCTM().a;
const middle = () => { const r = $('#canvas').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; };
/* zoom to k with board point P under screen point at; s is the scale the board has now at zoom k0 */
function camTo(k, P, at, s, k0) {
  const b = baseView(); k = clampN(k, 1, maxZoom(b)); const S = s * k / k0, c = middle();
  UI.cam = k > 1.01 ? {k, x: P.x - (at.x - c.x) / S, y: P.y - (at.y - c.y) / S} : null; if (!UI.cam) UI.pan = false;
  const v = camView(); if (UI.cam) Object.assign(UI.cam, {x: v.x + v.w / 2, y: v.y + v.h / 2});
  $('#canvas').setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
}
function zoomBy(f) {                              // the buttons zoom towards the point you are working on
  const v = camView(), c = UI.cam || {x: v.x + v.w / 2, y: v.y + v.h / 2}, l = UI.draw ? UI.draw.pts.at(-1) : UI.sel?.pt !== undefined ? source(curShape(curDesign()))[UI.sel.pt] : null;
  const P = l && f > 1 ? l : c; UI.cam = {k: clampN(v.k * f, 1, maxZoom(v.b)), x: P.x, y: P.y}; if (UI.cam.k <= 1.01) { UI.cam = null; UI.pan = false; }
  const n = camView(); if (UI.cam) Object.assign(UI.cam, {x: n.x + n.w / 2, y: n.y + n.h / 2}); paint();
}
const cpoint = e => { const c = $('#canvas'), m = c.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return {x: p.x, y: p.y}; };
const snapTo = (v, g = snapStep()) => r2(Math.round(v / g) * g);
UI.snap = 0;
let ptr = null, pinch = null;
function drawPoint(e, raw) {                      // pointer to board position: right side of the fold, snapped
  const D = UI.draw, p = cpoint(e), u = camView().w / 100;
  for (const ax of ['x', 'y']) if (D.mirror.includes(ax)) { D.sg ??= {}; if (!D.pts.length && !ptr?.sg) D.sg[ax] = p[ax] < 0 ? -1 : 1; p[ax] = Math.max(0, p[ax] * (D.sg[ax] || 1)); }
  if (raw) return p;
  const q = {x: snapTo(p.x), y: snapTo(p.y)}; for (const ax of ['x', 'y']) if (D.mirror.includes(ax) && p[ax] < u * 2) q[ax] = 0;
  const f = D.pts[0]; if (f && D.pts.length > 2 && Math.hypot(p.x - f.x, p.y - f.y) < u * 3) { q.x = f.x; q.y = f.y; }
  return q;
}
const onFold = (m, p) => (m.includes('x') && p.x === 0) || (m.includes('y') && p.y === 0);
function drawnEnough() {
  const D = UI.draw, P = D.pts, f = P[0], l = P.at(-1), n = P.length;
  if (!D.mirror) return n > 2 && f.x === l.x && f.y === l.y;
  if (D.mirror === 'xy') return n > 1 && ((f.x === 0 && l.y === 0) || (f.y === 0 && l.x === 0)) && !(f.x === l.x && f.y === l.y);
  return n > 2 && onFold(D.mirror, f) && onFold(D.mirror, l);
}
document.addEventListener('pointerdown', e => {
  const c = e.target.closest?.('#canvas'); if (!c) return;
  if (ptr && !pinch && !ptr.moved && e.pointerType === 'touch' && ptr.touch) {   // second finger: zoom and move instead
    const a = {x: ptr.lx ?? ptr.x, y: ptr.ly ?? ptr.y}, b = {x: e.clientX, y: e.clientY}, m = {clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2};
    pinch = {f: {[ptr.id]: a, [e.pointerId]: b}, k: camView().k, s: scaleNow(), P: cpoint(m), L: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))};
    ptr = null; UI.view = null; if (UI.draw) { UI.draw.raw = null; UI.draw.hover = null; } c.setPointerCapture(e.pointerId); return;
  }
  if (e.button === 1 || (!e.button && UI.pan)) { if (ptr || pinch) return; e.preventDefault(); ptr = {id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', pan: cpoint(e)}; c.setPointerCapture(e.pointerId); return; }
  if (e.button || ptr || pinch) return;
  if (UI.draw) { e.preventDefault(); ptr = {id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', raw: [drawPoint(e, true)]}; ptr.sg = 1; c.setPointerCapture(e.pointerId); return; }
  const h = e.target.closest('[data-pt]'), ed = e.target.closest('[data-edge]');
  if (h) { e.preventDefault(); const d = curDesign(); UI.view = bbox(shapeGeom(curShape(d)).cut); UI.sel = {pt: +h.dataset.pt}; ptr = {drag: +h.dataset.pt, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, id: e.pointerId}; c.setPointerCapture(e.pointerId); return; } // redraw later: the touchstart that follows needs this element
  ptr = {id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', tap: ed ? {edge: ed.dataset.edge} : null}; if (UI.cam) { ptr.pan = cpoint(e); c.setPointerCapture(e.pointerId); }   // select on release, so a second finger can still join
});
document.addEventListener('pointermove', e => {
  if (pinch) {
    if (!pinch.f[e.pointerId] || !$('#canvas')) return; pinch.f[e.pointerId] = {x: e.clientX, y: e.clientY};
    const [a, b] = Object.values(pinch.f); camTo(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.L, pinch.P, {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}, pinch.s, pinch.k); return;
  }
  if (ptr && ptr.id === e.pointerId) { ptr.lx = e.clientX; ptr.ly = e.clientY; }
  if (ptr?.pan) {
    if (ptr.id !== e.pointerId || !$('#canvas') || (!ptr.panned && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) < 5)) return;
    ptr.panned = true; const k = camView().k; if (k > 1.01) camTo(k, ptr.pan, {x: e.clientX, y: e.clientY}, scaleNow(), k); return;
  }
  if (UI.draw && $('#canvas')) {
    if (ptr && ptr.id === e.pointerId) {
      if (Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 10) ptr.free = true;
      ptr.raw.push(drawPoint(e, true)); UI.draw.raw = ptr.free ? ptr.raw : null; UI.draw.hover = null;
    } else if (!ptr && e.target.closest?.('#canvas') && e.pointerType === 'mouse') UI.draw.hover = drawPoint(e); else return;
    $('#ink').innerHTML = drawInner(); return;
  }
  if (ptr?.drag === undefined || ptr.id !== e.pointerId || !$('#canvas')) return;
  if (!ptr.moved && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) < 4) return;
  const d = curDesign(), s = curShape(d), q = s.pts[ptr.drag], p = cpoint(e), had = ptr.moved; ptr.moved = true;
  if (had) UI.lastChange = Date.now(); else UI.lastChange = 0;
  change(d, d => { for (const ax of ['x', 'y']) if (q[ax]) setParam(d, `q:${s.id}.${q[ax]}`, Math.max(0, snapTo(p[ax])) / axisK(s, ax)); });
  redrawBoard();
});
const ptrEnd = e => {
  if (pinch?.f[e.pointerId]) { pinch = null; return paint(); }
  if (!ptr || ptr.id !== e.pointerId) return;
  const t = ptr; ptr = null;
  if (t.panned || (t.pan && UI.draw)) return paint();
  if (t.tap !== undefined) { if (e.type === 'pointercancel') return; UI.sel = t.tap; return redrawBoard(); }
  if (UI.draw) {
    const D = UI.draw; D.raw = null; D.hover = null;
    if (e.type === 'pointercancel') return redrawBoard();
    if (t.free) {
      const st = D.pts.length ? D.pts.at(-1) : null; if (!st) { const q = snapEnd(t.raw[0]); D.pts.push(q); }
      const seg = fitStroke([D.pts.at(-1), ...t.raw], camView().w * .011);
      for (const p of seg) { const q = snapEnd(p), l = D.pts.at(-1); if (Math.hypot(q.x - l.x, q.y - l.y) > .05) D.pts.push({...q, d: Math.abs(p.d) > .3 ? r2(p.d) : 0}); }
      const f = D.pts[0], l = D.pts.at(-1); if (!D.mirror && D.pts.length > 3 && Math.hypot(f.x - l.x, f.y - l.y) < camView().w * .05) { l.x = f.x; l.y = f.y; }
    } else { const q = drawPoint(e), l = D.pts.at(-1); if (!l || l.x !== q.x || l.y !== q.y) D.pts.push(q); }
    userEdit(); return drawnEnough() ? A.dfinish() : redrawBoard();
  }
  UI.view = null; if (t.moved) { UI.lastChange = 0; userEdit(); render(); } else redrawBoard();
};
const snapEnd = p => { const m = UI.draw.mirror, u = camView().w / 100, q = {x: snapTo(p.x), y: snapTo(p.y)}; for (const ax of ['x', 'y']) if (m.includes(ax) && p[ax] < u * 2.5) q[ax] = 0; return q; };
// a finger on a point, or on the board while drawing, must not scroll the page
document.addEventListener('touchstart', e => { if (e.cancelable && (e.target.closest?.('[data-pt]') || ((UI.draw || UI.cam || e.touches.length > 1) && e.target.closest?.('#canvas')))) e.preventDefault(); }, {passive: false});
document.addEventListener('wheel', e => {          // Ctrl + scroll or a trackpad pinch zooms; plain scrolling moves a zoomed board
  if (!e.target.closest?.('#canvas') || ptr || pinch) return;
  const v = camView(), at = {x: e.clientX, y: e.clientY}, s = scaleNow();
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); camTo(v.k * Math.exp(-clampN(e.deltaY, -25, 25) * .01), cpoint(e), at, s, v.k); return paint(); }
  if (!UI.cam) return;
  const c = {...UI.cam}, f = e.deltaMode ? 16 : 1; UI.cam.x += e.deltaX * f / s; UI.cam.y += e.deltaY * f / s;
  const n = camView(); Object.assign(UI.cam, {x: n.x + n.w / 2, y: n.y + n.h / 2});
  if (Math.hypot(UI.cam.x - c.x, UI.cam.y - c.y) * s > .5) { e.preventDefault(); paint(); }
}, {passive: false});
document.addEventListener('input', e => {
  if (e.target.id !== 'dzoom' || !UI.draw) return;
  const D = UI.draw, far = (ax, r) => Math.max(0, ...D.pts.map(p => D.mirror.includes(ax) ? Math.abs(p[ax]) * 2 + 2 : p[ax] + 3)) / r;   // never smaller than what is drawn
  D.zoom = UI.zoom = clampN(Math.max(+e.target.value, Math.ceil(Math.max(far('x', 1), far('y', .72)))), 10, 420); UI.cam = null; UI.pan = false; paint();
});
document.addEventListener('pointerup', ptrEnd); document.addEventListener('pointercancel', ptrEnd);
document.addEventListener('focusin', e => { const r = e.target.dataset?.ref || e.target.dataset?.pname; if (r && r[0] !== 'p' && !UI.draw && !e.target.closest('.board')) hotRef(r); });
document.addEventListener('toggle', e => { const k = e.target.dataset?.more; if (k) (UI.more ??= {})[k] = e.target.open; }, true);
function hotRef(ref) { let [sid, id] = ref.slice(2).split('.'); if (ref[0] === 'e') id = 'e:' + id; if (UI.hot === id && UI.shape === sid) return; if (UI.shape !== sid) UI.cam = null; UI.shape = sid; UI.hot = id; UI.sel = null; redrawBoard(); }
