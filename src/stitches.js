/* The 34 dial positions of the Singer Heavy Duty 4552 (manual p.15), drawn as our own simplified sketches.
   Key = row + dial position. Row A uses a length of 0-4, row B is S1, row C is S2. */
const arc = (bulge, from, to) => Array.from({length: 13}, (_, i) => { const t = i / 12; return [bulge * Math.sin(Math.PI * t), from + (to - from) * t]; });
const SK = {
  A1: {p: 3, l: [[[3, .3], [3, 2.4]]]},
  A2: {p: 4, l: [[[0, 0], [6, 2], [0, 4]]]},
  A3: {p: 6, dash: 1, l: [[[0, 0], [6, 3], [0, 6]]]},
  A4: {p: 6, l: [[[5, 0], [5, .8]], [[5, 1.2], [5, 1.9], [0, 2.7], [5, 3.5], [5, 4.2]], [[5, 4.7], [5, 5.6]]]},
  A5: {p: 5, l: [[[5, 0], [3.6, .6], [5, 1.2], [0, 2], [5, 2.8], [3.6, 3.3], [5, 3.9], [3.6, 4.4], [5, 5]]]},
  A6: {p: 6, l: [[[0, .4], [6, 0]]], f: [[[0, .4], [6, 3.4], [6, 6], [0, 3]]]},
  A7: {p: 8, f: [[[2, 0], [4, 0], [4, 2], [2, 2]], [[0, 2], [2, 2], [2, 4], [0, 4]], [[2, 4], [4, 4], [4, 6], [2, 6]], [[4, 6], [6, 6], [6, 8], [4, 8]]]},
  A8: {p: 6, f: [[...arc(6, 0, 6), ...arc(3, 6, 0)]]},
  A9: {p: 6, l: [[[3, 0], [3, .6], [0, 1.8], [3, 3], [3, 3.6], [6, 4.8], [3, 6]]]},
  A10: {p: 6, l: [[[6, 0], [6, 1.3], [0, 2], [0, 4], [6, 4.7], [6, 6]]]},
  A11: {p: 6, l: [[[1, 0], [1, .8]], [[1, 1.2], [1, 1.9], [6, 2.7], [1, 3.5], [1, 4.2]], [[1, 4.7], [1, 5.6]]]},
  A12: {hole: 1},
  B1: {p: 3, l: [[[2, .3], [2, 2.4]], [[3, .3], [3, 2.4]], [[4, .3], [4, 2.4]]]},
  B2: {p: 6, l: [[[0, 0], [6, 2.4]], [[0, .8], [6, 3.2]], [[6, 2.4], [0, 5]], [[6, 3.2], [0, 5.8]]]},
  B3: {p: 6, l: [[[0, 0], [4, 3], [0, 6]], [[6, 0], [2, 3], [6, 6]]]},
  B4: {p: 4, l: [[[6, 0], [0, 2], [6, 4]], [[6, .3], [6, 3.6]]]},
  B5: {p: 4, l: [[[4.4, 0], [6, 1.8], [4.4, 4]], [[6, 1.8], [0, 3.8]]]},
  B6: {p: 14, l: [[[0, 0], [2, 2.2], [0, 4.5], [6, 7], [3.4, 9], [6, 11], [0, 14]], [[2, 2.2], [3.6, 1.4]], [[3.4, 9], [2, 8.6]], [[6, 11], [5.4, 13]]]},
  B7: {p: 11, l: [[[0, 0], [4, 4], [2, 5.5], [6, 9.5]], [[4, 0], [0, 4]], [[6, 5.5], [2, 9.5], [4, 11]]]},
  B8: {p: 14, l: [[[5, 0], [2.6, 2.4], [4.6, 4.6], [0, 7], [4, 9.4], [2.6, 11.6], [5, 14]], [[4.6, 4.6], [2, 5.4], [2.6, 8.2]]]},
  B9: {p: 6, l: [[[3, 0], [3, 6]], [[3, 0], [0, 2.4]], [[3, 2.8], [6, 5.2]]]},
  B10: {p: 4, l: [[[0, .3], [0, 3.6]], [[6, .3], [6, 3.6]], [[0, 0], [6, 2], [0, 4]]]},
  B11: {p: 4, l: [[[0, .3], [0, 3.6]], [[0, 1.4], [6, 3.2]]]},
  C1: {same: 'B1'}, C2: {same: 'B2'},
  C3: {p: 6, l: [[[0, 0], [2, 3], [4, 6]], [[4, 0], [2, 3]], [[6, 3], [4, 6]]]},
  C4: {p: 4, l: [[[6, .3], [6, 3.6]], [[0, 0], [6, 2]]]},
  C5: {p: 4.4, l: [[[6, 0], [0, 2.2], [6, 4.4]], [[6, 0], [4.4, 2.2], [6, 4.4]]]},
  C6: {p: 12, l: [[[5.4, 0], [6, 2], [0, 0], [1, 2.4], [0, 4.6], [5, 7], [0, 9], [6, 12]], [[1, 2.4], [2, 1.6]], [[5, 7], [2, 8.6]]]},
  C7: {p: 16, l: [[[3, 0], [6, 2.6], [0, 8], [6, 13.2], [3, 16]], [[1.6, 2], [4, 4.4]], [[4, 8.2], [2, 9.8]]]},
  C8: {p: 14, l: [[[5, 0], [2.8, 2.4], [5, 4.6], [1.4, 7], [3, 9], [5, 11.6], [3, 14]], [[1.4, 7], [0, 6.4]], [[3, 9], [4.4, 7.8]]]},
  C9: {p: 4, l: [[[3, 0], [0, 2], [3, 4]], [[3, 0], [6, 2], [3, 4]], [[3, 0], [3, 4]]]},
  C10: {p: 4, l: [[[6, 0], [0, 2], [6, 4]], [[0, .2], [0, 2]], [[6, 2.2], [6, 4]]]},
  C11: {p: 4, l: [[[0, 0], [6, 2], [0, 4]], [[0, .3], [0, 3.6]]]},
};
const ROWS = {A: 'your chosen length', B: 'S1', C: 'S2'};
const NAMES = {
  A1: ['Straight stitch', 'Rechte steek', 'The everyday seam. Holds two woven pieces together.'],
  A2: ['Zigzag', 'Zigzagsteek', 'Appliqué, ribbons, edges and patches. Gives a little when stretched.'],
  A3: ['Multi-step zigzag', 'Multi-step zigzagsteek', 'Finishes raw edges flatter than plain zigzag. Also elastic and tears.', 1],
  A4: ['Blind hem', 'Blindzoomsteek', 'Nearly invisible hems in woven fabric.'],
  A5: ['Stretch blind hem', 'Blindzoomsteek voor elastische stoffen', 'Nearly invisible hems in knits.', 1],
  A12: ['Buttonhole', 'Knoopsgat', 'One-step buttonhole, sized by the button in the foot.'],
  B1: ['Straight stretch', 'Rechte elastische steek', 'Forward, back, forward again. Very strong, and slow to unpick.', 1],
  B2: ['Reinforced zigzag', 'Versterkte zigzagsteek', 'Joins fabric edge to edge, or overlapped leather. Also decorative.', 1],
  B3: ['Honeycomb', 'Honingraatsteek', 'Elastic, smocking and decorative hems.', 1],
  B4: ['Overedge', 'Afwerksteek', 'Sews and finishes a stretch seam in one pass. Trim afterwards.', 1],
  B10: ['Closed overlock', 'Gesloten overlocksteek', 'Decorative hems, overlapped seams, belts and bands in stretch fabric.', 1],
  B11: ['Slant overlock', 'Schuine overlocksteek', 'Sews and finishes a stretch seam in one pass. Stretchier than a normal seam.', 1],
};
const ALLST = Object.keys(SK).map(id => {
  const src = SK[id].same || id, n = NAMES[src], row = id[0], pos = +id.slice(1);
  return {id, row, pos, name: n ? n[0] : `Decorative ${row === 'A' ? '' : ROWS[row] + '-'}${pos}`, nl: n ? n[1] : 'Decoratieve steek',
    use: n ? n[2] : 'Decorative. Put stabiliser underneath and test the tension first.', stretch: !!(n && n[3]), named: !!n, same: SK[id].same};
});
const ST = Object.fromEntries(ALLST.map(s => [s.id, s]));

