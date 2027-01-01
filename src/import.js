/* Patterns from a PDF: opens the file, reads lines, pictures and words, and lets you check the pieces before they become a design.
   The PDF reader and the word reader (only for scanned pages) are in vendor/ and load when they are first needed. The file never leaves the browser. */
const LIBS = {pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/legacy/build/', ocr: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/', core: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/', lang: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int'};
const vendor = f => new URL('vendor/' + f, location.href).href, pause = () => new Promise(r => setTimeout(r));
let IMP = null, pdfLib = null;
async function getPdfLib() {
  if (pdfLib) return pdfLib;
  for (const base of /^http/.test(location.protocol) ? [vendor(''), LIBS.pdf] : [LIBS.pdf]) try { const m = await import(base + 'pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs'; return pdfLib = m; } catch {}
  throw new Error('offline');
}
/* ---------- words in a picture ---------- */
const Ocr = {
  async open() {
    if (this.w) return this.w;
    const go = async (js, o) => {
      if (!self.Tesseract) await new Promise((y, n) => { const s = document.createElement('script'); s.src = js; s.onload = y; s.onerror = () => { s.remove(); n(new Error('offline')); }; document.head.append(s); });
      return Tesseract.createWorker('eng', 1, {...o, cacheMethod: 'none'});
    };
    const far = () => go(LIBS.ocr + 'tesseract.min.js', {workerPath: LIBS.ocr + 'worker.min.js', corePath: LIBS.core + 'tesseract-core-simd-lstm.wasm.js', langPath: LIBS.lang});
    if (!/^http/.test(location.protocol)) return this.w = await far();
    try { return this.w = await go(vendor('tesseract.min.js'), {workerPath: vendor('tesseract-worker.min.js'), corePath: vendor('tesseract-core-simd-lstm.wasm.js'), langPath: vendor('').replace(/\/$/, '')}); } catch { return this.w = await far(); }
  },
  close() { this.w?.terminate(); this.w = null; },
  async read(canvas, mode, only = '') { const w = await this.open(); await w.setParameters({tessedit_pageseg_mode: String(mode), tessedit_char_whitelist: only}); return (await w.recognize(canvas, {}, {text: true, blocks: true})).data; },
};
/* a clean picture with only these letters on it, turned upright */
function lettersCanvas(S, boxes, turnBy, zoom) {
  const x0 = Math.min(...boxes.map(b => b.x)) - 12, y0 = Math.min(...boxes.map(b => b.y)) - 12, w = Math.max(...boxes.map(b => b.x + b.w)) + 12 - x0, h = Math.max(...boxes.map(b => b.y + b.h)) + 12 - y0, c = document.createElement('canvas'), o = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); im.data.fill(255);
  for (const b of boxes) for (let y = Math.max(0, b.y - 5); y < Math.min(S.H, b.y + b.h + 5); y++) for (let x = Math.max(0, b.x - 5); x < Math.min(S.W, b.x + b.w + 5); x++) { const v = S.G[y * S.W + x], k = ((y - y0) * w + x - x0) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v > 170 ? 255 : v; }
  g.putImageData(im, 0, 0);
  const q = turnBy % 180 ? [h, w] : [w, h]; o.width = q[0] * zoom; o.height = q[1] * zoom; const t = o.getContext('2d'); t.fillStyle = '#fff'; t.fillRect(0, 0, o.width, o.height); t.imageSmoothingQuality = 'high';
  t.translate(o.width / 2, o.height / 2); t.rotate(turnBy * Math.PI / 180); t.scale(zoom, zoom); t.drawImage(c, -w / 2, -h / 2); return o;
}
/* the label as printed, small, to compare with what was read */
const labelPic = (S, B, t) => { const c = lettersCanvas(S, B, t, 1); return c.width * c.height < 4e5 ? c.toDataURL() : ''; };
const ocrLines = (d, k) => (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).filter(l => l.confidence > 35).map(l => { const W = l.words.filter(w => w.confidence > 30 || /^\p{L}{4,}$/u.test(w.text)); return {s: W.map(w => w.text).join(' ').replace(/\b([Ee])xten?or\b/g, '$1xterior'), h: Math.max(0, ...W.map(w => w.bbox.y1 - w.bbox.y0)) / k}; }).filter(l => l.s);
async function readScanWords(S, pieces) {
  const B = letters(S.G, S.W, S.H, S.ppc), c = b => [(b.x + b.w / 2) / S.ppc, (b.y + b.h / 2) / S.ppc];
  for (const p of pieces) {
    const poly = p.V.map(v => [v.x, v.y]), edge = q => poly.some((a, k) => { const z = poly[(k + 1) % poly.length]; return offLine(q, a, z) < .12 && q[0] > Math.min(a[0], z[0]) - .1 && q[0] < Math.max(a[0], z[0]) + .1 && q[1] > Math.min(a[1], z[1]) - .1 && q[1] < Math.max(a[1], z[1]) + .1; }), mine = p.circle ? B : B.filter(b => inside(poly, ...c(b)) && !edge(c(b))); p.texts = []; p.marks = []; if (!mine.length) continue;
    const near = b => p.V.some((v, k) => { if (!v.dash) return false; const w = p.V[(k + 1) % p.V.length], q = c(b); return offLine(q, [v.x, v.y], [w.x, w.y]) < 2.2; });
    const marks = clump(mine, .22 * S.ppc).filter(b => b.n <= 3 && Math.max(b.w, b.h) < 1.3 * S.ppc && Math.max(b.w, b.h) > .17 * S.ppc && near(b) && !mine.some(o => (o.x < b.x - 1 || o.y < b.y - 1 || o.x + o.w > b.x + b.w + 1 || o.y + o.h > b.y + b.h + 1) && Math.hypot(c(o)[0] - c(b)[0], c(o)[1] - c(b)[1]) < .9));
    const isMark = b => marks.some(m => b.x >= m.x && b.y >= m.y && b.x + b.w <= m.x + m.w && b.y + b.h <= m.y + m.h), rest = mine.filter(b => !isMark(b));
    let side = 0;
    if (rest.length > 5) {
      p.pic = labelPic(S, rest, rest.filter(b => b.h > b.w).length * 2 > rest.length ? 0 : 90);
      let across = 0, down = 0; for (const a of rest) { let m = 1e9, v = 0; for (const b of rest) if (a !== b) { const dx = Math.abs(a.x + a.w / 2 - b.x - b.w / 2), dy = Math.abs(a.y + a.h / 2 - b.y - b.h / 2), d = dx + dy; if (d < m) { m = d; v = dx > dy ? 1 : -1; } } if (v > 0) across++; else down++; }
      const tries = down > across ? [90, 270, 0, 180] : [0, 90, 270, 180]; side = tries[0]; let best = null;
      for (const t of tries) { const d = await Ocr.read(lettersCanvas(S, rest, t, 2), 6), v = (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).reduce((n, w) => n + (w.confidence > 60 ? w.confidence * w.text.replace(/[^\p{L}\d]/gu, '').length : 0), 0); if (!best || v > best.v) best = {d, t, v}; if (d.confidence > 85) break; }
      side = best.t; p.pic = labelPic(S, rest, side); p.texts = ocrLines(best.d, S.ppc * 2);
    }
    for (const m of marks) {
      let best = {c: 0, s: ''}; const box = mine.filter(b => b.x >= m.x && b.y >= m.y && b.x + b.w <= m.x + m.w && b.y + b.h <= m.y + m.h);
      for (const t of m.w > m.h * 1.15 && m.n > 1 ? [0, 180] : m.h > m.w * 1.15 && m.n > 1 ? [90, 270] : [...new Set([side, 0, 90, 270])]) { const d = await Ocr.read(lettersCanvas(S, box, t, 4), m.n === 1 ? 10 : 8, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'), s = d.text.trim(); if (s && d.confidence > best.c) best = {c: d.confidence, s}; if (best.c > 88) break; }
      const q = c(m); p.marks.push({x: q[0], y: q[1], s: best.c > 45 ? best.s : ''});
    }
  }
}
/* ---------- reading the file ---------- */
const mat6 = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
async function readPage(pdf, n, O, D) {
  const pg = await pdf.getPage(n), vp = pg.getViewport({scale: 1}), K = 2.54 / 72, ops = await pg.getOperatorList(), segs = [], tx = await pg.getTextContent(), P = {n, pg, w: vp.width * K, h: vp.height * K, segs, img: 0, dpi: 150};
  let s = {m: vp.transform.map(v => v * K), dash: false, col: '', clip: null}, clipNext = false; const st = [], oc = [];
  const at = (x, y) => [s.m[0] * x + s.m[2] * y + s.m[4], s.m[1] * x + s.m[3] * y + s.m[5]];
  ops.fnArray.forEach((f, i) => {
    const a = ops.argsArray[i];
    if (f === O.save) st.push({...s}); else if (f === O.restore) s = st.pop() || s;
    else if (f === O.transform) s.m = mat6(s.m, a);
    else if (f === O.paintFormXObjectBegin) { st.push({...s}); if (a?.[0]) s.m = mat6(s.m, a[0]); } else if (f === O.paintFormXObjectEnd) s = st.pop() || s;
    else if (f === O.setDash) s.dash = (a[0]?.length || 0) > 0 && a[0].some(v => v > 0);
    else if (f === O.setStrokeRGBColor) s.col = String(a);
    else if (f === O.beginMarkedContentProps) oc.push(a[0] === 'OC' ? a[1]?.id || a[1]?.ids?.[0] || null : null); else if (f === O.beginMarkedContent) oc.push(null); else if (f === O.endMarkedContent) oc.pop();
    else if (f === O.clip || f === O.eoClip) clipNext = true;
    else if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject) { const w = Math.hypot(s.m[0], s.m[1]), h = Math.hypot(s.m[2], s.m[3]), px = f === O.paintImageXObject ? a[1] : a[0]?.width; P.img += w * h / P.w / P.h; if (px && w > P.w * .4) P.dpi = px / w * 2.54; }
    else if (f === O.constructPath) {
      const op = a[0], d = a[1]?.[0], L = []; let cur = null, c = [0, 0]; if (!d?.length) { clipNext = false; return; }
      const go = (x, y) => { cur ||= L[L.push([at(...c)]) - 1]; cur.push(at(x, y)); c = [x, y]; };
      for (let j = 0; j < d.length;) {
        const k = d[j++];
        if (k === D.moveTo) { c = [d[j++], d[j++]]; cur = null; c.start = true; var s0 = c; }
        else if (k === D.lineTo) go(d[j++], d[j++]);
        else if (k === D.curveTo || k === D.quadraticCurveTo) { const q = k === D.curveTo ? 6 : 4, z = d.slice(j, j + q), p = c; j += q; const B = q === 6 ? z : [p[0] + 2 / 3 * (z[0] - p[0]), p[1] + 2 / 3 * (z[1] - p[1]), z[2] + 2 / 3 * (z[0] - z[2]), z[3] + 2 / 3 * (z[1] - z[3]), z[2], z[3]]; for (let t = 1; t <= 16; t++) { const u = t / 16, v = 1 - u, e = [v ** 3, 3 * v * v * u, 3 * v * u * u, u ** 3]; go(e[0] * p[0] + e[1] * B[0] + e[2] * B[2] + e[3] * B[4], e[0] * p[1] + e[1] * B[1] + e[2] * B[3] + e[3] * B[5]); } }
        else if (k === D.closePath) { if (cur && s0) go(s0[0], s0[1]); cur = null; } else break;
      }
      if (clipNext) { clipNext = false; const b = bbox(L.flat().length ? L.flat() : [[0, 0]]), q = s.clip || {x: 0, y: 0, w: P.w, h: P.h}, x = Math.max(b.x, q.x), y = Math.max(b.y, q.y); s.clip = {x, y, w: Math.max(0, Math.min(b.x + b.w, q.x + q.w) - x), h: Math.max(0, Math.min(b.y + b.h, q.y + q.h) - y)}; }
      if (op === O.endPath || segs.length > 6e4) return;
      const fills = [O.fill, O.eoFill].includes(op), layer = [...oc].reverse().find(Boolean) || '';
      for (const pts of L) { if (fills) { const b = bbox(pts); if (Math.min(b.w, b.h) < 1) continue; if (dist(pts[0], pts.at(-1)) > .01) pts.push(pts[0]); } else if (op === O.closeStroke && dist(pts[0], pts.at(-1)) > .01) pts.push(pts[0]); const q = {pts, dash: !fills && s.dash, layer, style: layer + s.col + s.dash + fills}; segs.push(...(s.clip ? clipLine(q, s.clip) : [q])); }
    }
  });
  const W = tx.items.filter(t => t.str?.trim()).map(t => { const m = mat6(vp.transform, t.transform), g = Math.atan2(m[1], m[0]); return {s: t.str, x: m[4] * K, y: m[5] * K, g, w: t.width * K, h: Math.hypot(m[2], m[3]) * K}; });
  P.lines = []; for (const t of W) {                // pieces of one line of text belong together
    const c = Math.cos(t.g), q = Math.sin(t.g), u = t.x * c + t.y * q, v = t.y * c - t.x * q, l = P.lines.find(l => Math.abs(l.g - t.g) < .03 && Math.abs(l.v - v) < l.h * .4 && u - l.e > -l.h * .5 && u - l.e < Math.max(.5, l.h * 1.3));
    if (l) { l.s += (u - l.e > l.h * .12 ? ' ' : '') + t.s; l.e = u + t.w; l.h = Math.max(l.h, t.h); } else P.lines.push({s: t.s, g: t.g, u, v, e: u + t.w, h: t.h});
  }
  for (const l of P.lines) { const m = (l.u + l.e) / 2, v = l.v - l.h * .35; l.x = m * Math.cos(l.g) - v * Math.sin(l.g); l.y = m * Math.sin(l.g) + v * Math.cos(l.g); }
  return P;
}
async function greyPage(P, ppc) {
  const vp = P.pg.getViewport({scale: ppc * 2.54 / 72}), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await P.pg.render({canvas: c, canvasContext: g, viewport: vp}).promise;
  const d = g.getImageData(0, 0, c.width, c.height).data, G = new Uint8Array(c.width * c.height); for (let i = 0; i < G.length; i++) G[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28) >> 8; c.width = c.height = 0;
  return {G, W: Math.round(vp.width), H: Math.round(vp.height), ppc};
}
const pagePpc = P => { let d = P.dpi || 150; while (d > 220) d /= 2; d = Math.max(100, d) / 2.54; return Math.min(d, Math.sqrt(9e6 / P.w / P.h)); };
async function greySheet(pages, T) {
  if (!T) return greyPage(pages[0], pagePpc(pages[0]));
  const ppc = Math.min(50, Math.sqrt(16e6 / (T.cols * T.box.w * Math.ceil(T.n / T.cols) * T.box.h))), W = Math.round(T.cols * T.box.w * ppc), H = Math.round(Math.ceil(T.n / T.cols) * T.box.h * ppc), G = new Uint8Array(W * H).fill(255);
  for (let i = 0; i < pages.length; i++) { const q = await greyPage(pages[i], ppc), o = tileAt(T, i), m = T.framed ? 3 : 0, x0 = Math.round(o.x * ppc), y0 = Math.round(o.y * ppc), bx = Math.round(T.box.x * ppc), by = Math.round(T.box.y * ppc); for (let y = m; y < T.box.h * ppc - m; y++) for (let x = m; x < T.box.w * ppc - m; x++) { const X = x0 + x, Y = y0 + y, sx = bx + x, sy = by + y; if (X < W && Y < H && sx < q.W && sy < q.H && sx >= 0 && sy >= 0) G[Y * W + X] = q.G[sy * q.W + sx]; } }
  return {G, W, H, ppc};
}
const toPiece = (f, pages) => ({V: f.V, circle: f.circle, pages, texts: [], marks: []});
async function analyse(I, say) {
  const pages = I.pages.map(P => ({...P, segs: P.segs.filter(s => !s.layer || I.layers.find(l => l.id === s.layer)?.on !== false)})), all = [], loose = [];
  let T = null;
  if (I.mode === 'auto') T = findTiles(pages); else if (I.mode === 'big') { const n = Math.max(1, Math.min(pages.length, I.last) - I.first + 1); T = findTiles(pages.slice(I.first - 1, I.first - 1 + n)); T = {...(T || {box: {x: 0, y: 0, w: pages[0].w, h: pages[0].h}, down: false}), from: I.first - 1, n, cols: Math.min(n, I.cols)}; }
  I.tiles = T; const sheets = [];
  pages.forEach((P, i) => { if (T && i >= T.from && i < T.from + T.n) { if (i === T.from) sheets.push({P: pages.slice(T.from, T.from + T.n), T}); } else sheets.push({P: [P]}); });
  for (const S of sheets) {                        // put the lines and words of one sheet together
    const box = S.T?.box; S.w = S.T ? box.w * S.T.cols : S.P[0].w; S.h = S.T ? box.h * Math.ceil(S.T.n / S.T.cols) : S.P[0].h; S.nos = S.P.map(p => p.n);
    const mv = (i, q) => { const o = tileAt(S.T, i); return [q[0] - box.x + o.x, q[1] - box.y + o.y]; };
    S.segs = !S.T ? S.P[0].segs : S.P.flatMap((p, i) => p.segs.filter(s => { const b = bbox(s.pts); return !(S.T.framed && Math.abs(b.w - box.w) + Math.abs(b.h - box.h) < .3); }).flatMap(s => clipLine(s, box)).map(s => ({...s, pts: s.pts.map(q => mv(i, q))})));
    S.lines = !S.T ? S.P[0].lines : S.P.flatMap((p, i) => p.lines.filter(l => l.x > box.x && l.y > box.y && l.x < box.x + box.w && l.y < box.y + box.h).map(l => { const q = mv(i, [l.x, l.y]); return {...l, x: q[0], y: q[1]}; }));
    S.groups = S.segs.length ? sheetLoops(chain(S.segs, S.T ? .12 : .06), S.w, S.h) : [];
    S.img = Math.max(...S.P.map(p => p.img));
  }
  const drawn = sheets.some(S => S.groups.length);
  for (const [si, S] of sheets.entries()) {
    say(`Looking for pieces, sheet ${si + 1} of ${sheets.length}`, .3 + .6 * si / sheets.length); await pause(); if (I.stop) throw new Error('stop');
    let mine = []; const where = S.T ? [S.nos[0]] : S.nos;
    if (S.groups.length) {
      mine = S.groups.map(g => { const f = g.sizes.map(l => fitOutline(l.pts)).filter(Boolean); return f.length ? {...toPiece(f[0], where), sizes: f, sa: g.sa, ring: g.sizes[0].pts} : null; }).filter(Boolean);
      for (const l of S.lines) { const p = mine.filter(p => inside(p.ring, l.x, l.y)).sort((a, b) => Math.abs(area(a.ring)) - Math.abs(area(b.ring)))[0]; if (!p) loose.push(l); else if (l.s.trim().length <= 3 && p.V.some((v, k) => { const w = p.V[(k + 1) % p.V.length]; return v.dash && offLine([l.x, l.y], [v.x, v.y], [w.x, w.y]) < 2.2; })) p.marks.push({s: l.s.trim(), x: l.x, y: l.y}); else p.texts.push(l); }
    } else if (!drawn || S.img > .5) {
      const G = await greySheet(S.P, S.T), nz = 1 / G.ppc;
      mine = traceScan(G.G, G.W, G.H, G.ppc).map(l => { const f = fitOutline(l.pts, nz); if (!f) return null; if (f.circle) f.circle -= l.lw / 2; else { f.V = shrink(f.V, l.lw / 2); f.raw = bbox(f.V.map(v => [v.x, v.y])); f.V.forEach((p, i) => p.dash = !p.d && dashed(G.G, G.W, G.H, G.ppc, p, f.V[(i + 1) % f.V.length])); f.V = onGrid(f.V); } return {...toPiece(f, where), sizes: [f], raw: f.raw, scan: true}; }).filter(Boolean);
      if (S.lines.length) { for (const l of S.lines) { const p = mine.find(p => !p.circle && inside(p.V.map(v => [v.x, v.y]), l.x, l.y)); if (p) p.texts.push(l); else loose.push(l); } }
      else if (I.words && (mine.length || (S.img > .3 && (I.noted = (I.noted || 0) + 1) <= 3))) {
        try { if (mine.length) await readScanWords(G, mine); else { const B = letters(G.G, G.W, G.H, G.ppc); if (B.length > 20) loose.push(...ocrLines(await Ocr.read(lettersCanvas(G, B, 0, 2), 3), G.ppc * 2)); } } catch (e) { console.error(e); I.words = false; I.noWords = true; }
      }
    } else loose.push(...S.lines);
    all.push(...mine);
  }
  Ocr.close();
  /* the test square tells whether the scale is right */
  I.test = null; const keep = [];
  for (const p of all) {
    const b = p.circle ? {w: p.circle * 2, h: p.circle * 2} : p.raw || bbox(p.V.map(v => [v.x, v.y])), t = p.texts.map(l => l.s).join(' ');
    if (Math.abs(b.w - b.h) < .6 && b.w < 16 && (/test|check|control|schaal|scale|square|vierkant|kalibr|calibr/i.test(t) || (p.V.length === 4 && t.length < 30 && /^\D{0,4}\d+([.,]\d)?\s*(x\s*\d+([.,]\d)?\s*)?(cm|mm|in|inch|")\W*$/i.test(t.trim())))) {
      const v = [...fixOne(t).matchAll(new RegExp(`${NUM}\\s*${UN}?`, 'gi'))].flatMap(m => m[2] ? [number(m[1]) * UNIT[m[2].toLowerCase()]] : [number(m[1]), number(m[1]) * 2.54]).filter(v => v > 1 && Math.abs(v / b.w - 1) < .3).sort((a, c) => Math.abs(a / b.w - 1) - Math.abs(c / b.w - 1))[0];
      if (v && !I.test) I.test = {is: b.w, want: v, scan: p.scan}; continue;
    }
    keep.push(p);
  }
  if (I.test) I.test.ok = Math.abs(I.test.want - I.test.is) < (I.test.scan ? .09 : .02); I.k = !I.test || I.test.ok ? 1 : I.test.want / I.test.is;
  for (const p of keep) p.words = readWords(p.texts);
  const loners = keep.filter(p => p.circle || p.words.fold), joined = autoJoin(keep.filter(p => !loners.includes(p)));
  const real = p => { const b = p.circle ? {w: p.circle * 2, h: p.circle * 2} : bbox(p.V.map(v => [v.x, v.y])); return p.circle > .5 || (p.V.length > 2 && isFinite(b.w + b.h) && Math.min(b.w, b.h) > .8); };
  I.pieces = [...joined, ...loners].filter(real).sort((a, b) => a.pages[0] - b.pages[0]).map(newCard);
  const text = [...loose, ...keep.flatMap(p => p.texts)].map(l => l.s).join('\n'), sw = seamWords(text); I.found = sw; I.sa = sw?.sa ?? 1; I.line = sw?.included === false ? 'sew' : 'cut';
  const listed = cutList(loose); for (const c of listed) I.pieces.push({id: uid() + I.pieces.length, V: [[0, 0], [c.w, 0], [c.w, c.h], [0, c.h]].map(([x, y]) => ({x, y, d: 0, dash: false})), pages: [], name: c.name, main: c.lining ? 0 : c.n, lining: c.lining ? c.n : 0, use: c.sure && !joined.length && !loners.length, written: true, k1: true});
  const N = shortNames(I.pieces.map(p => p.name)); I.pieces.forEach((p, i) => { p.name = N[i] || `Piece ${i + 1}`; }); const L = I.pieces.filter(p => shortLabel(p.name) && !p.written);
  if (N.filter(Boolean).length > 2 && L.length > 2 && L.length === I.pieces.length) I.pieces.sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));      // A, B, C, as in the PDF
}
function newCard(p) {
  const W = (p.from || [p]).map(q => q.words || readWords(q.texts)), c = {...p, id: uid() + Math.random().toString(36).slice(2, 5), name: W.find(w => w.name)?.name || '', main: Math.max(...W.map(w => w.main)), lining: Math.max(...W.map(w => w.lining)), pic: (p.from || [p]).find(q => q.pic)?.pic || '', pair: W.some(w => w.pair), use: true, size: 0, note: W.map((w, i) => (p.from || [p])[i].texts.map(l => l.s.trim().replace(/^[-–•*]\s*/, '')).filter(t => /[a-z0-9]/i.test(t)).join(' · ')).filter(Boolean).join(' · ').slice(0, 300)};
  if (!c.main && !c.lining) c.main = 1;
  if (p.scan || p.from?.some(q => q.scan)) roundOff(c);
  if (W.some(w => w.fold) && !c.circle) {          // the straight edge nearest to the word "fold"
    const t = p.texts.find(l => /\bfold\b|vouw|stoffbruch|pliure/i.test(l.s)), b = bbox(c.V.map(v => [v.x, v.y])); let best = -1e9;
    c.V.forEach((v, k) => { const w = c.V[(k + 1) % c.V.length], L = edgeLen(c.V, k); if (Math.abs(v.d || 0) > .02 || L < 2 || !foldable(c.V, k)) return; const far = t?.x === undefined ? 0 : Math.hypot(t.x - Math.max(Math.min(v.x, w.x), Math.min(Math.max(v.x, w.x), t.x)), t.y - Math.max(Math.min(v.y, w.y), Math.min(Math.max(v.y, w.y), t.y))), s = L / Math.max(b.w, b.h) * 2 - far * .6 + (v.dash ? 1.5 : 0); if (s > best) { best = s; c.fold = k; } });
  }
  if (!c.name && Math.max(...(c.circle ? [c.circle * 2] : Object.values(bbox(c.V.map(v => [v.x, v.y]))).slice(2))) < 5) c.use = false;      // more likely a symbol than cloth
  return c;
}
const foldable = (V, k) => { const a = V[k], b = V[(k + 1) % V.length], o = ringV(V), N = normal(a, b); return V.every(p => ((p.x - a.x) * N.x + (p.y - a.y) * N.y) * o < .05); };
const onGrid = V => { const x = Math.min(...V.map(p => p.x)), y = Math.min(...V.map(p => p.y)); return V.map(p => ({...p, x: x + r1(p.x - x), y: y + r1(p.y - y), r: p.r ? r1(p.r) : p.r})); };      // a scan is good to about half a millimetre
function roundOff(c) { if (c.circle) { c.circle = Math.round(c.circle * 20) / 20; return; } const x = Math.min(...c.V.map(p => p.x)), y = Math.min(...c.V.map(p => p.y)); c.V = c.V.map(p => ({...p, x: r1(p.x - x), y: r1(p.y - y), r: p.r ? r1(p.r) : p.r})); c.marks = c.marks?.map(m => ({...m, x: m.x - x, y: m.y - y})); }
/* ---------- screen ---------- */
function importStart(target) {
  IMP = {target, stop: false};
  dialog(`<h2>Pattern from a PDF</h2><p>Choose a sewing pattern. The app looks for the pieces, joins sheets that belong together and reads the names and numbers. You check everything before it is saved.</p>
    <label class="btn pri file">Choose a PDF<input type="file" id="pdfin" accept="application/pdf,.pdf" hidden></label><p class="muted">The file stays on this device. Scanned patterns take about a minute.</p>`);
  $('#dlg').classList.add('imp'); $('#dlg').addEventListener('close', () => { $('#dlg').classList.remove('imp'); if (IMP) IMP.stop = true; Ocr.close(); IMP?.doc?.destroy?.(); IMP = null; }, {once: true});
}
async function importFile(file) {
  const I = IMP; if (!file || !I) return;
  const say = (t, k = 0) => { if (IMP !== I) return; const e = $('#impsay'); if (e) { e.textContent = t; $('#impbar').value = k; } else dialog(`<h2>Reading ${esc(file.name)}</h2><p id="impsay" role="status">${esc(t)}</p><progress id="impbar" max="1" value="${k}"></progress>`); };
  I.say = say; say('Opening the file');
  const fail = m => { if (IMP === I) dialog(`<h2>This did not work</h2><p>${m}</p>`, [['Choose another PDF', () => { $('#dlg').close(); setTimeout(() => importStart(I.target)); }]]); };
  try {
    const lib = await getPdfLib(); I.task = lib.getDocument({data: new Uint8Array(await file.arrayBuffer())}); const pdf = I.doc = await I.task.promise; I.doc.destroy ??= () => I.task.destroy();
    const oc = await pdf.getOptionalContentConfig().catch(() => null); I.layers = oc ? [...oc].map(([id, g]) => ({id, name: g.name || 'Layer', on: g.visible !== false})) : [];
    I.pages = []; I.total = pdf.numPages; const n = Math.min(80, pdf.numPages);
    for (let i = 1; i <= n; i++) { say(`Reading page ${i} of ${n}`, .3 * i / n); I.pages.push(await readPage(pdf, i, lib.OPS, {moveTo: 0, lineTo: 1, curveTo: 2, quadraticCurveTo: 3, closePath: 4})); if (I.stop) return; }
    Object.assign(I, {name: cleanTitle(file.name.replace(/\.pdf$/i, '').replace(/_+/g, ' ')).slice(0, 60) || 'Pattern', file: file.name, mode: 'auto', words: true, first: 1, last: n, cols: 4}); await rerun(I);
  } catch (e) {
    if (I.stop || e.message === 'stop') return; console.error(e);
    fail(e.name === 'PasswordException' ? 'This PDF is locked with a password. Save a copy without one and try again.' : e.message === 'offline' ? 'The PDF reader could not be loaded. Connect to the internet and try again.' : e.name === 'InvalidPDFException' ? 'This file is not a PDF, or it is damaged.' : 'The app could not read this PDF.');
  }
}
async function rerun(I) { I.sel = I.join = null; I.noted = 0; await analyse(I, I.say); if (IMP !== I) return; if (I.tiles && I.mode === 'auto') Object.assign(I, {first: I.tiles.from + 1, last: I.tiles.from + I.tiles.n, cols: I.tiles.cols}); impDraw(); }
const impK = p => IMP.k * (IMP.k2 || 1) * 1, pieceK = p => p.written ? 1 : impK(p);
const impShape = (p, keep = {}) => outlineShape({...p, k: pieceK(p)}, {id: p.id, name: p.name, sa: 0, add: false, ...keep});
function impCard(p, i) {
  let s, g; try { s = impShape(p); g = flatten(s); } catch { return ''; }
  const b = bbox(g.poly), u = Math.max(b.w, b.h) / 100, n = p.V.length, pick = p.fold == null && !p.circle, on = IMP.sel?.id === p.id ? IMP.sel.k : -1, M = Math.max(b.w, b.h) * .06 + .3;
  const len = on >= 0 ? r1(edgeLen(p.V, on) * pieceK(p)) : 0;
  return `<article class="impc${p.use ? '' : ' offc'}" data-ip="${i}"><header><label class="chk"><input type="checkbox" data-if="use" ${p.use ? 'checked' : ''}><b>Use this piece</b></label><small>${p.written ? 'size from the text' : 'page ' + p.pages.join(' + ')}</small></header>
    <svg viewBox="${b.x - M} ${b.y - M} ${b.w + M * 2} ${b.h + M * 2}" role="img" aria-label="${esc(p.name)}"><path d="${pathD(g.poly)}Z" class="impf" style="stroke-width:${u}"/>${s.mirror && !p.circle ? `<path d="M0 ${b.y}V${b.y + b.h}" class="fold" style="stroke-width:${u};stroke-dasharray:${u * 3} ${u * 2}"/>` : ''}
      ${pick ? g.edges.map(e => { const k = e.k === 'b' ? n - 1 : +e.k; return `<path d="${pathD(e.pts)}" class="ed${k === on ? ' on' : ''}" style="stroke-width:${u * 2.4};${k === on ? '' : 'opacity:0'}"/><path d="${pathD(e.pts)}" class="hit" data-ie="${k}" style="stroke-width:${u * 9}"/>`; }).join('') : ''}${p.name ? (o => `<text x="${o.x}" y="${o.y + o.size * .36}" font-size="${o.size}" text-anchor="middle" class="onpc">${esc(o.text)}</text>`)(nameOn(g.poly, p.name, u * 11)) : ''}</svg>
    ${on >= 0 ? `<div class="selbar"><b>Edge, ${len} cm</b>${p.V[on].d || !foldable(p.V, on) ? '' : '<button data-act="ifold">Cut on the fold here</button>'}${p.V[on].d ? '' : '<button data-act="ijoin">Tape to another edge</button>'}</div>` : ''}
    <p class="impsz">${r1(b.w)} × ${r1(b.h)} cm${s.mirror && !p.circle ? ', unfolded' : ''}</p><label class="f">Name<input data-if="name" value="${esc(p.name)}" maxlength="40"></label>${p.pic ? `<p class="note">Label in the PDF:</p><img class="lblpic" src="${p.pic}" alt="${esc(p.note)}">` : p.note ? `<p class="note">In the PDF: ${esc(p.note)}</p>` : ''}
    <div class="row"><label class="f">Main fabric<input type="number" data-if="main" min="0" max="40" value="${p.main}"></label><label class="f">Lining<input type="number" data-if="lining" min="0" max="40" value="${p.lining}"></label></div>
    <div class="tools">${p.fold != null ? '<button data-act="iunfold">Not on the fold</button>' : ''}${p.from ? '<button data-act="iapart">Take sheets apart</button>' : ''}</div></article>`;
}
function impDraw() {
  const I = IMP, n = I.pieces.filter(p => p.use).length, y = $('#dlg').scrollTop, sizes = Math.max(0, ...I.pieces.map(p => p.sizes?.length || 0)), t = I.test, ref = I.pieces.find(p => !p.written && p.use) || I.pieces.find(p => !p.written), rw = ref && (() => { try { return r1(bbox(flatten(impShape(ref)).poly).w); } catch { return 0; } })();
  const joins = I.pieces.filter(p => p.from).length, msg = [];
  if (!I.pieces.length) msg.push('No closed outlines were found. This can happen with photos, very faint lines, or a tutorial without pattern pieces. Try the page settings below, or draw the pieces yourself.');
  if (t) msg.push(t.ok ? `The test square is ${r1(t.want)} cm, as it should be.` : `The test square should be ${r1(t.want)} cm but measures ${r1(t.is)} cm, so all sizes were corrected.`); else if (I.pieces.some(p => !p.written)) msg.push('No test square was found. Compare one size with the pattern before you cut.');
  if (I.tiles) msg.push(`Pages ${I.tiles.from + 1} to ${I.tiles.from + I.tiles.n} were put together as one big sheet, ${I.tiles.cols} across.`);
  if (joins) msg.push(`${joins} ${joins > 1 ? 'pieces were' : 'piece was'} spread over several sheets and taped together.`);
  if (I.noWords) msg.push('The names on the scanned pages could not be read. Fill them in from the picture of each label, or tap “Read again” below.');
  if (I.total > I.pages.length) msg.push(`Only the first ${I.pages.length} of ${I.total} pages were read.`);
  const opt = (v, c, n) => `<option value="${v}" ${v === c ? 'selected' : ''}>${n}</option>`;
  dialog(`<h2>${I.pieces.length ? 'Check the pieces' : 'No pieces found'}</h2>${msg.map(m => `<p>${esc(m)}</p>`).join('')}
    ${I.pieces.length ? `<div class="impset">${I.target ? '' : `<label class="f grow">Name of the design<input data-ig="name" value="${esc(I.name)}" maxlength="90"></label>`}<label class="f">The lines in the PDF are<select data-ig="line">${opt('cut', I.line, 'cutting lines')}${opt('sew', I.line, 'sewing lines')}</select></label><label class="f">Seam allowance, cm<input type="number" data-ig="sa" min="0" max="10" step="any" value="${I.sa}"></label>
      ${sizes > 1 ? `<label class="f">Size<select data-ig="size">${Array.from({length: sizes}, (_, i) => opt(i, I.size || 0, i ? (i === sizes - 1 ? 'Smallest line' : `Line ${i + 1} from the outside`) : 'Outermost line')).join('')}</select></label>` : ''}${ref ? `<label class="f">Width of “${esc(ref.name)}”, cm<input type="number" data-ig="width" min="1" max="300" step="any" value="${rw}"></label>` : ''}</div>
      <p class="muted">${I.found?.sa ? `The PDF mentions a seam allowance of ${I.found.sa} cm${I.found.included === false ? ', to be added' : I.found.included ? ', already included' : ''}. ` : ''}Tap an edge to tape it to another sheet or to cut it on the fold. Is the scale wrong? Correct the width and every piece follows.</p>
      ${I.join ? '<p class="alert impj" role="status">Now tap the edge it is taped to. <button data-act="ijoinx">Cancel</button></p>' : ''}<div class="impg">${I.pieces.map(impCard).join('')}</div>` : ''}
    <details ${I.pieces.length ? '' : 'open'}><summary>How the pages are read</summary><div class="impset"><label class="f">Pages<select data-ig="mode">${opt('auto', I.mode, 'find out automatically')}${opt('each', I.mode, 'every page on its own')}${opt('big', I.mode, 'one big sheet over several pages')}</select></label>${I.mode === 'big' ? [['first', 'First page'], ['last', 'Last page'], ['cols', 'Pages across']].map(([k, n]) => `<label class="f">${n}<input type="number" data-ig="${k}" min="1" max="${k === 'cols' ? 40 : I.pages.length}" value="${I[k]}"></label>`).join('') : ''}</div>
      ${I.layers.length > 1 ? `<p>Layers, often one per size:</p>${I.layers.map((l, i) => `<label class="chk"><input type="checkbox" data-il="${i}" ${l.on ? 'checked' : ''}>${esc(l.name)}</label>`).join('')}` : ''}<div class="tools"><button data-act="iagain">Read again</button></div></details>`,
    I.pieces.length ? [[n ? `${I.target ? 'Add' : 'Make design with'} ${n} ${n > 1 ? 'pieces' : 'piece'}` : 'Choose a piece', impSave, !n]] : []);
  $('#dlg').scrollTop = y;
}
function impSave() {
  const I = IMP, use = I.pieces.filter(p => p.use && (p.main || p.lining)); if (!use.length) return toast('Every chosen piece has a count of 0.');
  const S = [], pairs = [], names = new Set((I.target ? getDesign(I.target)?.shapes || [] : []).map(s => s.name)), free = n => { let x = n.slice(0, 40), i = 2; while (names.has(x)) x = `${n.slice(0, 36)} ${i++}`; names.add(x); return x; };
  for (const p of use) {
    const keep = {sa: p.sa || I.sa, add: !p.sa && I.line === 'sew', pair: p.pair, note: p.note}, mk = (fab, qty, name) => { const s = impShape(p, {...keep, id: uid() + S.length, fab, qty, name: free(name)}); S.push(s); return s; };
    const a = p.main && mk('main', p.main, p.name), b = p.lining && mk('lining', p.lining, a ? `${p.name.slice(0, 32)} lining` : p.name); if (a && b) pairs.push([a, b]);
  }
  const put = d => { d.shapes.push(...S); for (const [a, b] of pairs) for (const id in a.par) if (b.par[id]) setLink(d, [`q:${a.id}.${id}`, `q:${b.id}.${id}`], 'same', `q:${a.id}.${id}`); };
  const note = `Made from the PDF “${I.file.replace(/[\[\]`*{}|]/g, ' ')}” on ${new Date().toLocaleDateString()}. Darts, notches, folds and other marks inside the pieces were not taken over, so keep the PDF at hand.`, target = I.target; $('#dlg').close(); userEdit(); stopDraw(); UI.shape = S[0].id;
  if (target) { const d = getDesign(target); change(d, d => { put(d); d.notes = [d.notes, note].filter(Boolean).join('\n\n'); }, true); }
  else { const d = newDesign('free', I.name); d.main.color = '#2f6fb0'; put(d); d.notes = note; Object.assign(d, normDesign(d)); saveDesign(d); UI.startDraw = false; go('design-' + d.id); }
  toast(`${S.length} ${S.length > 1 ? 'pieces' : 'piece'} added. Every size is now a slider.`);
}
const impOf = b => IMP.pieces[+b.closest('[data-ip]').dataset.ip];
Object.assign(A, {
  pdf: b => { flush(); importStart(b.dataset.id === 'here' ? curDesign()?.id : null); },
  ifold: b => { impOf(b).fold = IMP.sel.k; IMP.sel = null; impDraw(); },
  iunfold: b => { impOf(b).fold = null; impDraw(); },
  ijoin: () => { IMP.join = IMP.sel; impDraw(); }, ijoinx: () => { IMP.join = IMP.sel = null; impDraw(); },
  iapart: b => { const p = impOf(b), i = IMP.pieces.indexOf(p); IMP.pieces.splice(i, 1, ...p.from.map((q, j) => { const c = newCard(q); return {...c, name: `${p.name}, sheet ${j + 1}`}; })); IMP.sel = null; impDraw(); },
  iagain: async () => { const I = IMP; if (I.busy) return; I.busy = true; I.words = true; I.noWords = false; I.k2 = 1; dialog(`<h2>Reading again</h2><p id="impsay" role="status"></p><progress id="impbar" max="1" value="0"></progress>`); try { await rerun(I); } catch (e) { if (!I.stop) { console.error(e); toast('That did not work with these settings.'); I.mode = 'auto'; I.pieces ||= []; impDraw(); } } I.busy = false; },
});
$('#dlg').addEventListener('click', e => {
  const h = IMP?.pieces && e.target.closest('[data-ie]'); if (!h) return;
  const p = impOf(h), k = +h.dataset.ie, J = IMP.join;
  if (J) {
    const q = IMP.pieces.find(x => x.id === J.id); if (!q || q === p) return toast('Tap an edge of another piece.');
    if (p.V[k].d) return toast('Only straight edges can be taped together.');
    const d = Math.abs(edgeLen(p.V, k) - edgeLen(q.V, J.k)); if (d > .5) return toast(`These edges differ ${r1(d)} cm in length, so they do not belong together.`);
    const m = mergePieces({...q, marks: q.marks || []}, J.k, {...p, marks: p.marks || []}, k), c = {...newCard(m), name: (q.name || p.name).replace(/, sheet \d+$/, ''), main: Math.max(q.main, p.main), lining: Math.max(q.lining, p.lining)};
    IMP.pieces = IMP.pieces.filter(x => x !== p).map(x => x === q ? c : x); IMP.join = IMP.sel = null; return impDraw();
  }
  IMP.sel = IMP.sel?.id === p.id && IMP.sel.k === k ? null : {id: p.id, k}; impDraw();
});
$('#dlg').addEventListener('change', e => {
  const t = e.target, I = IMP; if (!I) return;
  if (t.id === 'pdfin') return importFile(t.files[0]);
  if (t.dataset.il) { I.layers[+t.dataset.il].on = t.checked; return; }
  if (t.dataset.if) { const p = impOf(t), k = t.dataset.if; if (k === 'use') p.use = t.checked; else if (k === 'name') p.name = t.value.trim() || p.name; else p[k] = Math.round(num(t.value, 0, 40, 0)); return impDraw(); }
  const k = t.dataset.ig; if (!k) return;
  if (k === 'name') { I.name = cleanTitle(t.value) || I.name; t.value = I.name; }
  else if (k === 'line') I.line = t.value; else if (k === 'sa') I.sa = num(t.value, 0, 10, 1);
  else if (k === 'size') { I.size = +t.value; for (const p of I.pieces) if (p.sizes?.length > 1) { const f = p.sizes[Math.min(I.size, p.sizes.length - 1)]; p.V = f.V; p.circle = f.circle; if (p.fold != null && p.fold >= p.V.length) p.fold = null; } impDraw(); }
  else if (k === 'width') { const ref = I.pieces.find(p => !p.written && p.use) || I.pieces.find(p => !p.written), w = bbox(flatten(impShape(ref)).poly).w, v = num(t.value, 1, 300, 0); if (v && w) I.k2 = (I.k2 || 1) * v / w; impDraw(); }
  else if (k === 'mode') { I.mode = t.value; impDraw(); } else I[k] = Math.max(1, Math.round(+t.value) || 1);
});
