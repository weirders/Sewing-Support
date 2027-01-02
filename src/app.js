/* Sewing bench: wiki, stitch chooser and design studio */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const framed = (() => { try { return self !== top; } catch { return true; } })();
const when = t => new Date(t).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const UI = {editing: null, undo: {}, q: '', tag: ''};
let meta = {fab: 'm', seeded: [], last: ''};
const saveMeta = () => Store.set('meta', meta);
const pages = () => Store.list('page:'), designs = () => Store.list('design:');
const getPage = id => Store.get('page:' + id), getDesign = id => Store.get('design:' + id);
const touch = () => { meta.changed = Date.now(); saveMeta(); };
const savePage = p => { p.updated = Date.now(); touch(); return Store.set('page:' + p.id, p); };
const saveDesign = d => { d.updated = Date.now(); touch(); return Store.set('design:' + d.id, d); };

/* ---------- links ---------- */
const linkables = () => [...pages().map(p => ({kind: 'page', id: p.id, title: p.title, aliases: p.aliases || [], tag: p.tag})),
  ...designs().map(d => ({kind: 'design', id: d.id, title: d.name, aliases: [], tag: 'Design'}))];
function resolve(title) {
  const n = norm(title), L = linkables();
  return L.find(x => norm(x.title) === n) || L.find(x => x.aliases.some(a => norm(a) === n));
}
const LINK = /\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]+))?\]\]/g;
const stripCode = s => s.replace(/`[^`\n]*`/g, '');
function linksTo(item) {
  return [...pages().map(p => ({kind: 'page', id: p.id, title: p.title, text: p.body})), ...designs().map(d => ({kind: 'design', id: d.id, title: d.name, text: d.notes || ''}))]
    .filter(x => x.id !== item.id && [...stripCode(x.text).matchAll(LINK)].some(m => resolve(m[1])?.id === item.id));
}
function renameLinks(from, to) {
  const n = norm(from), fix = s => s.replace(LINK, (m, t, l) => norm(t) === n ? `[[${to}${l ? '|' + l : ''}]]` : m);
  for (const p of pages()) { const b = fix(p.body); if (b !== p.body) { p.body = b; p.touched = true; savePage(p); } }
  for (const d of designs()) if (d.notes) { const b = fix(d.notes); if (b !== d.notes) { d.notes = b; saveDesign(d); } }
}
const cleanTitle = s => s.replace(/[\[\]|\n`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
const freeTitle = (t, id) => { let x = t, i = 2; while ((r => r && r.id !== id)(resolve(x))) x = `${t} ${i++}`; return x; };