function stitchSVG(id, h = 64, cls = '') {
  const s = SK[SK[id].same || id], H = 24;
  let g = '';
  const pts = a => a.map(q => q[0].toFixed(2) + ',' + q[1].toFixed(2)).join(' ');
  if (s.hole) {
    g = '<path d="M0 0H6V2.4H0ZM0 21.6H6V24H0Z" class="fl"/>';
    for (let y = 3.4; y < 21; y += 1.6) g += `<path d="M0 ${y}H2.1M3.9 ${y}H6"/>`;
  } else for (let y = 0; y < H - .1; y += s.p) {
    const mv = a => a.map(q => [q[0], q[1] + y]);
    for (const a of s.l || []) g += `<polyline points="${pts(mv(a))}"${s.dash ? ' stroke-dasharray="1 .75"' : ''}/>`;
    for (const a of s.f || []) g += `<polygon class="fl" points="${pts(mv(a))}"/>`;
  }
  const cid = 'c' + Math.random().toString(36).slice(2, 8);
  return `<svg class="st ${cls}" viewBox="-1 0 8 24" height="${h}" width="${h / 3}" aria-hidden="true"><clipPath id="${cid}"><rect x="-1" width="8" height="24"/></clipPath><g clip-path="url(#${cid})">${g}</g></svg>`;
}

