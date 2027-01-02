/* ---------- projector: pieces at real size on the table ---------- */
const PJ = {d: null, c: null, s: null, step: 1, sel: null, corner: 0, drag: null, items: [], geo: new Map(), hide: false};
const PJNEW = {w: 60, h: 40, px: null, sw: 0, sh: 0, ok: false, t: 0, z: null, fx: null, fy: null, ink: 'white', line: 2.5, seam: true, names: true, grid: false, left: false};
const PJINK = {white: ['#fff', '#000', 'White'], yellow: ['#ffe600', '#000', 'Yellow'], green: ['#00ff62', '#000', 'Green'], red: ['#ff3b3b', '#000', 'Red'], dark: ['#000', '#fff', 'Black on white']};
const pjDpr = () => devicePixelRatio || 1, pjScreen = () => [Math.round(innerWidth * pjDpr()), Math.round(innerHeight * pjDpr())];
const pjMoved = () => { const [w, h] = pjScreen(), c = PJ.c; return !!c.px && (Math.abs(w - c.sw) > 2 || Math.abs(h - c.sh) > 2); };
const pjSave = () => { Store.set('projector', {...PJ.c}); if (PJ.d) Store.set('proj:' + PJ.d.id, PJ.s); };
function pjCorners() {                            // in pixels of this window; the first guess is a centred rectangle
  const c = PJ.c, k = pjDpr();
  if (c.px) { const [w, h] = pjScreen(), fx = w / c.sw, fy = h / c.sh; return c.px.map(p => [p[0] * fx / k, p[1] * fy / k]); }
  const s = Math.min(innerWidth * .5 / c.w, innerHeight * .6 / c.h), w = c.w * s / 2, h = c.h * s / 2, x = innerWidth * (c.left ? .62 : .38), y = innerHeight / 2;
  return [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];
}
function pjSetCorners(Q) { const k = pjDpr(); PJ.c.px = Q.map(p => [p[0] * k, p[1] * k]); [PJ.c.sw, PJ.c.sh] = pjScreen(); }
const pjLens = () => { const c = PJ.c; return {x: c.fx ?? c.w / 2, y: c.fy ?? c.h / 2, z: c.z}; };
const pjLift = () => { const c = PJ.c, h = c.t / 10; return c.z && h && h < c.z * .8 ? h : 0; };
function pjH() {
  const c = PJ.c, Q = pjCorners(); if (quadState(Q) === 'bad') return null;
  const H = solveH([[0, 0], [c.w, 0], [c.w, c.h], [0, c.h]], Q);
  return H && {table: H, top: pjLift() ? raiseH(H, pjLens(), pjLift()) : H};
}
const pjPts = P => P.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
const pjLine = (H, a, b, x = '') => { const P = projectPoly(H, [a, b], false); return P.length > 1 ? `<polyline points="${pjPts(P)}" ${x}/>` : ''; };
/* words that lie on the table with the same slant as the piece */
function pjText(H, x, y, size, text, a = 0, cls = '') {
  if (deepH(H, [x, y]) < .05) return '';
  const g = a * Math.PI / 180, e = .05, o = atH(H, [x, y]), u = atH(H, [x + e * Math.cos(g), y + e * Math.sin(g)]), v = atH(H, [x - e * Math.sin(g), y + e * Math.cos(g)]);
  return `<text transform="matrix(${[u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1]].map(z => (z / e / 10).toFixed(5)).join(' ')} ${o[0].toFixed(2)} ${o[1].toFixed(2)})" font-size="${(size * 10).toFixed(1)}" class="${cls}">${esc(text)}</text>`;
}
function pjGrid(H, x0, y0, x1, y1, step, strong) {
  let g = ''; const n = Math.round((x1 - x0) / step), m = Math.round((y1 - y0) / step);
  for (let i = 0; i <= n; i++) { const x = x0 + i * step; g += pjLine(H, [x, y0], [x, y1], `class="${Math.abs(x % strong) < .01 ? 'g5' : 'g0'}"`); }
  for (let i = 0; i <= m; i++) { const y = y0 + i * step; g += pjLine(H, [x0, y], [x1, y], `class="${Math.abs(y % strong) < .01 ? 'g5' : 'g0'}"`); }
  return g;
}
const pjItems = () => PJ.items.map(it => ({...it, s: PJ.s.pos[it.key] || it.at}));
const pjPose = key => PJ.s.pos[key] ??= {...PJ.items.find(i => i.key === key).at};
function pjGeo(q) { let g = PJ.geo.get(q); if (!g) { const o = outline(q); PJ.geo.set(q, g = {o, seam: q.sa ? seamline(q) : null, n: nameOn(o, q.name, 3)}); } return g; }
function pjPicture(M) {
  const c = PJ.c, H = M.table, T = M.top; let g = '';
  if (PJ.step === 1) {
    g += pjGrid(H, 0, 0, c.w, c.h, 1, 5) + `<polygon points="${pjPts(projectPoly(H, [[0, 0], [c.w, 0], [c.w, c.h], [0, c.h]]))}" class="fr"/>`;
  } else if (PJ.step === 2) {
    const L = pjLens(), x = c.w / 2 - 5, y = c.h / 2 - 5;
    g += `<polygon points="${pjPts(projectPoly(T, [[x, y], [x + 10, y], [x + 10, y + 10], [x, y + 10]]))}" class="fr"/>` + pjText(T, x + 5, y + 5.5, 1.5, '10 × 10 cm');
    if (deepH(H, [L.x, L.y]) > .05) { const p = atH(H, [L.x, L.y]); g += `<g class="lens" data-lens="1"><circle cx="${p[0]}" cy="${p[1]}" r="26" class="grab"/><circle cx="${p[0]}" cy="${p[1]}" r="9"/><path d="M${p[0] - 16} ${p[1]}h32M${p[0]} ${p[1] - 16}v32"/></g>` + pjText(H, L.x, L.y - 2, 1.3, 'below the lens'); }
  } else {
    if (c.grid) g += pjGrid(T, 0, 0, c.w, c.h, 5, 10);
    for (const it of pjItems()) {
      if (PJ.s.cut[it.key]) continue;
      const q = it.q, G = pjGeo(q), f = placeOf(q, it.s), on = it.key === PJ.sel, pg = P => pjPts(projectPoly(T, P.map(f)));
      g += `<g data-key="${esc(it.key)}" class="${on ? 'on' : ''}"><polygon points="${pg(G.o)}" class="cutp"/>`;
      if (c.seam && G.seam) g += `<polygon points="${pg(G.seam)}" class="sm"/>`;
      if (q.strip) g += [1, 2, 3].map(k => pjLine(T, f([q.w * k / 4, 0]), f([q.w * k / 4, q.h]), 'class="sm"')).join('');
      if (c.names) {
        const n = G.n, [x, y] = f([n.x, n.y]), l = Math.min(n.r * .7, 4), t = n.size * .35;
        g += pjText(T, ...f([n.x, n.y - t * .2]), n.size, n.text, it.s.a);
        if (l - t > .6) g += pjLine(T, f([n.x, n.y + t]), f([n.x, n.y + l]), 'class="gr"') + pjLine(T, f([n.x - .3, n.y + l - .5]), f([n.x, n.y + l]), 'class="gr"') + pjLine(T, f([n.x + .3, n.y + l - .5]), f([n.x, n.y + l]), 'class="gr"');
      }
      g += '</g>';
    }
  }
  return g;
}
const pjSeen = (T, it) => pjGeo(it.q).o.map(placeOf(it.q, it.s)).every(p => { if (deepH(T, p) < .02) return false; const [x, y] = atH(T, p); return x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight; });
function pjDraw() {
  const svg = $('#pjs'); if (!svg) return;
  const c = PJ.c, M = pjH(), ink = PJINK[c.ink] || PJINK.white, Q = pjCorners();
  svg.style.background = ink[1]; svg.style.setProperty('--ink', ink[0]); svg.style.setProperty('--lw', c.line);
  let g = M ? pjPicture(M) : `<polygon points="${pjPts(Q)}" class="fr"/>`;
  if (PJ.step === 1) g += Q.map((p, i) => `<g class="cor ${i === PJ.corner ? 'on' : ''}" data-cor="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="30" class="grab"/><circle cx="${p[0]}" cy="${p[1]}" r="15"/><path d="M${p[0] - 24} ${p[1]}h48M${p[0]} ${p[1] - 24}v48"/><text x="${p[0] + (i % 3 ? 1 : -1) * 32}" y="${p[1] + (i < 2 ? -22 : 34)}">${'ABCD'[i]}</text></g>`).join('');
  svg.innerHTML = g; pjNotes(M);
}
/* the parts of the panel that change while you drag */
function pjNotes(M) {
  const c = PJ.c, n = $('#pjn'); if (!n) return;
  const bad = [], st = quadState(pjCorners());
  if (st === 'bad') bad.push('The corners cross each other, or lie on one line. Put them in the order A, B, C, D around the rectangle.');
  if (st === 'flip') bad.push('A to D run the other way round. That is only right if the projected letters look mirrored on the table. Otherwise swap the corners, or the pieces come out mirrored.');
  if (pjMoved()) bad.push(`The window has another size than when you calibrated. ${document.fullscreenElement ? 'Calibrate again.' : 'Go full screen, or calibrate again.'}`);
  if (PJ.step === 3 && !c.ok) bad.push('Not calibrated yet, so the sizes are not right.');
  if (c.t && !c.z) bad.push(`Fill in the lens height${PJ.step === 3 ? ' under Fabric height' : ''}. Until then the fabric height is not used.`);
  if (c.t && c.z && !pjLift()) bad.push('The fabric can not be this close to the lens. Check both heights.');
  let info = '';
  if (PJ.step === 2 && pjLift()) { const L = pjLens(), far = Math.max(...[[0, 0], [c.w, 0], [c.w, c.h], [0, c.h]].map(p => { const q = aimAt(p, L, pjLift()); return Math.hypot(q[0] - p[0], q[1] - p[1]); })); info = `<p>Without this correction, lines at the corners of the rectangle would be up to <b>${r1(far * 10)} mm</b> off.</p>`; }
  n.innerHTML = bad.map(b => `<p class="pjw">${esc(b)}</p>`).join('') + info;
  if (PJ.step === 3 && M) for (const it of pjItems()) { const e = $(`[data-out="${CSS.escape(it.key)}"]`); if (e) e.hidden = !!PJ.s.cut[it.key] || pjSeen(M.top, it); }
}
const pjNum = (k, label, unit, v, lo, hi, st = 'any') => `<label class="pjf"><span>${label}</span><input type="number" data-j="${k}" value="${v ?? ''}" min="${lo}" max="${hi}" step="${st}" inputmode="decimal"><i>${unit}</i></label>`;
const pjChk = (k, label) => `<label class="chk"><input type="checkbox" data-j="${k}" ${PJ.c[k] ? 'checked' : ''}>${label}</label>`;
function pjPanel() {
  const c = PJ.c, L = pjLens(), fs = !!document.fullscreenElement, both = new Set(PJ.P.map(q => q.fab)).size > 1, b = (k, t, x = '') => `<button data-jb="${k}" ${x}>${t}</button>`;
  let h = '';
  if (PJ.step === 1) h = `<p>Pick a rectangle on your cutting mat, as large as the light reaches. Type its size, then drag A, B, C and D onto its corners. A is top left as you stand.</p>
      ${pjNum('w', 'Width, A to B', 'cm', c.w, 5, 400)}${pjNum('h', 'Height, A to D', 'cm', c.h, 5, 400)}
      <p>Arrow keys move the chosen corner one dot at a time. It is right when the lines match the mat, also in the middle.</p><div id="pjn"></div>
      <div class="pjb">${b('turn', 'Turn the letters')}${b('again', 'Start again')}${b('calok', 'It matches', 'class="pri"')}</div>`;
  if (PJ.step === 2) h = `<p>Does the fabric lie higher than the mat you calibrated on? Then the light lands in the wrong place, and this corrects it. Leave it at 0 if you calibrated on top of the fabric.</p>
      ${pjNum('t', 'Top of the fabric above the mat', 'mm', c.t, -200, 500)}${pjNum('z', 'Lens above the mat', 'cm', c.z, 10, 1000)}
      <p>Which spot is straight below the lens? Drag the round mark there. If it lies outside the light, type it, with minus for left of A or above A. Roughly is good enough for thin fabric.</p>
      ${pjNum('fx', 'Right of A', 'cm', r1(L.x), -1000, 1000)}${pjNum('fy', 'Down from A', 'cm', r1(L.y), -1000, 1000)}<div id="pjn"></div>
      <p>Measure the square on top of the fabric. It must be 10 × 10 cm.</p><div class="pjb">${b('s3', 'Show the pieces', 'class="pri"')}</div>`;
  if (PJ.step === 3) h = `${both ? `<div class="seg">${[['main', 'Main fabric'], ['lining', 'Lining']].map(([k, n]) => b('fab', n, `data-v="${k}" aria-pressed="${PJ.s.fab === k}"`)).join('')}</div>` : ''}<div id="pjn"></div>
      ${PJ.items.length ? `<ul class="pjl">${PJ.items.map(it => `<li class="${PJ.s.cut[it.key] ? 'done' : ''}"><button data-jb="pick" data-v="${esc(it.key)}" aria-pressed="${it.key === PJ.sel}"><span>${esc(it.q.name)}${it.q.qty > 1 ? ` <small>${it.n} of ${it.q.qty}</small>` : ''}</span><small>${it.q.w} × ${it.q.h} cm<em data-out="${esc(it.key)}" hidden>, not fully in the light</em></small></button><label><input type="checkbox" data-cut="${esc(it.key)}" ${PJ.s.cut[it.key] ? 'checked' : ''}>Cut</label></li>`).join('')}</ul>` : '<p>This design has no pieces yet.</p>'}
      ${PJ.sel ? `<div class="pjb">${b('mid', 'Bring to the middle')}${b('r90', 'Quarter turn')}${b('rl', 'Left 1°')}${b('rr', 'Right 1°')}${b('mir', 'Mirror')}</div>` : '<p>Tap a piece to move, turn or mirror it.</p>'}
      <p>Drag a piece to move it. Drag next to the pieces to move all of them.</p>
      <details ${PJ.more ? 'open' : ''}><summary>Lines and colours</summary><div class="seg">${Object.entries(PJINK).map(([k, v]) => b('ink', v[2], `data-v="${k}" aria-pressed="${c.ink === k}"`)).join('')}</div>
      <label class="pjf"><span>Line thickness</span><input type="range" data-j="line" min="1" max="8" step=".5" value="${c.line}"></label>${pjChk('seam', 'Stitching line')}${pjChk('names', 'Names and grain arrow')}${pjChk('grid', '5 cm grid')}${b('arr', 'Put all pieces back in the layout')}</details>`;
  const p = $('#pjp'), y = p.scrollTop; p.hidden = PJ.hide; $('#pjo').hidden = !PJ.hide; $('#proj').classList.toggle('left', c.left);
  p.innerHTML = `<header><b>${esc(PJ.d.name)}</b>${b('side', c.left ? 'Move right' : 'Move left', 'title="Put this panel on the other side"')}${b('hide', 'Hide')}${b('x', 'Close')}</header>
    <div class="seg pjt">${['Calibrate', 'Fabric height', 'Pieces'].map((t, i) => b('s' + (i + 1), t, `aria-pressed="${PJ.step === i + 1}"`)).join('')}</div>${fs || !document.fullscreenEnabled ? '' : b('full', 'Go full screen', 'class="pri"')}${h}`;
  p.scrollTop = y; pjDraw();
}
function pjLoad() { const F = PJ.d[PJ.s.fab]; PJ.items = projectItems(PJ.P, PJ.s.fab, F.width); if (!PJ.items.some(i => i.key === PJ.sel)) PJ.sel = null; }
const pjFull = () => $('#proj').requestFullscreen?.({navigationUI: 'hide'}).catch(() => {});
function projectOpen(d) {
  flush(); const s = Store.get('proj:' + d.id) || {};
  Object.assign(PJ, {d, P: build(d).P, c: {...PJNEW, ...Store.get('projector')}, s: {fab: s.fab === 'lining' ? 'lining' : 'main', pos: {...s.pos}, cut: {...s.cut}}, sel: null, corner: 0, drag: null, hide: false, more: false, geo: new Map()});
  if (!PJ.P.some(q => q.fab === PJ.s.fab) && PJ.P.length) PJ.s.fab = PJ.P[0].fab;
  PJ.step = PJ.c.ok ? 3 : 1; pjLoad();
  const el = $('#proj'); el.hidden = false; el.innerHTML = '<svg id="pjs" role="img" aria-label="What the projector shows"></svg><div id="pjp" role="region" aria-label="Projector controls"></div><button id="pjo" data-jb="show" hidden>Controls</button>';
  for (const x of document.body.children) if (x !== el) x.inert = true;
  document.documentElement.style.overflow = 'hidden';
  addEventListener('resize', pjDraw); addEventListener('keydown', pjKey, true); addEventListener('hashchange', projectClose); document.addEventListener('fullscreenchange', pjPanel);
  pjFull(); pjPanel(); lock();
}
function projectClose() {
  if (!PJ.d) return;
  pjSave(); PJ.d = null; const el = $('#proj'); el.hidden = true; el.innerHTML = '';
  for (const x of document.body.children) x.inert = false;
  document.documentElement.style.overflow = '';
  removeEventListener('resize', pjDraw); removeEventListener('keydown', pjKey, true); removeEventListener('hashchange', projectClose); document.removeEventListener('fullscreenchange', pjPanel);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  wake?.release?.(); wake = null; $('[data-act=project]')?.focus();
}
function pjKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  const k = e.key, A = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[k];
  if (k.toLowerCase() === 'h') { PJ.hide = !PJ.hide; pjPanel(); }
  else if (PJ.step === 1 && /^[a-d]$/i.test(k)) { PJ.corner = 'abcd'.indexOf(k.toLowerCase()); pjDraw(); }
  else if (A && PJ.step === 1) { const Q = pjCorners(), n = (e.shiftKey ? 10 : 1) / pjDpr(); Q[PJ.corner] = [Q[PJ.corner][0] + A[0] * n, Q[PJ.corner][1] + A[1] * n]; pjSetCorners(Q); pjSave(); pjDraw(); }
  else if (A && PJ.step === 3 && PJ.sel) { const s = pjPose(PJ.sel), n = e.shiftKey ? 1 : .1; s.x += A[0] * n; s.y += A[1] * n; pjSave(); pjDraw(); }
  else return;
  e.preventDefault(); e.stopPropagation();
}
const PJB = {
  x: projectClose, hide: () => { PJ.hide = true; pjPanel(); $('#pjo').focus(); }, show: () => { PJ.hide = false; pjPanel(); }, full: pjFull, side: () => { PJ.c.left = !PJ.c.left; pjPanel(); },
  s1: () => { PJ.step = 1; pjPanel(); }, s2: () => { PJ.step = 2; pjPanel(); }, s3: () => { PJ.step = 3; pjPanel(); },
  turn: () => { const Q = pjCorners(); pjSetCorners([Q[1], Q[2], Q[3], Q[0]]); pjDraw(); }, again: () => { PJ.c.px = null; PJ.c.ok = false; PJ.corner = 0; pjDraw(); },
  calok: () => { const Q = pjCorners(); if (quadState(Q) === 'bad') return; pjSetCorners(Q); PJ.c.ok = true; PJ.step = 2; pjPanel(); },
  fab: b => { PJ.s.fab = b.dataset.v; PJ.sel = null; pjLoad(); pjPanel(); }, pick: b => { PJ.sel = PJ.sel === b.dataset.v ? null : b.dataset.v; pjPanel(); }, ink: b => { PJ.c.ink = b.dataset.v; PJ.more = true; pjPanel(); },
  mid: () => { const M = pjH(); if (!M) return; const free = PJ.hide ? 0 : $('#pjp').offsetWidth, x = (innerWidth - free) / 2 + (PJ.c.left ? free : 0), p = atH(invH(M.top), [x, innerHeight / 2]), s = pjPose(PJ.sel); s.x = p[0]; s.y = p[1]; delete PJ.s.cut[PJ.sel]; pjPanel(); },
  r90: () => pjTurn(90), rl: () => pjTurn(-1), rr: () => pjTurn(1), mir: () => { const s = pjPose(PJ.sel); s.m = !s.m; pjDraw(); },
  arr: () => { for (const it of PJ.items) delete PJ.s.pos[it.key]; PJ.more = true; pjPanel(); },
};
const pjTurn = n => { const s = pjPose(PJ.sel); s.a = (s.a + n + 360) % 360; pjDraw(); };
{
  const el = $('#proj'), at = e => [e.clientX, e.clientY], over = (H, p) => { const q = atH(invH(H), p); return deepH(H, q) > .02 ? q : null; };
  el.addEventListener('click', e => { const b = e.target.closest('[data-jb]'); if (!b) return; PJB[b.dataset.jb](b); if (PJ.d) pjSave(); });
  el.addEventListener('input', e => {
    const t = e.target, k = t.dataset.j; if (!k || t.type === 'checkbox') return;
    if (!t.validity.valid || (t.value === '' && k !== 'z')) return;
    PJ.c[k] = t.value === '' ? null : +t.value; if ((k === 'w' || k === 'h') && PJ.c.px === null) PJ.corner = 0;
    pjSave(); pjDraw();
  });
  el.addEventListener('change', e => { const t = e.target; if (t.dataset.cut) { if (t.checked) PJ.s.cut[t.dataset.cut] = 1; else delete PJ.s.cut[t.dataset.cut]; pjSave(); return pjPanel(); } if (t.type === 'checkbox') { PJ.c[t.dataset.j] = t.checked; pjSave(); pjDraw(); } else if (t.dataset.j && !t.validity.valid) t.value = PJ.c[t.dataset.j] ?? ''; });
  el.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') PJ.more = e.target.open; }, true);
  el.addEventListener('pointerdown', e => {
    const svg = e.target.closest('#pjs'), M = svg && pjH(); if (!svg || e.button || PJ.drag) return;
    const p = at(e), cor = e.target.closest('[data-cor]')?.dataset.cor, key = e.target.closest('[data-key]')?.dataset.key;
    if (cor) { PJ.corner = +cor; const Q = pjCorners(); PJ.drag = {cor: +cor, dx: Q[cor][0] - p[0], dy: Q[cor][1] - p[1]}; }
    else if (!M) return;
    else if (e.target.closest('[data-lens]')) PJ.drag = {lens: 1, H: M.table};
    else if (PJ.step === 3) { const q = over(M.top, p); if (!q) return; if (key && key !== PJ.sel) { PJ.sel = key; pjPanel(); } PJ.drag = {H: M.top, from: q, list: (key ? [key] : PJ.items.map(i => i.key)).map(k => { const s = pjPose(k); return [s, s.x, s.y]; })}; }
    else return;
    PJ.drag.id = e.pointerId; svg.setPointerCapture(e.pointerId); e.preventDefault(); pjDraw();
  });
  el.addEventListener('pointermove', e => {
    const g = PJ.drag; if (!g || e.pointerId !== g.id) return; const p = at(e);
    if (g.cor !== undefined) { const Q = pjCorners(); Q[g.cor] = [Math.max(0, Math.min(innerWidth, p[0] + g.dx)), Math.max(0, Math.min(innerHeight, p[1] + g.dy))]; pjSetCorners(Q); }
    else { const q = over(g.H, p); if (!q) return; if (g.lens) { PJ.c.fx = r1(q[0]); PJ.c.fy = r1(q[1]); for (const k of ['fx', 'fy']) { const i = $(`[data-j=${k}]`); if (i) i.value = PJ.c[k]; } } else for (const [s, x, y] of g.list) { s.x = x + q[0] - g.from[0]; s.y = y + q[1] - g.from[1]; } }
    pjDraw();
  });
  const end = e => { if (PJ.drag?.id === e.pointerId) { PJ.drag = null; if (PJ.d) pjSave(); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
A.project = () => projectOpen(curDesign());
document.addEventListener('visibilitychange', () => { if (!document.hidden && PJ.d) lock(); });