/* ---------- text to HTML ---------- */
function inline(s) {
  const keep = [], hold = h => `\u0000${keep.push(h) - 1}\u0000`;
  s = s.replace(/\u0000/g, '');
  s = s.replace(/`([^`]+)`/g, (m, c) => hold(`<code>${esc(c)}</code>`));
  s = s.replace(/!\[\[photo:([a-z0-9]+)\]\]/g, (m, id) => { const i = Store.get('img:' + id); return hold(i ? `<img class="photo" src="${esc(i.src)}" alt="Photo">` : '<span class="muted">Photo missing</span>'); });
  s = s.replace(LINK, (m, t, l) => {
    const r = resolve(t);
    return hold(r ? `<a class="wl" href="#${r.kind}-${esc(r.id)}">${esc(l || t)}</a>` : `<button class="wl new" data-act="newpage" data-title="${esc(cleanTitle(t))}" title="Create this page">${esc(l || t)}</button>`);
  });
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => hold(`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`));
  s = s.replace(/https?:\/\/[^\s<>()\u0000]+[^\s<>().,;:!?\u0000]/g, u => hold(`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`));
  s = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*([^*\n]+)\*(?!\w)/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[i]);
}
function embed(kind, arg) {
  const a = arg.split(',').map(x => x.trim());
  if (kind === 'job') { const j = JOBS.find(j => j.id === a[0]); if (j) return choices(j, FAB.some(f => f.id === a[1]) ? a[1] : null); }
  if (kind === 'stitch' && ST[a[0]]) return `<div class="embed">${stitchLine(ST[a[0]])}</div>`;
  if (kind === 'set') {
    let job = a.length === 3 ? JOBS.find(j => j.id === a[0]) : null, s = a.at(-2);
    const f = a.at(-1), op = (job || JOBS.find(j => j.opts.some(x => x.s === s)))?.opts.find(x => x.s === s);
    if (op) return dialCard(settings(op, f));
  }
  return `<p class="muted">Unknown block: ${esc(kind + ':' + arg)}</p>`;
}
function md(src) {
  const L = src.split('\n'); let out = '', i = 0;
  const cells = l => l.trim().replace(/^\||\|$/g, '').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '[[$1\u0001$2]]').split('|').map(c => c.trim().replace(/\u0001/g, '|'));
  while (i < L.length) {
    const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if (m = l.match(/^\{\{(\w+):([^}]+)\}\}\s*$/)) { out += embed(m[1], m[2]); i++; continue; }
    if (m = l.match(/^(#{1,3})\s+(.*)/)) { out += `<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`; i++; continue; }
    if (/^\s*\|.*\|/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(L[i + 1] || '')) {
      const head = cells(l); i += 2; let rows = '';
      while (i < L.length && /^\s*\|/.test(L[i])) rows += `<tr>${cells(L[i++]).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`;
      out += `<div class="scroll"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`; continue;
    }
    if (/^>\s?/.test(l)) { const q = []; while (i < L.length && /^>\s?/.test(L[i])) q.push(L[i++].replace(/^>\s?/, '')); out += `<blockquote>${q.map(inline).join('<br>')}</blockquote>`; continue; }
    if (/^\s*([-*]|\d+[.)])\s+/.test(l)) {
      const ol = /^\s*\d/.test(l), re = ol ? /^\s*\d+[.)]\s+(.*)/ : /^\s*[-*]\s+(.*)/; let li = '';
      while (i < L.length && (m = L[i].match(re))) {
        const c = m[1].match(/^\[([ xX])\]\s+(.*)/);
        li += c ? `<li class="task"><label><input type="checkbox" data-line="${i}" ${c[1] !== ' ' ? 'checked' : ''}><span>${inline(c[2])}</span></label></li>` : `<li>${inline(m[1])}</li>`; i++;
      }
      out += ol ? `<ol>${li}</ol>` : `<ul>${li}</ul>`; continue;
    }
    const para = [l]; i++;
    while (i < L.length && L[i].trim() && !/^(#{1,3}\s|>|\s*[-*]\s|\s*\d+[.)]\s|\{\{|\s*\|)/.test(L[i])) para.push(L[i++]);
    out += `<p>${para.map(inline).join('<br>')}</p>`;
  }
  return out;
}

/* ---------- stitches ---------- */
const RANK = {B: ['Best choice', 'best'], O: ['Also works', 'ok'], x: ['Avoid', 'no']};
function trio(id) {
  const n = +id.slice(1);
  return `<span class="trio">${['A', 'B', 'C'].filter(r => ST[r + n]).map(r => `<span class="${r + n === id ? 'on' : ''}">${stitchSVG(r + n, 54)}<small>${r === 'A' ? '0–4' : ROWS[r]}</small></span>`).join('')}</span>`;
}
function dialCard(s) {
  const st = ST[s.s];
  return `<div class="dial">
    <div class="pick">${trio(s.s)}<p><b>${esc(st.name)}</b><small>${esc(st.nl)}</small><small>Click ${st.pos} on the big dial</small></p></div>
    <dl><div><dt>Length</dt><dd>${esc(s.len)}</dd></div><div><dt>Width</dt><dd>${esc(s.wid)}</dd></div><div><dt>Tension</dt><dd>${esc(s.tens)}</dd></div><div><dt>Needle position</dt><dd>${esc(s.pos)}</dd></div><div><dt>Foot</dt><dd>${esc(s.foot)}</dd></div><div><dt>Needle</dt><dd>${esc(s.needle)}</dd></div>${s.slow ? '<div><dt>Speed slider</dt><dd>Left, slow</dd></div>' : ''}</dl></div>`;
}
const stitchLine = s => `<a class="sline" href="#stitch-${s.id}">${stitchSVG(s.id, 48)}<span><b>${esc(s.name)}</b><small>${esc(s.nl)}</small>${esc(s.use)}</span></a>`;
const fabPick = f => `<div class="seg" role="group" aria-label="Fabric">${FAB.map(x => `<button data-act="fab" data-id="${x.id}" aria-pressed="${x.id === f}">${esc(x.name)}</button>`).join('')}</div>`;
function choices(j, fixed, full) {
  const f = fixed || meta.fab, fi = FAB.findIndex(x => x.id === f), F = FAB[fi];
  const list = j.opts.map(op => ({op, r: op.rank[fi]})).filter(x => x.r !== '-').sort((a, b) => 'BOx'.indexOf(a.r) - 'BOx'.indexOf(b.r));
  return `<section class="choices">${full ? '' : `<h3><a href="#job-${j.id}">${esc(j.name)}</a> <small>${fixed ? 'in ' + esc(F.name.toLowerCase()) + ' fabric' : ''}</small></h3>`}
    ${fixed ? '' : fabPick(f)}<p class="muted eg">${esc(F.name)}: ${esc(F.eg)}. Needle: ${esc(F.needle)}.</p>
    ${list.length ? `<div class="opts">${list.map(({op, r}) => { const s = settings(op, f), st = ST[op.s]; return `<article class="opt ${RANK[r][1]}">
      <header><span class="rank">${RANK[r][0]}</span></header>
      <div class="who"><a href="#stitch-${st.id}" aria-label="${esc(st.name)}">${stitchSVG(st.id, 84)}</a><div><h4>${esc(st.name)}</h4><small>${esc(st.nl)}</small><p>${esc(op.why)}</p></div></div>
      ${r === 'x' ? '' : `<dl><div><dt>Stitch dial</dt><dd>Click ${st.pos}, ${st.row === 'A' ? 'left' : st.row === 'B' ? 'middle' : 'right'}</dd></div><div><dt>Length</dt><dd>${esc(s.len)}</dd></div><div><dt>Width</dt><dd>${esc(s.wid)}</dd></div><div><dt>Tension</dt><dd>${esc(s.tens)}</dd></div>${s.pos !== 'centre' ? `<div><dt>Needle position</dt><dd>${esc(s.pos)}</dd></div>` : ''}<div><dt>Foot</dt><dd>${esc(s.foot)}</dd></div></dl>`}
      <footer>${op.src ? `Manual page ${op.src}` : 'General practice, test on a scrap'}</footer></article>`; }).join('')}</div>`
      : `<p class="none">${esc(j.none?.[f] || 'No machine stitch suits this job in this fabric.')}</p>`}</section>`;
}
function stitchesView(jobId, stId) {
  const j = JOBS.find(x => x.id === jobId) || JOBS[0];
  const s = ST[stId];
  const grid = ['A', 'B', 'C'].map(r => `<div class="drow"><span>${r === 'A' ? 'Length 0–4' : 'Length ' + ROWS[r]}</span>${ALLST.filter(x => x.row === r).map(x => `<a href="#stitch-${x.id}" class="${x.id === stId ? 'on' : ''}" title="${esc(x.name)}" aria-label="${esc(x.name)}, click ${x.pos}">${stitchSVG(x.id, 66)}</a>`).join('')}</div>`).join('');
  const uses = s && JOBS.filter(j => j.opts.some(o => (o.s === s.id || o.s === s.same)));
  const detail = s ? `<div class="sdetail">${trio(s.id)}<div><h2>${esc(s.name)}</h2><p class="muted">${esc(s.nl)}${s.stretch ? ', stretches' : ''}</p><p>${esc(s.use)}</p>
    <p>Set the stitch dial to click <b>${s.pos}</b> and the length dial to <b>${s.row === 'A' ? 'a number from 0 to 4' : ROWS[s.row]}</b>.${s.same ? ' The same stitch is also under S1.' : ''}</p>
    ${uses.length ? `<p>Choose it for: ${uses.map(j => `<a href="#job-${j.id}">${esc(j.name.toLowerCase())}</a>`).join(', ')}.</p>` : ''}
    ${(() => { const p = resolve(s.name); return p ? `<p><a href="#${p.kind}-${esc(p.id)}">Your page about this stitch</a></p>` : s.named ? `<p><button class="link" data-act="newpage" data-title="${esc(s.name)}" data-body="{{stitch:${s.id}}}\n\n">Start a wiki page about it</button></p>` : ''; })()}</div></div>` : '';
  return `<div class="two"><nav class="side" aria-label="Jobs"><h2>What do you want to do?</h2>${JOBS.map(x => `<a href="#job-${x.id}" ${!s && x === j ? 'aria-current="page"' : ''}>${esc(x.name)}</a>`).join('')}</nav>
    <main>${s ? detail : `<h1>${esc(j.name)}</h1>${choices(j, null, true)}`}
    <h2>All stitches on the dial</h2><p class="muted">One column is one click of the big dial. The length dial picks the row. Sketches are simplified.</p><div class="scroll machine">${grid}</div></main></div>`;
}

/* ---------- wiki ---------- */
function sideWiki(cur) {
  const q = UI.q.trim();
  let list;
  if (q) {
    const hits = fuzzy(q, pages(), p => [p.title, ...(p.aliases || [])], 12), ids = new Set(hits.map(h => h.it.id)), n = norm(q);
    const inText = pages().filter(p => !ids.has(p.id) && norm(p.body).includes(n)).slice(0, 12);
    list = hits.map(h => `<a href="#page-${esc(h.it.id)}" ${h.it.id === cur ? 'aria-current="page"' : ''}>${esc(h.it.title)}${h.via ? `<small>${esc(h.via)}</small>` : ''}</a>`).join('')
      + (inText.length ? `<h3>Found in the text</h3>` + inText.map(p => { const b = p.body.replace(/\s+/g, ' '), k = norm(b).indexOf(n); return `<a href="#page-${esc(p.id)}">${esc(p.title)}<small>${esc((k > 20 ? '…' : '') + b.slice(Math.max(0, k - 20), k + 40))}…</small></a>`; }).join('') : '')
      + (resolve(q) ? '' : `<button class="add" data-act="newpage" data-title="${esc(cleanTitle(q))}">Create “${esc(cleanTitle(q))}”</button>`);
  } else {
    const tags = [...new Set([...TAGS, ...pages().map(p => p.tag || 'Notes')])];
    list = tags.map(t => { const ps = pages().filter(p => (p.tag || 'Notes') === t).sort((a, b) => a.title.localeCompare(b.title)); return ps.length ? `<h3>${esc(t)}</h3>` + ps.map(p => `<a href="#page-${esc(p.id)}" ${p.id === cur ? 'aria-current="page"' : ''}>${esc(p.title)}</a>`).join('') : ''; }).join('');
  }
  return list;
}
function wikiView(id) {
  const p = getPage(id);
  const ed = p && UI.editing === p.id, back = p ? linksTo(p) : [];
  const body = !p ? '<h1>Page not found</h1><p>It may have been deleted. Pick another page from the list.</p>' : ed ? `<div class="edit">
      <label class="f">Title<input id="ptitle" value="${esc(p.title)}" maxlength="90" autocomplete="off"></label>
      <div class="row"><label class="f">Group<input id="ptag" list="tags" value="${esc(p.tag || 'Notes')}" maxlength="30"><datalist id="tags">${TAGS.map(t => `<option>${t}</option>`).join('')}</datalist></label>
      <label class="f grow">Also known as, separated by commas<input id="palias" value="${esc((p.aliases || []).join(', '))}"></label></div>
      <div class="tools">${[['[[ Link', 'link'], ['Heading', 'h'], ['Bold', 'b'], ['List', 'ul'], ['Checklist', 'todo'], ['Stitch choices', 'job']].map(([t, a]) => `<button data-act="fmt" data-id="${a}">${t}</button>`).join('')}<label class="btn">Photo<input type="file" id="photo" accept="image/*" hidden></label></div>
      <textarea id="body" class="wikitext" spellcheck="true" aria-label="Page text" placeholder="Write here. Type [[ to link to another page.">${esc(p.body)}</textarea>
      <p class="muted" id="saved">Saves while you type.</p></div>` : `<article class="md" data-page="${esc(p.id)}">${md(p.body) || '<p class="muted">Empty page. Choose Edit to start writing.</p>'}</article>`;
  return `<div class="two"><nav class="side" aria-label="Pages"><div class="find"><input id="q" type="search" placeholder="Search pages" aria-label="Search pages" value="${esc(UI.q)}" autocomplete="off"><button data-act="newpage" class="pri">New page</button></div><div id="plist">${sideWiki(id)}</div></nav>
    <main>${p ? `<div class="head">${ed ? '' : `<h1>${esc(p.title)}</h1>`}<div class="acts"><button data-act="${ed ? 'done' : 'edit'}" class="pri">${ed ? 'Done' : 'Edit'}</button>${p.seed && p.touched ? '<button data-act="reseed">Restore original</button>' : ''}<button data-act="delpage">Delete</button></div></div>` : ''}${body}
    ${back.length && !ed ? `<section class="back"><h2>Linked from</h2>${back.map(b => `<a href="#${b.kind}-${esc(b.id)}">${esc(b.title)}</a>`).join('')}</section>` : ''}</main></div>`;
}
function newPage(title = '', body = '') {
  title = cleanTitle(title);
  const hit = title && resolve(title);
  if (hit) return go(`${hit.kind}-${hit.id}`);
  const p = {id: uid(), title: title || freeTitle('New page'), tag: 'Notes', aliases: [], body, created: Date.now(), touched: true};
  savePage(p); UI.editing = p.id; UI.q = ''; UI.focus = title ? '#body' : '#ptitle'; go('page-' + p.id);
}
/* the [[ popup */
const Pop = {el: null, ta: null, items: [], i: 0, start: 0};
function popClose() { Pop.el?.remove(); Pop.el = null; }
function caretXY(ta) {
  const m = document.createElement('div'), cs = getComputedStyle(ta);
  for (const k of ['boxSizing', 'width', 'padding', 'border', 'font', 'letterSpacing', 'lineHeight', 'tabSize']) m.style[k] = cs[k];
  Object.assign(m.style, {position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', top: 0, left: 0});
  m.textContent = ta.value.slice(0, ta.selectionStart); const s = document.createElement('span'); s.textContent = '|'; m.append(s); document.body.append(m);
  const r = ta.getBoundingClientRect(), x = r.left + s.offsetLeft, y = r.top + s.offsetTop - ta.scrollTop + s.offsetHeight; m.remove();
  return [x, y];
}
function popCheck(ta) {
  const m = ta.selectionStart === ta.selectionEnd && ta.value.slice(0, ta.selectionStart).match(/\[\[([^\[\]\n|]*)$/);
  if (!m) return popClose();
  const q = m[1], self = UI.editing;
  Pop.ta = ta; Pop.start = ta.selectionStart - q.length;
  const pool = linkables().filter(x => x.id !== self);
  const hits = q.trim() ? fuzzy(q, pool, x => [x.title, ...x.aliases], 7) : pool.sort((a, b) => ((Store.get(`${b.kind}:${b.id}`).updated || 0) - (Store.get(`${a.kind}:${a.id}`).updated || 0)) || a.title.localeCompare(b.title)).slice(0, 7).map(it => ({it, via: ''}));
  Pop.items = hits.map(h => ({t: h.it.title, sub: h.via || h.it.tag}));
  const c = cleanTitle(q); if (c && !resolve(c)) Pop.items.push({t: c, isNew: true});
  if (!Pop.items.length) return popClose();
  Pop.i = 0;
  if (!Pop.el) { Pop.el = document.createElement('div'); Pop.el.className = 'pop'; Pop.el.setAttribute('role', 'listbox'); document.body.append(Pop.el); }
  popDraw();
  const [x, y] = caretXY(ta), w = Math.min(320, innerWidth - 24), h = Pop.el.offsetHeight;
  Object.assign(Pop.el.style, {width: w + 'px', left: Math.max(12, Math.min(x, innerWidth - w - 12)) + scrollX + 'px', top: (y + h + 8 > innerHeight && y - h > 60 ? y - h - 30 : y + 4) + scrollY + 'px'});
}
const popDraw = () => Pop.el.innerHTML = Pop.items.map((x, i) => `<button role="option" aria-selected="${i === Pop.i}" data-pop="${i}">${x.isNew ? `New page “${esc(x.t)}”` : `${esc(x.t)}<small>${esc(x.sub)}</small>`}</button>`).join('');
function insert(ta, a, b, text) { ta.focus(); ta.setSelectionRange(a, b); if (!document.execCommand('insertText', false, text)) { ta.setRangeText(text, a, b, 'end'); ta.dispatchEvent(new Event('input', {bubbles: true})); } }
function popTake(i) {
  const {ta, start} = Pop, x = Pop.items[i]; let end = ta.selectionEnd;
  if (ta.value.slice(end, end + 2) === ']]') end += 2;
  popClose(); insert(ta, start, end, x.t + ']]'); popClose();
}

/* ---------- designs ---------- */
const num = (v, lo, hi, def) => v !== null && v !== '' && isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : def;
function normShapes(d) {
  // pieces from the first version were plain rectangles with sizes as cut
  const old = (Array.isArray(d.extra) ? d.extra : []).slice(0, 60).map((x, i) => { const w = num(x.w, 1, 300, 10), h = num(x.h, 1, 300, 10); return fromPoints([{x: 0, y: 0}, {x: w, y: 0}, {x: w, y: h}, {x: 0, y: h}], '', {}, 1, {id: uid() + i, name: String(x.name || 'Piece'), fab: x.fab, qty: x.qty, sa: 0, add: false}); });
  const okId = x => /^[a-z0-9]{1,30}$/i.test(x);
  return [...(Array.isArray(d.shapes) ? d.shapes : []), ...old].slice(0, 80).filter(s => s && okId(s.id) && Array.isArray(s.pts) && s.pts.length && s.par).map(s => {
    const par = {}, use = new Set(), at = (id, k) => { const q = typeof id === 'string' && okId(id) && Object.hasOwn(s.par, id) && s.par[id]; if (!q) return null; if (!par[id]) par[id] = {k: LIM[q.k] ? q.k : k, v: num(q.v, ...LIM[k], 0), name: String(q.name || 'Size').slice(0, 40)}; use.add(id); return id; };
    const pts = s.pts.slice(0, 300).map((p, i) => ({x: at(p.x, 'x'), y: at(p.y, 'y'), r: at(p.r, 'r'), l: /^[A-Z]\d{0,3}$/.test(p.l) ? p.l : LET(i)})), curves = {}, en = {};
    for (const k in s.en || {}) if (/^~?[A-Z]\d{0,3}$/.test(k) && pts.some(p => p.l === k.replace('~', '')) && typeof s.en[k] === 'string' && s.en[k].trim()) en[k] = s.en[k].trim().slice(0, 40);
    for (const k in s.curves || {}) if (/^(\d{1,3}|a|b)$/.test(k)) { const id = at(s.curves[k], 'c'); if (id) curves[k] = id; }
    const sorted = Object.fromEntries(Object.keys(s.par).filter(id => use.has(id)).map(id => [id, par[id]]));
    return {id: s.id, name: String(s.name || 'Piece').trim().slice(0, 40) || 'Piece', fab: s.fab === 'lining' ? 'lining' : 'main', qty: Math.round(num(s.qty, 1, 40, 1)), pair: !!s.pair, sa: num(s.sa, 0, 10, 1), add: !!s.add, ...(s.note ? {note: String(s.note).slice(0, 300)} : {}), mirror: ['', 'x', 'y', 'xy'].includes(s.mirror) ? s.mirror : '', o: s.o === -1 ? -1 : 1, pts, curves, par: sorted, ...(Object.keys(en).length ? {en} : {})};
  });
}
function normLinks(links, type, p, shapes) {
  const D = {type, p, shapes, links: []}, ok = new Set(paramRefs(D).map(x => x.ref)), used = new Set();
  return (Array.isArray(links) ? links : []).map(L => ({mode: ['same', 'ratio', 'diff'].includes(L?.mode) ? L.mode : 'diff', base: L?.base || {}, m: (Array.isArray(L?.m) ? L.m : []).filter(m => ok.has(m) && !used.has(m) && isFinite(L.base?.[m]) && (used.add(m), 1))}))
    .filter(L => L.m.length > 1 && (L.mode !== 'ratio' || L.m.every(m => +L.base[m]))).map(L => ({...L, base: Object.fromEntries(L.m.map(m => [m, +L.base[m]]))}));
}
function normDesign(d) {
  const T = TYPES[d.type] ? d.type : 'free', def = TYPES[T].def, p = {};
  for (const k in def) { const f = TYPES[T].f.find(f => f[0] === k), v = d.p?.[k]; p[k] = typeof def[k] === 'boolean' ? (v === undefined ? def[k] : !!v) : isFinite(+v) && v !== undefined && v !== null && v !== '' ? Math.min(f?.[3] ?? 99, Math.max(f?.[2] ?? 0, +v)) : def[k]; }
  const c = (x, k, w, col) => ({cloth: CLOTH.some(c => c.id === x?.cloth) ? x.cloth : k, width: Math.min(400, Math.max(20, +x?.width || w)), color: /^#[0-9a-f]{6}$/i.test(x?.color) ? x.color : col});
  const shapes = normShapes(d), seams = normSeams(d.seams, shapes);
  return {...d, auto: typeof d.auto === 'boolean' ? d.auto : !seams.length, ordered: !!d.ordered, folds: normFolds(d.folds, shapes), type: T, name: cleanTitle(String(d.name || 'Design')) || 'Design', p, main: c(d.main, 'canvas', 140, '#c9572f'), lining: c(d.lining, 'cotton', 110, '#f2c230'),
    shapes, extra: [], links: normLinks(d.links, T, p, shapes), seams,
    notes: String(d.notes || ''), versions: Array.isArray(d.versions) ? d.versions : [], done: Array.isArray(d.done) ? d.done.map(String) : []};
}
function newDesign(type, name) {
  const d = normDesign({id: uid(), type, name: freeTitle(name || TYPES[type].name), created: Date.now(), p: {}, main: type === 'pouch' ? {cloth: 'cotton', width: 110, color: '#2f6fb0'} : {}});
  saveDesign(d); return d;
}
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
function finished(d) {
  const {p} = build(d), m = d.main.color, l = d.lining.color;
  if (d.type === 'free') return '';
  const w = p.w, h = p.h, dx = p.d * .55, dy = p.d * .32, up = d.type === 'tote' ? Math.min(p.hl / 2.3, h * 1.1) : 3, pad = 6, W = w + dx + pad * 2 + 5, H = h + dy + up + pad * 2;
  const x = pad + 5, y = pad + up + dy, s = Math.max(W, H) / 60;
  let g = '';
  if (d.type === 'tote') {
    const a = Math.max(p.hw, w / 4), c = x + w / 2, hand = (ox, oy, col) => `<path d="M${c - a + ox} ${y + oy}C${c - a + ox} ${y + oy - up * 1.3} ${c + a + ox} ${y + oy - up * 1.3} ${c + a + ox} ${y + oy}" fill="none" stroke="${col}" stroke-width="${p.hw}"/>`;
    g += hand(dx, -dy, shade(m, .62)) + `<path d="M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z" fill="${p.lined ? l : shade(m, .55)}"/>`;
    g += `<path d="M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z" fill="${shade(m, .74)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${m}"/>`;
    g += `<path d="M${x} ${y + (p.lined ? .8 : 3)}h${w}" class="sew" stroke-width="${.09 * s * 3}" stroke-dasharray="${s} ${s * .6}"/>`;
    if (p.pocket && !p.lined) g += `<rect x="${x + w / 2 - p.pw / 2}" y="${y + 8}" width="${p.pw}" height="${p.ph}" fill="${shade(m, 1.12)}" class="sew" stroke-width="${.27 * s}" stroke-dasharray="${s} ${s * .6}"/>`;
    g += hand(0, 0, shade(m, .9));
  } else {
    g += `<path d="M${x + w} ${y}l${dx} ${-dy}v${h}l${-dx} ${dy}Z" fill="${shade(m, .74)}"/><path d="M${x} ${y}l${dx} ${-dy}h${w}l${-dx} ${dy}Z" fill="${shade(m, .88)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${m}"/>`;
    const zx = x + dx / 2, zy = y - dy / 2; g += `<path d="M${zx} ${zy}h${w}" stroke="#2b2b2f" stroke-width="1.1"/><path d="M${zx} ${zy}h${w}" stroke="#d9d9d9" stroke-width=".4" stroke-dasharray=".4 .3"/><rect x="${zx + w * .72}" y="${zy - .7}" width="2" height="1.4" rx=".4" fill="#c9c9cc"/>`;
  }
  const t = `font-size="${s * 2.1}"`;
  g += `<g class="dim"><text ${t} x="${x + w / 2}" y="${y + h + s * 2.6}" text-anchor="middle">${r1(w)} cm</text><text ${t} transform="translate(${x - s * .9} ${y + h / 2}) rotate(-90)" text-anchor="middle">${r1(h)} cm</text>${p.d ? `<text ${t} x="${x + w + dx / 2 + s}" y="${y + h - dy / 2 + s * 2}">${r1(p.d)} cm</text>` : ''}</g>`;
  return `<svg viewBox="0 0 ${W + s * 5} ${H}" class="fin" role="img" aria-label="The finished ${esc(TYPES[d.type].name.toLowerCase())}">${g}</svg>`;
}
function matSVG(d, fab) {
  const {P} = build(d), F = d[fab], L = layout(P.filter(q => q.fab === fab), F.width);
  if (!L.items.length && !L.bad.length) return null;
  const len = Math.max(L.len, 10), f = Math.max(2.1, F.width / 50);
  const g = L.items.map(it => {
    const q = it.q, sl = seamline(q), tr = it.rot ? `translate(${it.x + it.w} ${it.y}) rotate(90)` : `translate(${it.x} ${it.y})`, fl = it.flip ? ` translate(${q.w} 0) scale(-1 1)` : '', pt = a => a.map(z => z.join()).join(' ');
    const fs = Math.min(f, it.w / Math.max(6, q.name.length) * 1.5, it.h / 3.6), turn = it.h > it.w * 2.2, ff = turn ? Math.min(f, it.w / 3) : fs, o = q.drawn && !turn ? labelSpot(q.poly) : {x: q.w / 2, y: q.h / 2}, fx = o.r && Math.hypot(o.x - q.w / 2, o.y - q.h / 2) > 1 ? Math.min(ff, 2 * o.r * .86 / (Math.max(q.name.length, 9) * .52)) : ff, ox = it.flip ? q.w - o.x : o.x, at = it.rot ? [it.w - o.y, ox] : [ox, o.y];
    return `<g transform="${tr}${fl}"><polygon points="${pt(outline(q))}" fill="${F.color}" class="cut"/>${q.sa && sl ? `<polygon points="${pt(sl)}" class="seamline"/>` : ''}${q.strip ? [1, 2, 3].map(k => `<path d="M${q.w * k / 4} 0V${q.h}" class="seamline"/>`).join('') : ''}</g>
      <g class="lab" transform="translate(${it.x + at[0]} ${it.y + at[1]})${turn ? ' rotate(-90)' : ''}" font-size="${fx}"><text text-anchor="middle" y="-.2em">${esc(q.name)}</text><text text-anchor="middle" y="1em">${q.w} × ${q.h}</text></g>`;
  }).join('');
  return {bad: L.bad, len: L.len, svg: `<svg viewBox="-1 -1 ${F.width + 2} ${len + 2}" class="mat" role="img" aria-label="Pieces laid out on ${fab === 'main' ? 'main' : 'lining'} fabric"><defs><pattern id="g${fab}" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M1 0V10M2 0V10M3 0V10M4 0V10M5 0V10M6 0V10M7 0V10M8 0V10M9 0V10M0 1H10M0 2H10M0 3H10M0 4H10M0 5H10M0 6H10M0 7H10M0 8H10M0 9H10" class="g1"/><path d="M0 0H10M0 0V10" class="g2"/></pattern></defs><rect width="${F.width}" height="${len}" fill="url(#g${fab})"/><rect width="${F.width}" height="${len}" class="edge"/>${g}</svg>`};
}
const contrast = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 140 ? '#17181a' : '#fff'; };
function pictures(d) {
  const {bulk, warn} = build(d); let need = [], mats = '';
  for (const fab of ['main', 'lining']) {
    const m = matSVG(d, fab); if (!m) continue;
    const c = cloth(d[fab].cloth), len = Math.ceil(m.len * 1.1 / 5) * 5;
    need.push(`<div><b>${len} cm</b><span>${fab === 'main' ? 'main fabric' : 'lining'}, ${esc(c.name.toLowerCase())}, from a ${d[fab].width} cm wide roll. Includes 10% spare.</span></div>`);
    for (const q of m.bad) warn.push(`“${q.name}” is ${q.w} × ${q.h} cm and does not fit on ${d[fab].width} cm wide fabric.`);
    mats += `<figure style="--on:${contrast(d[fab].color)}"><figcaption>${fab === 'main' ? 'Main fabric' : 'Lining'}</figcaption>${m.svg}</figure>`;
  }
  if (bulk) { const mm = r1(bulk.mm); need.push(`<div class="${bulk.mm > 5.5 ? 'warn' : ''}"><b>${bulk.n} layers</b><span>${esc(bulk.where)}${bulk.plus}. Roughly ${mm} mm before pressing${bulk.mm > 5.5 ? ', and there is only 6.5 mm under the foot. Choose thinner fabric for some layers.' : '. The foot has 6.5 mm of room.'}</span></div>`); }
  return `<div class="matwrap">${finished(d) ? `<figure class="fig"><figcaption>Finished</figcaption>${finished(d)}</figure>` : ''}${mats || '<p class="none">Your pieces appear here, laid out on the fabric.</p>'}</div>
    ${warn.length ? `<div class="alert" role="alert">${warn.map(w => `<p>${esc(w)}</p>`).join('')}</div>` : ''}<div class="need">${need.join('')}</div>`;
}
const cuts = d => `<div class="scroll"><table><thead><tr><th>Piece</th><th>Cut</th><th>Width × height</th><th>Fabric</th></tr></thead><tbody>${build(d).P.map(q => `<tr><td>${esc(q.name)}</td><td>${q.qty}×</td><td>${q.w} × ${q.h} cm${q.c ? `<small>and ${r1(q.c)} cm squares out of both bottom corners</small>` : ''}${q.drawn ? '<small>drawn shape, print it at real size</small>' : ''}${q.pair ? '<small>half of them mirrored</small>' : ''}</td><td>${q.fab === 'main' ? 'Main' : 'Lining'}</td></tr>`).join('')}</tbody></table></div>`;
function stepList(d) {
  const S = steps(d);
  return `<ol class="steps">${S.map((s, i) => `<li class="${d.done.includes(s.t) ? 'done' : ''}"><label class="tick"><input type="checkbox" data-step="${esc(s.t)}" ${d.done.includes(s.t) ? 'checked' : ''}><b>${i + 1}. ${esc(s.t)}</b></label><div class="md">${md(s.x)}${s.set ? `<details><summary>Machine settings: ${esc(ST[s.set.s].name.toLowerCase())}, length ${esc(s.set.len)}</summary>${dialCard(s.set)}</details>` : ''}</div></li>`).join('')}</ol>`;
}
function controls(d) {
  const T = TYPES[d.type];
  const fields = T.f.map(([k, n, lo, hi, st, dep]) => typeof T.def[k] === 'boolean' ? `<label class="chk"><input type="checkbox" id="f-${k}" data-p="${k}" ${d.p[k] ? 'checked' : ''}>${n}</label>`
    : `<div class="num" ${dep && !d.p[dep] ? 'hidden' : ''} data-dep="${dep || ''}"><label for="f-${k}">${n}</label>${linkBtn(d, 'p:' + k, n)}<input type="range" min="${lo}" max="${hi}" step="${st}" value="${d.p[k]}" data-ref="p:${k}" aria-label="${n}"><input type="number" id="f-${k}" min="${lo}" max="${hi}" step="any" value="${snap1(d.p[k])}" data-ref="p:${k}"><span>cm</span></div>`).join('');
  const fab = (k, n) => `<fieldset><legend>${n}</legend><label class="f">Fabric<select id="c-${k}" data-fab="${k}" data-k="cloth">${CLOTH.map(c => `<option value="${c.id}" ${c.id === d[k].cloth ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label><div class="row"><label class="f">Roll width, cm<input type="number" id="w-${k}" data-fab="${k}" data-k="width" min="20" max="400" value="${d[k].width}"></label><label class="f">Colour<input type="color" id="k-${k}" data-fab="${k}" data-k="color" value="${d[k].color}"></label></div></fieldset>`;
  return `${T.presets.length ? `<div class="presets">${T.presets.map((p, i) => `<button data-act="preset" data-id="${i}">${esc(p[0])}</button>`).join('')}</div>` : ''}${fields ? `<fieldset><legend>Finished size</legend>${fields}</fieldset>` : ''}${shapeControls(d)}${fab('main', 'Main fabric')}${fab('lining', 'Lining')}`;
}
const versionsHTML = d => d.versions.length ? `<ul class="vers">${d.versions.map((v, i) => ({v, i})).reverse().map(({v, i}) => `<li><span><b>${esc(v.label)}</b><small>${when(v.at)}</small></span><button data-act="restore" data-id="${i}">Go back to this</button><button data-act="delver" data-id="${i}" aria-label="Delete version ${esc(v.label)}">Delete</button></li>`).join('')}</ul>` : '<p class="muted">Save a version before you try something, so you can always go back.</p>';
function designView(id) {
  const d = getDesign(id);
  if (!d) return designsView();
  autoApply(d);
  const back = linksTo(d), en = UI.editing === d.id;
  return `<div class="studio"><div class="head"><input id="dname" class="title" value="${esc(d.name)}" aria-label="Design name" maxlength="90"><div class="acts"><button class="pri" data-act="sew">Start sewing</button><button data-act="fitgo">Test fit</button><button data-act="undo" ${UI.undo[d.id]?.length ? '' : 'disabled'}>Undo</button><button data-act="print">Print pattern</button><button data-act="project">Project pieces</button><button data-act="copyd">Duplicate</button><button data-act="deld">Delete</button></div></div>
    <div class="work"><form class="ctl" id="ctl" aria-label="Sizes and fabric">${controls(d)}</form><div class="out"><div id="top2">${d.type === 'free' ? board(d) : ''}<div id="pics">${pictures(d)}</div>${d.type === 'free' ? '' : board(d)}${fitSection(d)}</div>
      <section><h2>Cut list</h2><div id="cuts">${cuts(d)}</div></section>
      <section><h2>Steps</h2><div id="steps">${stepList(d)}</div></section>
      <section><h2>Versions</h2><div class="row"><input id="vname" placeholder="Name, for example: wider bottom" aria-label="Version name" maxlength="60"><button data-act="savever">Save version</button></div><div id="vers">${versionsHTML(d)}</div></section>
      <section><div class="head"><h2>Notes</h2><button data-act="${en ? 'done' : 'editnotes'}">${en ? 'Done' : 'Edit'}</button></div>${en ? `<textarea id="notes" class="wikitext" aria-label="Notes" placeholder="Type [[ to link to a wiki page.">${esc(d.notes)}</textarea>` : `<div class="md" data-notes="1">${md(d.notes) || '<p class="muted">Nothing here yet. You can link wiki pages with [[ here too.</p>'}</div>`}</section>
      ${back.length ? `<section class="back"><h2>Linked from</h2>${back.map(b => `<a href="#${b.kind}-${esc(b.id)}">${esc(b.title)}</a>`).join('')}</section>` : ''}</div></div></div>`;
}
function designsView() {
  const D = designs().sort((a, b) => b.updated - a.updated);
  return `<div class="gal"><h1>Designs</h1><div class="newd"><span>Start a new one:</span>${Object.entries(TYPES).map(([k, t]) => `<button data-act="newd" data-id="${k}">${t.name}</button>`).join('')}<button data-act="pdf">From a PDF pattern</button></div>
    <div class="cards">${D.map(d => { const n = steps(d), k = n.filter(s => d.done.includes(s.t)).length; return `<a href="#design-${esc(d.id)}">${finished(d) || matSVG(d, 'main')?.svg || ''}<b>${esc(d.name)}</b><small>${TYPES[d.type].name}${k ? `, ${k} of ${n.length} steps done` : ''}</small></a>`; }).join('') || '<p class="muted">No designs yet.</p>'}</div></div>`;
}
const snap = d => JSON.parse(JSON.stringify({p: d.p, main: d.main, lining: d.lining, shapes: d.shapes, links: d.links, seams: d.seams || [], folds: d.folds || [], auto: d.auto, ordered: d.ordered}));
function change(d, fn, redraw) {
  const u = UI.undo[d.id] ??= [], now = Date.now();
  if (redraw || now - (UI.lastChange || 0) > 700) { u.push(snap(d)); if (u.length > 50) u.shift(); }
  UI.lastChange = now; fn(d); Object.assign(d, normDesign(d)); saveDesign(d);
  if (redraw) return render();
  $('#pics').innerHTML = pictures(d); $('#cuts').innerHTML = cuts(d); $('#steps').innerHTML = stepList(d); $('[data-act=undo]').disabled = false; fitChanged(d);
  const seen = {}; $$('[data-ref]').forEach(x => { if (x !== document.activeElement && x.tagName === 'INPUT') { const v = seen[x.dataset.ref] ??= snap1(getParam(d, x.dataset.ref)); if (x.type === 'range' && Math.abs(v) > +x.max) x.max = Math.ceil(Math.abs(v) / 10) * 10; x.value = v; } });
}

/* ---------- sew-along ---------- */
let wake = null;
const lock = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} };
function sewAlong(d) {
  const S = steps(d); let i = Math.max(0, S.findIndex(s => !d.done.includes(s.t)));
  const dlg = $('#sew');
  const draw = () => {
    const s = S[i];
    dlg.innerHTML = `<header><span>${esc(d.name)}</span><span>Step ${i + 1} of ${S.length}</span><button data-s="x">Close</button></header><div class="bar"><i style="width:${(i + 1) / S.length * 100}%"></i></div><div class="big"><h2>${esc(s.t)}</h2><div class="md">${md(s.x)}</div>${s.set ? dialCard(s.set) : ''}</div><footer><button data-s="p" ${i ? '' : 'disabled'}>Back</button><button class="pri" data-s="n">${i === S.length - 1 ? 'Finished' : 'Done, next step'}</button></footer>`;
    $('.big', dlg).scrollTop = 0; $('[data-s=n]', dlg).focus();
  };
  const next = () => { if (!d.done.includes(S[i].t)) d.done.push(S[i].t); saveDesign(d); if (i === S.length - 1) return dlg.close(); i++; draw(); };
  dlg.onclick = e => { const b = e.target.closest('[data-s]')?.dataset.s; if (b === 'x') dlg.close(); if (b === 'p') { i--; draw(); } if (b === 'n') next(); if (e.target.closest('a,.wl')) dlg.close(); };
  dlg.onkeydown = e => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft' && i) { i--; draw(); } };
  dlg.onclose = () => { wake?.release?.(); wake = null; render(); };
  draw(); dlg.showModal(); lock();
}

/* ---------- printing: real size on A4, 19 x 26 cm per sheet with 1 cm overlap ---------- */
function printHTML(d, picks) {
  const TW = 19, TH = 25.5, OV = 1, {P} = build(d), all = P.filter((q, i) => picks.includes(i));
  let sheets = `<section class="sheet"><h1>${esc(d.name)}</h1><p>Print at 100% or “actual size”. Measure this square first: it must be exactly 5 × 5 cm.</p><svg width="50mm" height="50mm" viewBox="0 0 5 5" id="test"><rect x=".02" y=".02" width="4.96" height="4.96" fill="none" stroke="#000" stroke-width=".04"/><text x="2.5" y="2.7" font-size=".5" text-anchor="middle">5 × 5 cm</text></svg>${cuts(d)}<p>Seam allowance is included. Solid line: cut. Dashed line: sew. Overlap neighbouring sheets by 1 cm, up to the grey line.</p></section>`;
  for (const q of all) {
    const nx = Math.max(1, Math.ceil((q.w - OV) / (TW - OV))), ny = Math.max(1, Math.ceil((q.h - OV) / (TH - OV)));
    const pt = a => a.map(z => z.join()).join(' '), sl = seamline(q);
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
      const x = c * (TW - OV), y = r * (TH - OV);
      sheets += `<section class="sheet"><p class="cap"><b>${esc(q.name)}</b>, cut ${q.qty}${q.pair ? ' (turn the paper over for half of them)' : ''}, ${q.w} × ${q.h} cm. Row ${r + 1} of ${ny}, sheet ${c + 1} of ${nx}</p><svg width="${TW * 10}mm" height="${TH * 10}mm" viewBox="${x} ${y} ${TW} ${TH}"><g fill="none" stroke="#999" stroke-width=".03">${c ? `<path d="M${x + OV} ${y}v${TH}"/>` : ''}${r ? `<path d="M${x} ${y + OV}h${TW}"/>` : ''}</g><polygon points="${pt(outline(q))}" fill="none" stroke="#000" stroke-width=".06"/>${q.sa && sl ? `<polygon points="${pt(sl)}" fill="none" stroke="#000" stroke-width=".04" stroke-dasharray=".4 .25"/>` : ''}${q.strip ? [1, 2, 3].map(k => `<path d="M${q.w * k / 4} 0V${q.h}" stroke="#000" stroke-width=".03" stroke-dasharray=".2 .2"/>`).join('') : ''}<path d="M${q.w / 2} ${Math.min(3, q.h * .25)}V${Math.max(q.h - 3, q.h * .75)}" stroke="#000" stroke-width=".04"/><text x="${q.w / 2 + .3}" y="${Math.min(q.h / 2, TH / 2)}" font-size=".6">grainline</text>${(o => `<text x="${r2(o.x)}" y="${r2(Math.max(1.2, o.y - .6))}" font-size="${r2(o.size)}" font-weight="700" text-anchor="middle">${esc(o.text)}</text>`)(nameOn(outline(q), q.name, 1.6))}</svg></section>`;
    }
  }
  return sheets;
}
function printDialog(d) {
  const {P} = build(d);
  dialog(`<h2>Print at real size</h2>${framed ? '<p class="alert">Printing is blocked in this preview. Open the downloaded file, or the GitHub version later, to print.</p>' : ''}<p>Straight pieces are often quicker to draw with a ruler from the cut list. Choose what you want on paper.</p>${P.map((q, i) => { const n = Math.max(1, Math.ceil((q.w - 1) / 18)) * Math.max(1, Math.ceil((q.h - 1) / 24.5)); return `<label class="chk"><input type="checkbox" name="pc" value="${i}" ${q.strip || (q.poly ? -1 : P.findIndex(z => z.w === q.w && z.h === q.h && z.c === q.c && !z.poly)) < i && !q.poly ? '' : 'checked'}>${esc(q.name)}, ${q.w} × ${q.h} cm (${n} ${n > 1 ? 'sheets' : 'sheet'})</label>`; }).join('')}`,
    [['Print', () => { $('#print').innerHTML = printHTML(d, $$('[name=pc]:checked').map(x => +x.value)); $('#dlg').close(); setTimeout(() => print(), 60); }, framed]]);
}

/* ---------- backup ---------- */
function backupData() {
  const all = [...pages().map(p => p.body), ...designs().map(d => d.notes)].join(' ');
  return {app: 'sewing-bench', v: 1, at: new Date().toISOString(), pages: pages(), designs: designs(), images: Store.list('img:').filter(i => all.includes('photo:' + i.id)), seeded: meta.seeded};
}
const backedUp = () => { meta.backup = Date.now(); saveMeta(); badge(); };
function menu() {
  dialog(`<h2>Backup</h2><p>Your pages and designs are stored only in this browser. A backup file keeps them safe and moves them to another device.</p><p><b>${meta.backup ? 'Last backup: ' + when(meta.backup) : 'No backup made yet.'}</b></p>
    ${framed ? '<p class="alert">Downloads are blocked in this preview, so copy the text and keep it in a file.</p><textarea id="bk" readonly aria-label="Backup text"></textarea>' : ''}
    <label class="btn">Load a backup file<input type="file" id="imp" accept=".json,application/json" hidden></label><p class="muted">Loading adds what is in the file. Pages and designs you also have here are replaced by the version in the file.</p>`,
    [[framed ? 'Copy backup' : 'Save backup file', async () => {
      const s = JSON.stringify(backupData());
      if (framed) { try { await navigator.clipboard.writeText(s); toast('Copied. Paste it into a text file.'); backedUp(); } catch { $('#bk').select(); toast('Copy the selected text yourself.'); } return; }
      const t = new Date(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], {type: 'application/json'})); a.download = `sewing-backup-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      backedUp(); $('#dlg').close(); toast('Backup saved to your downloads.');
    }]]);
  if (framed) $('#bk').value = JSON.stringify(backupData());
}
async function restoreFile(file) {
  let j; try { j = JSON.parse(await file.text()); } catch { return toast('That file is not a backup from this app.'); }
  if (j?.app !== 'sewing-bench' || !Array.isArray(j.pages) || !Array.isArray(j.designs)) return toast('That file is not a backup from this app.');
  const okId = x => x && /^[a-z0-9-]{1,40}$/i.test(x.id);
  let n = 0;
  for (const i of j.images || []) if (okId(i) && /^data:image\/(jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(i.src)) await Store.set('img:' + i.id, {id: i.id, src: i.src});
  for (const p of j.pages) if (okId(p)) { n++; await Store.set('page:' + p.id, {id: p.id, title: freeTitle(cleanTitle(String(p.title || 'Page')) || 'Page', p.id), tag: String(p.tag || 'Notes').slice(0, 30), aliases: (Array.isArray(p.aliases) ? p.aliases : []).map(a => cleanTitle(String(a))), body: String(p.body || ''), created: +p.created || Date.now(), updated: +p.updated || Date.now(), seed: !!p.seed, touched: !!p.touched}); }
  for (const d of j.designs) if (okId(d)) { n++; const x = normDesign(d); x.name = freeTitle(x.name, d.id); x.updated = +d.updated || Date.now(); x.versions = x.versions.filter(Boolean).map(v => ({at: +v.at || Date.now(), label: String(v.label || 'Version').slice(0, 60), snap: v.snap || {}})); await Store.set('design:' + d.id, x); }
  meta.seeded = [...new Set([...meta.seeded, ...(Array.isArray(j.seeded) ? j.seeded.map(String) : [])])]; saveMeta();
  $('#dlg').close(); toast(`Loaded ${n} pages and designs.`); render();
}
function badge() {
  const need = meta.changed && (!meta.backup || meta.changed - meta.backup > 3 * 864e5) && meta.userEdits;
  $('#menu').classList.toggle('due', !!need);
}

/* ---------- small helpers ---------- */
function dialog(html, btns = []) {
  const d = $('#dlg'); d.innerHTML = `<div>${html}</div><footer><button data-b="x">Close</button>${btns.map((b, i) => `<button class="pri" data-b="${i}" ${b[2] ? 'disabled' : ''}>${b[0]}</button>`).join('')}</footer>`;
  d.onclick = e => { const b = e.target.closest('[data-b]')?.dataset.b; if (b === 'x') d.close(); else if (b) btns[b][1](); };
  if (!d.open) d.showModal();
}
let tt; function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; t.hidden = false;
  if (undo) $('button', t).onclick = () => { t.hidden = true; undo(); };
  clearTimeout(tt); tt = setTimeout(() => t.hidden = true, undo ? 9000 : 4500);
}
async function addPhoto(file, ta) {
  if (!file?.type.startsWith('image/')) return;
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const id = uid(); await Store.set('img:' + id, {id, src: c.toDataURL('image/jpeg', .82)});
    insert(ta, ta.selectionStart, ta.selectionEnd, `\n![[photo:${id}]]\n`);
  } catch { toast('This picture could not be read. Try a JPG or PNG.'); }
}
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const route = () => { const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^(page|design|job|stitch)-(.+)$/); return m ? {v: m[1], id: m[2]} : {v: h || 'wiki'}; };
let shown = '';
function render() {
  popClose();
  const r = route(), same = shown === location.hash, y = scrollY;
  if (UI.editing && UI.editing !== r.id) UI.editing = null;
  if (r.id !== UI.boardFor) { UI.boardFor = r.id; stopDraw(); UI.shape = null; if (UI.startDraw) UI.draw = {mirror: '', pts: [], zoom: 60}; UI.startDraw = false; }
  let h, tab;
  if (r.v === 'design' && getDesign(r.id)) { h = designView(r.id); tab = 'designs'; }
  else if (r.v === 'design' || r.v === 'designs') { h = designsView(); tab = 'designs'; }
  else if (r.v === 'job' || r.v === 'stitch' || r.v === 'stitches') { h = stitchesView(r.id, r.v === 'stitch' ? r.id : null); tab = 'stitches'; }
  else { h = wikiView(r.v === 'page' ? r.id : getPage('start') ? 'start' : pages()[0]?.id); tab = 'wiki'; }
  $('#app').innerHTML = h; $('#app').dataset.v = tab;
  $$('#tabs a').forEach(a => a.toggleAttribute('data-on', a.hash === '#' + tab));
  $$('#tabs a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!same) scrollTo(0, 0); else scrollTo(0, y);
  if (!same && innerWidth < 800 && (r.v === 'page' || r.v === 'job' || r.v === 'stitch')) $('#app main')?.scrollIntoView();
  shown = location.hash;
  if (UI.focus) { const e = $(UI.focus); UI.focus = null; if (e) { e.focus(); e.select?.(); if (e.id === 'body') e.setSelectionRange(e.value.length, e.value.length); } }
  grow(); badge(); fitMount(); miniMount();
}
const grow = () => $$('textarea.wikitext').forEach(t => { const y = scrollY; t.style.height = 'auto'; t.style.height = Math.max(260, t.scrollHeight + 4) + 'px'; scrollTo(0, y); });
const curPage = () => { const r = route(); return getPage(r.v === 'page' ? r.id : 'start'); }, curDesign = () => getDesign(route().id);
let st; const pend = {};
function later(k, fn) { pend[k] = fn; clearTimeout(st); st = setTimeout(flush, 350); }
function flush() { clearTimeout(st); for (const k in pend) { const f = pend[k]; delete pend[k]; f(); } }

/* ---------- events ---------- */
const A = {
  newpage: b => { flush(); const body = b.dataset.body || ''; userEdit(); newPage(b.dataset.title, body); },
  edit: () => { const p = curPage(); if (route().v !== 'page') { UI.editing = p.id; UI.focus = '#body'; return go('page-' + p.id); } UI.editing = p.id; UI.focus = '#body'; render(); },
  done: () => { flush(); UI.editing = null; render(); },
  editnotes: () => { UI.editing = curDesign().id; UI.focus = '#notes'; render(); },
  delpage: () => { flush(); const p = curPage(); UI.editing = null; Store.del('page:' + p.id); userEdit(); go('wiki'); toast(`Deleted “${p.title}”.`, () => { Store.set('page:' + p.id, p); go('page-' + p.id); }); },
  reseed: () => { const p = curPage(), s = SEED.find(s => s[0] === p.id), old = {...p}; Object.assign(p, {body: s[4], touched: false}); savePage(p); UI.editing = null; render(); toast('Original text is back.', () => { savePage(old); render(); }); },
  fab: b => { flush(); meta.fab = b.dataset.id; saveMeta(); render(); },
  fmt: b => {
    const t = $('#body'), a = t.selectionStart, z = t.selectionEnd, sel = t.value.slice(a, z), nl = a && t.value[a - 1] !== '\n' ? '\n' : '';
    const k = b.dataset.id;
    if (k === 'job') return dialog(`<h2>Insert stitch choices</h2><p>Shows the comparison for a job inside this page.</p><label class="f">Job<select id="jobsel">${JOBS.map(j => `<option value="${j.id}">${esc(j.name)}</option>`).join('')}</select></label>`, [['Insert', () => { const v = $('#jobsel').value; $('#dlg').close(); insert(t, a, z, `${nl}{{job:${v}}}\n`); }]]);
    insert(t, a, z, {link: '[[' + sel, h: `${nl}## ${sel}`, b: `**${sel || 'bold'}**`, ul: nl + (sel || '').split('\n').map(l => '- ' + l).join('\n'), todo: nl + (sel || '').split('\n').map(l => '- [ ] ' + l).join('\n')}[k]);
    if (k === 'link') popCheck(t);
  },
  newd: b => { userEdit(); const d = newDesign(b.dataset.id); UI.draw = null; UI.startDraw = b.dataset.id === 'free'; go('design-' + d.id); },
  preset: b => { const d = curDesign(); change(d, d => { Object.assign(d.p, TYPES[d.type].presets[b.dataset.id][1]); rebase(d); }, true); },
  undo: () => { const d = curDesign(), u = UI.undo[d.id]?.pop(); if (u) { UI.sel = null; Object.assign(d, u); saveDesign(d); render(); } },
  copyd: () => { flush(); const d = curDesign(), n = {...JSON.parse(JSON.stringify(d)), id: uid(), name: freeTitle(d.name + ' copy'), done: [], created: Date.now()}; saveDesign(n); go('design-' + n.id); toast('This is the copy. The original is unchanged.'); },
  deld: () => { flush(); const d = curDesign(); Store.del('design:' + d.id); go('designs'); toast(`Deleted “${d.name}”.`, () => { Store.set('design:' + d.id, d); go('design-' + d.id); }); },
  savever: () => { const d = curDesign(); d.versions.push({at: Date.now(), label: $('#vname').value.trim() || `Version ${d.versions.length + 1}`, snap: snap(d)}); saveDesign(d); userEdit(); $('#vname').value = ''; $('#vers').innerHTML = versionsHTML(d); toast('Version saved.'); },
  restore: b => { const d = curDesign(), v = d.versions[b.dataset.id]; change(d, d => Object.assign(d, {shapes: [], links: [], seams: [], folds: [], extra: [], auto: undefined, ordered: false}, JSON.parse(JSON.stringify(v.snap))), true); toast(`Back to “${v.label}”.`, () => A.undo()); },
  delver: b => { const d = curDesign(), i = +b.dataset.id, v = d.versions.splice(i, 1)[0]; saveDesign(d); $('#vers').innerHTML = versionsHTML(d); toast('Version deleted.', () => { d.versions.splice(i, 0, v); saveDesign(d); render(); }); },
  sew: () => { flush(); UI.editing = null; sewAlong(curDesign()); },
  print: () => printDialog(curDesign()),
  menu,
};
const userEdit = () => { if (!meta.userEdits) { meta.userEdits = true; saveMeta(); navigator.storage?.persist?.().catch(() => {}); } };
document.addEventListener('click', e => {
  const pb = e.target.closest('[data-pop]'); if (pb) return popTake(+pb.dataset.pop);
  const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); if ($('#sew').open) $('#sew').close(); return A[b.dataset.act](b); }
  if (e.target.classList?.contains('wikitext')) popCheck(e.target); else popClose();
});
document.addEventListener('mousedown', e => { if (e.target.closest('.pop')) e.preventDefault(); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('input', e => {
  const t = e.target, r = route();
  if (t.id === 'q') { UI.q = t.value; $('#plist').innerHTML = sideWiki(r.id); return; }
  if (t.id === 'body') { const p = getPage(UI.editing); userEdit(); grow(); popCheck(t); later('p' + p.id, () => { p.body = t.value; p.touched = true; savePage(p); const s = $('#saved'); if (s) s.textContent = Store.ok ? 'Saved.' : 'Not saved: this browser blocks storage.'; }); return; }
  if (t.id === 'notes') { const d = getDesign(UI.editing); userEdit(); grow(); popCheck(t); later('d' + d.id, () => { d.notes = t.value; saveDesign(d); }); return; }
  if (t.dataset.ref) {
    if (t.value === '' || (t.type === 'number' && !t.validity.valid)) return;
    userEdit(); change(curDesign(), d => setParam(d, t.dataset.ref, +t.value));
    $$(`[data-ref="${t.dataset.ref}"]`).forEach(x => { if (x !== t && x.tagName === 'INPUT') x.value = t.value; });
    const k = t.dataset.ref[0]; if (k !== 'p') { const [sid, id] = t.dataset.ref.slice(2).split('.'); if (UI.shape !== sid) UI.cam = null; UI.shape = sid; UI.hot = k === 'e' ? 'e:' + id : id; }
    if (!UI.draw) { if (t.closest('.board')) paint(); else redrawBoard(); }
    return;
  }
  if (t.dataset.fab && t.type !== 'number') { userEdit(); change(curDesign(), d => d[t.dataset.fab][t.dataset.k] = t.value); }
});
document.addEventListener('change', e => {
  const t = e.target, d = curDesign();
  if (t.id === 'photo') return addPhoto(t.files[0], $('#body'));
  if (t.id === 'imp') return restoreFile(t.files[0]);
  if (t.id === 'ptitle' || t.id === 'palias' || t.id === 'ptag') {
    const p = getPage(UI.editing); flush(); p.touched = true;
    if (t.id === 'ptag') p.tag = t.value.trim() || 'Notes';
    if (t.id === 'palias') p.aliases = t.value.split(',').map(cleanTitle).filter(Boolean);
    if (t.id === 'ptitle') {
      const n = cleanTitle(t.value), hit = n && resolve(n), old = p.title;
      if (!n || (hit && hit.id !== p.id)) { t.value = old; return toast(n ? `There is already something called “${hit.title}”.` : 'A page needs a title.'); }
      if (n !== old) { p.title = n; savePage(p); renameLinks(old, n); const b = $('#body'); if (b) b.value = p.body; }
      t.value = p.title;
    }
    savePage(p); $('#plist').innerHTML = sideWiki(p.id); return;
  }
  if (t.dataset.line) {
    const holder = t.closest('[data-page]'), notes = t.closest('[data-notes]'), rec = holder ? getPage(holder.dataset.page) : notes ? d : null; if (!rec) return;
    const k = holder ? 'body' : 'notes', L = rec[k].split('\n'); L[+t.dataset.line] = L[+t.dataset.line].replace(/\[[ xX]\]/, t.checked ? '[x]' : '[ ]'); rec[k] = L.join('\n');
    if (holder) { rec.touched = true; savePage(rec); } else saveDesign(rec); return userEdit();
  }
  if (!d) return;
  if (t.id === 'dname') { const n = cleanTitle(t.value), hit = n && resolve(n), old = d.name; if (!n || (hit && hit.id !== d.id)) { t.value = old; return toast(n ? `There is already something called “${hit.title}”.` : 'A design needs a name.'); } d.name = n; saveDesign(d); if (n !== old) renameLinks(old, n); userEdit(); return; }
  if (t.dataset.step) { d.done = d.done.filter(x => x !== t.dataset.step); if (t.checked) d.done.push(t.dataset.step); saveDesign(d); t.closest('li').classList.toggle('done', t.checked); return userEdit(); }
  if (t.dataset.p && t.type === 'checkbox') { change(d, d => d.p[t.dataset.p] = t.checked); $$('.num[data-dep]').forEach(n => { if (n.dataset.dep) n.hidden = !d.p[n.dataset.dep]; }); return userEdit(); }
  if (t.dataset.ref) { $$(`input[data-ref="${t.dataset.ref}"]`).forEach(x => x.value = snap1(getParam(d, t.dataset.ref))); if (t.closest('.board')) redrawBoard(); return; }
  if (t.dataset.pname) { const ref = t.dataset.pname, id = partOf(ref), n = t.value.trim(); change(d, d => { const s = shapeOf(d, ref); if (ref[0] === 'q') { if (n) s.par[id].name = n; } else { s.en = {...s.en}; if (n) s.en[id] = n; else delete s.en[id]; } }, true); return userEdit(); }
  if (t.id === 'dsnap') { UI.snap = +t.value; return paint(); }
  if (t.id === 'dzoom') { t.value = UI.draw.zoom; return; }
  if (t.dataset.s) { const id = t.closest('[data-shape]').dataset.shape, k = t.dataset.s, v = k === 'pair' ? t.checked : k === 'add' ? t.value === '1' : k === 'qty' || k === 'sa' ? +t.value : t.value; UI.shape = id; const n = d.seams.length; change(d, d => { d.shapes.find(s => s.id === id)[k] = v; }, true); if (d.seams.length < n) toast('Seams of the pieces you took away were removed.', () => A.undo()); return userEdit(); }
  if (t.dataset.fab && t.type === 'number') { change(d, d => d[t.dataset.fab][t.dataset.k] = +t.value); t.value = d[t.dataset.fab][t.dataset.k]; return userEdit(); }
});
document.addEventListener('paste', e => { if (e.target.id !== 'body') return; const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); addPhoto(f, e.target); } });
document.addEventListener('keydown', e => {
  if (Pop.el && e.target === Pop.ta) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); Pop.i = (Pop.i + (e.key === 'ArrowDown' ? 1 : -1) + Pop.items.length) % Pop.items.length; return popDraw(); }
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return popTake(Pop.i); }
    if (e.key === 'Escape') { e.preventDefault(); return popClose(); }
  }
  if (e.key === 'Escape' && UI.editing && !$('dialog[open]')) return A.done();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (route().v !== 'page') { go('wiki'); setTimeout(() => $('#q')?.focus(), 30); } else $('#q')?.focus(); }
  if (e.target.id === 'q' && e.key === 'Enter') { const a = $('#plist a, #plist .add'); a?.click(); }
});
document.addEventListener('keyup', e => { if (e.target.classList?.contains('wikitext') && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) popCheck(e.target); });
addEventListener('hashchange', () => { flush(); render(); });
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if ($('#sew').open) lock(); });

