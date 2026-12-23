'use strict';
const isNode = typeof module !== 'undefined';
if (isNode) Object.assign(globalThis, require('./data.js'));

const leatherOf = (i) => i && (i.colour === 'Brown' ? 'brown' : i.colour === 'Black' ? 'black' : null);

/* outfit: {top,bottom,shoes,belt,layer}; temp in °C or null */
function judge(outfit, style, temp) {
  const o = outfit, all = [o.top, o.bottom, o.shoes, o.belt, o.layer].filter(Boolean);
  const wear = [o.top, o.bottom, o.shoes, o.layer].filter(Boolean);
  const levels = wear.map((i) => i.level);
  const gap = levels.length ? Math.max(...levels) - Math.min(...levels) : 0;
  const accents = all.filter((i) => ACCENTS.includes(i.colour)).length;
  const patterns = all.filter((i) => i.pattern && i.pattern !== 'Plain').length;
  const rule = (name, ok, good, bad) => ({ name, ok, why: ok ? good : bad });
  const belt = leatherOf(o.belt), shoe = leatherOf(o.shoes);
  const match = !belt || !shoe || belt === shoe;
  const leather = rule('Leather', match, 'Belt and shoes do not clash.', 'Swap to a ' + shoe + ' belt.');
  const heavy = [o.top, o.layer].some((i) => i && i.heavy);
  const weather = temp == null ? rule('Weather', true, 'Not checked: no weather yet.', '')
    : rule('Weather', !(heavy && temp >= 22), 'Fine for ' + Math.round(temp) + '°.', 'Too heavy for ' + Math.round(temp) + '°.');
  if (style === 'Business formal') return [
    rule('Shirt', !!o.top && o.top.cat === 'Shirt' && o.top.level === 3, 'A formal shirt.', 'Wear a formal shirt, such as a white Oxford.'),
    rule('Trousers', !!o.bottom && o.bottom.level === 3, 'Formal trousers.', 'Wear formal trousers, such as charcoal.'),
    rule('Shoes', !!o.shoes && o.shoes.level === 3, 'Formal shoes.', 'Wear derbies or Oxfords.'),
    rule('Belt', !!belt && match, 'Belt matches the shoes.', 'Add a ' + (shoe || 'matching') + ' belt.'),
    weather];
  const formality = rule('Formality', gap <= 1, 'The pieces are at a similar level.', 'Dressy and very casual pieces are mixed.');
  if (style === 'Smart casual') return [
    rule('Colour', accents <= 2, 'Up to two accents work here.', 'Too many accent colours.'),
    formality,
    rule('Pattern', patterns <= 1, 'No clashing patterns.', 'Keep only one patterned piece.'),
    leather, weather];
  return [
    rule('Colour', accents <= 1, 'At most one accent colour.', 'Two accent colours compete. Make one neutral.'),
    formality,
    rule('Restraint', !all.some((i) => i.pattern === 'Graphic'), 'No graphic prints.', 'Swap the graphic piece for a plain one.'),
    leather, weather];
}

function silhouette(top, bottom) {
  if (!top || !bottom) return { verdict: 'Pick two', fix: 'Choose a top and trousers.' };
  const t = top.cut, b = bottom.cut;
  if (!t || !b) return { verdict: 'Cut not set', fix: 'Try on the ' + (!t ? 'top' : 'trousers') + ' and record its cut.' };
  const sharp = (x) => x === 'Fitted' || x === 'Tailored';
  if (t === 'Loose' || b === 'Loose') return { verdict: 'Baggy', fix: 'Swap the ' + (t === 'Loose' ? 'top' : 'trousers') + ' for a tailored cut.' };
  if (sharp(t) && sharp(b)) return { verdict: 'Sharp', fix: 'Clean lines top and bottom.' };
  return { verdict: 'Soft', fix: 'Swap the ' + (!sharp(t) ? 'top' : 'trousers') + ' for a tailored cut.' };
}

/* All outfits for a mode that break no rule, best first. */
function suggest(items, mode, style, temp, worn) {
  const by = (slot) => items.filter((i) => CATS[i.cat] && CATS[i.cat][0] === slot);
  const rank = mode === 'Formal' ? 'Business formal' : (style === 'Business formal' || !RULED.includes(style) ? 'Old money' : style);
  const fits = (i) => mode === 'Formal' ? i.level === 3 : mode === 'Smart' ? i.level >= 2 : i.level <= 2;
  const last = {};
  (worn || []).forEach((w) => w.ids.forEach((id) => { last[id] = Math.max(last[id] || 0, w.at); }));
  const belts = by('belt'), out = [];
  for (const top of by('top').filter(fits)) for (const bottom of by('bottom').filter(fits)) for (const shoes of by('shoes')) {
    if (mode === 'Formal' && shoes.level !== 3) continue;
    const belt = belts.find((b) => leatherOf(b) === leatherOf(shoes));
    const o = { top, bottom, shoes, belt };
    if (judge(o, rank, temp).some((r) => !r.ok)) continue;
    const sil = silhouette(top, bottom).verdict;
    o.score = (sil === 'Sharp' ? 2 : sil === 'Baggy' ? -3 : 0);
    o.last = (last[top.id] || 0) + (last[bottom.id] || 0);
    out.push(o);
  }
  return out.sort((a, b) => b.score - a.score || a.last - b.last);
}
if (isNode) module.exports = { judge, silhouette, suggest, leatherOf };