const FAB = [
  {id: 'l', name: 'Light woven', eg: 'thin cotton, voile, silk', needle: 'Universal 70–80', len: '2–2.5', wclass: 'light'},
  {id: 'm', name: 'Medium woven', eg: 'quilting cotton, linen', needle: 'Universal 80–90', len: '2.5', wclass: 'medium'},
  {id: 'h', name: 'Heavy woven', eg: 'canvas, denim, wool', needle: 'Denim 100, or 110 for upholstery', len: '3–3.5', wclass: 'heavy'},
  {id: 'k', name: 'Stretch', eg: 'jersey, sweatshirt, swimwear', needle: 'Stretch 75–90', len: '2.5', wclass: 'stretch'},
  {id: 'v', name: 'Leather and vinyl', eg: 'leather, oilcloth, vinyl', needle: 'Leather 90–100 (denim for vinyl)', len: '3.5–4', wclass: 'tough'},
];
/* rank string follows FAB order: B best, O works, x avoid, - leave out. src: manual page, or '' for general practice. */
const o = (s, rank, why, set = {}, src = '') => ({s, rank, why, src, ...set});
const JOBS = [
  {id: 'join', name: 'Join two pieces', nl: 'naad', opts: [
    o('A1', 'BBB-B', 'Neat, easy to unpick, and all a woven seam needs.', {}, 17),
    o('B11', '---B-', 'Sews the seam and finishes the edge in one pass, and stretches with the fabric. Trim afterwards.', {wid: '5'}, 19),
    o('B1', '-O-O-', 'Stretches and is very strong. Hard to unpick, so be sure first.', {}, 18),
    o('A2', '---O-', 'A very narrow zigzag. Looks like a straight seam but gives a little.', {wid: '0.5–1', len: '2.5'}),
    o('A1', '---x-', 'The thread snaps when the fabric stretches.', {}),
    o('B1', '----x', 'Three passes punch so many holes that leather tears along the line.', {})]},
  {id: 'strong', name: 'Make a seam extra strong', nl: 'verstevigen', opts: [
    o('B1', 'xBBBx', 'Every stitch is sewn three times. For crotch seams, armholes and bag straps.', {}, 18),
    o('A1', 'BOO-B', 'Sew the seam twice, the second line right on or 2 mm beside the first.', {}),
  ], no: {}},
  {id: 'fray', name: 'Stop a raw edge fraying', nl: 'afwerken', opts: [
    o('A3', 'BBBO-', 'Smaller stitches keep the edge flatter than a plain zigzag.', {wid: '3–5', len: '1'}, 18),
    o('A2', 'xOO--', 'Quick, and fine on firm fabric. It curls thin fabric into a ridge.', {wid: '4–5', len: '2'}),
    o('B11', '---B-', 'Only when you also sew the seam in the same pass. Most knits do not fray at all.', {wid: '5'}, 19)],
    none: {v: 'Leather, vinyl and oilcloth do not fray. Leave the edge raw.'}},
  {id: 'hidden', name: 'Hem that hardly shows', nl: 'blindzoom', opts: [
    o('A4', 'OBBx-', 'Catches one thread of the front every few stitches. Finish the raw edge first.', {wid: '3–4', len: '1–2', foot: 'Blind hem (F)'}, 19),
    o('A5', '---B-', 'The same idea with small zigzags, so the hem can stretch.', {wid: '3–4', len: '1–2', foot: 'Blind hem (F)'}, 19)],
    none: {v: 'A blind hem does not work here. Fold once, clip or glue, and topstitch.'}},
  {id: 'hem', name: 'Hem with visible stitching', nl: 'zoom', opts: [
    o('A1', 'BBB-B', 'Fold, press, and sew close to the inner fold.', {}, 17),
    o('B10', '---B-', 'Covers the raw edge and stretches. Sew from the right side, then trim.', {wid: '5–6'}, 20),
    o('A1', '---O-', 'With a twin needle you get two neat rows that give a little. Needle position must be centre. The twin needle is not in the box.', {len: '2.5–3'}, 16),
    o('A2', '---O-', 'Simple and stretchy, with a homemade look.', {wid: '2–3', len: '2.5'})]},
  {id: 'top', name: 'Topstitch', nl: 'doorstikken', opts: [
    o('A1', 'BBB-B', 'Use a longer stitch than in the seam. It looks calmer and sits flatter.', {len: '3–4', needle: 'left or right to follow an edge'}, 16),
    o('B1', '--OB-', 'A bold, thick line for jeans, and it survives stretch.', {}, 18)]},
  {id: 'zip', name: 'Sew in a zip', nl: 'ritssluiting', opts: [
    o('A1', 'BBBBB', 'Set the needle to the side where the zip teeth are not, so it clears the foot. Back the opening with interfacing on stretch fabric.', {len: '2–3', foot: 'Zip foot', needle: 'left or right'}, 24)]},
  {id: 'strap', name: 'Attach a strap or webbing', nl: 'band, hengsel', opts: [
    o('A1', 'BBB-B', 'Sew a square with a cross inside it. Spreads the load.', {len: '3'}),
    o('B1', '-OOB-', 'Two short lines of this hold as much as you will ever need.', {}, 18)]},
  {id: 'elastic', name: 'Sew on elastic', nl: 'elastiek', opts: [
    o('A3', 'BBBB-', 'Lies flat and stretches fully. Stretch the elastic, not the fabric.', {wid: '5', len: '1–2'}, 5),
    o('B3', 'OOOO-', 'Decorative and very stretchy. Good for wide elastic that shows.', {wid: '5–6'}, 5),
    o('A2', 'OOOO-', 'Fine for narrow elastic.', {wid: '3–4', len: '2–2.5'}),
    o('A1', 'xxxx-', 'The thread breaks the first time you stretch it.', {})],
    none: {v: 'Elastic is rarely sewn straight onto leather or vinyl. Sew it to a fabric strip first.'}},
  {id: 'baste', name: 'Hold it for now (baste)', nl: 'rijgen', opts: [
    o('A1', 'BBBB-', 'Longest stitch and low tension, so you can pull it out again.', {len: '4', tens: '2'}, 24),
    o('A1', '----x', 'Needle holes stay visible forever. Use clips or tape.', {})]},
  {id: 'gather', name: 'Gather fabric', nl: 'rimpelen', opts: [
    o('A1', 'BBBO-', 'Two parallel rows, no backstitching. Pull both bobbin threads together.', {len: '4', tens: '2–3'})],
    none: {v: 'Too stiff to gather. Use pleats.'}},
  {id: 'patch', name: 'Appliqué or patch', nl: 'applicatie', opts: [
    o('A2', 'BBBO-', 'For a mending patch use length 2. For a solid satin edge, go to about 0.5 with stabiliser underneath.', {wid: '4–6', len: '2'}, 20),
    o('A3', 'OOOB-', 'Softer and flatter than zigzag. Best on fabric that moves.', {wid: '5', len: '1–2'}, 20),
    o('A1', 'O-O-B', 'Straight line 2 mm inside the edge. The edge may fray a little on woven fabric.', {})]},
  {id: 'mend', name: 'Mend a tear or small hole', nl: 'stoppen', opts: [
    o('A3', 'BBBB-', 'Put a scrap underneath, then sew overlapping rows until the damage is covered.', {wid: '5', len: '1–2'}, 21),
    o('A2', 'OOOO-', 'Works the same way, a little stiffer.', {wid: '4–6', len: '2'}, 21)],
    none: {v: 'Glue a patch behind it. More needle holes make the tear longer.'}},
  {id: 'edges', name: 'Join edges without a seam', nl: 'rand tegen rand', opts: [
    o('B2', '-BBOB', 'Bridges two edges that touch, or two overlapped layers of leather.', {wid: '5–6'}, 5),
    o('A3', 'BO-B-', 'Lighter and flatter. Good for joining strips of wadding or elastic.', {wid: '5–6', len: '1–1.5'})]},
  {id: 'buttonhole', name: 'Make a buttonhole', nl: 'knoopsgat', opts: [
    o('A12', 'BBBO-', 'The button sits in the back of the foot and sets the size. Reinforce the fabric and lower the buttonhole lever. On stretch fabric, sew over a cord so it does not grow.', {wid: '5', len: 'buttonhole zone (0–1)', foot: 'One-step buttonhole'}, 22)],
    none: {v: 'A dense buttonhole cuts through leather. Use a snap or a punched slot.'}},
  {id: 'button', name: 'Sew on a button', nl: 'knoop aannaaien', opts: [
    o('A2', 'BBBBO', 'Lower the feed teeth so nothing moves. Turn the handwheel first to check that the needle lands in both holes.', {wid: '3–4', len: 'no effect, feed teeth down', tens: '2–4', foot: 'Button foot (not in the box), or none for hand-turned stitches'}, 23)]},
  {id: 'deco', name: 'Decorate', nl: 'versieren', opts: [
    ...['A6', 'A7', 'A8'].map(s => o(s, 'OBOO-', 'Solid satin shape. Needs a short length and stabiliser.', {wid: '5–6', len: '0.5'}, 5)),
    ...['C5', 'C9', 'B9', 'C3'].map(s => o(s, 'OBBB-', 'Open line pattern. Looks good in thicker thread.', {wid: '5–6'}, 5))],
    none: {v: 'Dense patterns perforate leather. A long straight stitch in a contrasting colour works best.'}},
];
/* turn an option into dial settings for one fabric */
function settings(opt, fid) {
  const f = FAB.find(x => x.id === fid) || FAB[1], st = ST[opt.s];
  return {s: opt.s, fab: f.id,
    len: st.row !== 'A' ? ROWS[st.row] : opt.len || f.len,
    wid: opt.wid || (['A1', 'B1'].includes(opt.s) ? '0' : '5'),
    tens: opt.tens || '3–5, start at 4',
    pos: opt.needle || 'centre',
    foot: opt.foot || (fid === 'v' ? 'Glide foot' : 'Universal'),
    needle: f.needle};
}