//BOARD
//FITVIEW
//IMPORT
//PROJECT
(async () => {
  await Store.open();
  meta = {...meta, ...(Store.get('meta') || {})};
  for (const [id, title, tag, aliases, body] of SEED) {
    const p = getPage(id);
    if (!p && !meta.seeded.includes(id)) await Store.set('page:' + id, {id, title: freeTitle(title, id), tag, aliases, body, seed: true, created: Date.now(), updated: 0});
    else if (p && p.seed && !p.touched && p.body !== body) await Store.set('page:' + id, {...p, tag, aliases, body});
    if (!meta.seeded.includes(id)) meta.seeded.push(id);
  }
  if (!meta.seeded.includes('d1')) { meta.seeded.push('d1'); newDesign('pouch', 'Example pouch'); newDesign('tote', 'Example tote'); }
  for (const d of designs()) if (!Array.isArray(d.shapes) || !Array.isArray(d.seams)) await Store.set('design:' + d.id, normDesign(d));
  await saveMeta();
  Store.onRemote = k => { if (k === 'meta') { meta = {...meta, ...Store.get('meta')}; return; } if (!UI.editing && !$('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render(); };
  Store.onError = () => toast('This browser could not save. Make a backup now.');
  if (!Store.ok) $('#nostore').hidden = false;
  render();
})();
