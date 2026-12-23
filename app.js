'use strict';
const fresh = () => ({ app: 'wardrobe', v: 1, theme: 'light', style: 'Old money', items: [], bought: {}, measures: {}, worn: [], lastBackup: null });
function parse(text) {
  const s = JSON.parse(text);
  const ok = s && s.app === 'wardrobe' && s.v === 1 && Array.isArray(s.items) && Array.isArray(s.worn)
    && s.items.every((i) => i && /^[\w-]+$/.test(i.id) && CATS[i.cat] && typeof i.name === 'string'
      && COLOURS.some((c) => c[0] === i.colour) && ['', ...CUTS].includes(i.cut) && [1, 2, 3].includes(i.level))
    && s.worn.every((w) => w && Array.isArray(w.ids));
  if (!ok) throw new Error('This is not a wardrobe backup');
  return Object.assign(fresh(), s);
}
const hasData = (s) => s.items.length > 0 || Object.keys(s.measures).length > 0 || Object.keys(s.bought).length > 0;
const keep = createKeep({ key: 'wardrobe-app', parse, fresh, hasData, onError: (m) => toast(m) });
const photoStore = createPhotos('wardrobe-app');
let state = keep.load(), photos = {}, ui = { mode: 'Smart', index: 0, check: {}, fit: {}, extras: {}, form: null, checkStyle: null };
let weather = null;
try { const w = JSON.parse(localStorage.getItem('wardrobe-app.weather')); if (w && Date.now() - w.at < 3 * 3600e3) weather = w; } catch (e) {}
const temp = () => (weather ? weather.temp : null);
const save = () => keep.save(state);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (n) => (COLOURS.find((c) => c[0] === n) || [0, '#ccc'])[1];
const item = (id) => state.items.find((i) => i.id === id);
let toastTimer;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3500); }
const thumb = (i) => photos[i.id] ? `<img class="thumb" src="${esc(photos[i.id])}" alt="">` : `<span class="thumb" style="background:${hex(i.colour)}"></span>`;
const chips = (act, names, on, cls = '') => `<div class="chips ${cls}">${names.map((n) => `<button class="chip" data-act="${act}" data-v="${esc(n)}" aria-pressed="${n === on}">${esc(n)}</button>`).join('')}</div>`;
const head = (title, sub = '', back = '', kicker = '') => `<header>${back ? `<a class="back" href="#${back[0]}">‹ ${back[1]}</a>` : ''}${kicker ? `<div class="kicker">${kicker}</div>` : ''}<h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</header>`;
const backupAge = () => (state.lastBackup ? Math.floor((Date.now() - state.lastBackup) / 864e5) : null);
const backupLabel = () => { const d = backupAge(); return d === null ? 'No backup saved yet' : d === 0 ? 'Last backup: today' : `Last backup: ${d} day${d > 1 ? 's' : ''} ago`; };

const views = {
  home() {
    const n = STARTER.filter((s) => state.bought[s[0]]).length;
    const row = (s) => { const done = state.bought[s[0]]; return `<a class="row" href="#fit/${s[0]}"><span class="dot" style="background:${s[3] === 'Brown' ? '#4A2F20' : hex(s[3])}"></span><b>${s[1]}</b><span class="side">${done ? 'Bought ✓' : FITS[s[2]] ? 'Fit check ›' : ''}</span></a>`; };
    const due = hasData(state) && (backupAge() === null || backupAge() >= 7);
    return head('Build the foundation', `<span>${n} of ${STARTER.length} bought</span><a class="pill" href="#measure">My measurements</a>`, '', 'MY WARDROBE')
      + `<main>${due ? '<a class="banner warn" href="#backup">Back up now. Your photos and items exist only on this phone.</a>' : ''}
      <div class="banner">Buy these five first. Together they make <b>4 smart outfits</b>.</div>${STARTER.filter((s) => s[5]).map(row).join('')}
      <h2>Then add</h2>${STARTER.filter((s) => !s[5]).map(row).join('')}</main>`;
  },
  fit(id) {
    const s = STARTER.find((x) => x[0] === id); if (!s) return views.home();
    const checks = FITS[s[2]], done = ui.fit[id] || (ui.fit[id] = {});
    const left = checks.filter((c) => !done[c[0]]).length;
    return head('Fit check', `<span>${s[1]} · try it on before you keep it</span>`, ['home', 'Home'])
      + `<main>${checks.map((c) => `<button class="check" data-act="tick" data-v="${c[0]}" data-id="${id}" aria-pressed="${!!done[c[0]]}"><span class="box">${done[c[0]] ? '✓' : ''}</span><span><b>${c[0]}</b><small>${c[1]}</small></span></button>`).join('')}
      <div class="status">${state.bought[id] ? 'Already marked as bought' : left ? left + ' checks left' : 'Good fit'}</div>
      ${state.bought[id] ? `<button class="btn ghost" data-act="unbuy" data-id="${id}">Not bought after all</button>` : `<button class="btn" data-act="buy" data-id="${id}" ${left ? 'disabled' : ''}>Mark as bought</button>`}</main>`;
  },
  today() {
    const list = suggest(state.items, ui.mode, state.style, temp(), state.worn);
    const o = list.length ? list[ui.index % list.length] : null;
    const w = weather ? `${Math.round(weather.temp)}°, ${weather.humidity}% humidity` : '<button class="pill" data-act="weather">Use my location for weather</button>';
    let body;
    if (o) {
      const layers = state.items.filter((i) => CATS[i.cat][0] === 'layer' && !(i.heavy && temp() >= 22));
      const rows = [['Top', o.top], ['Bottom', o.bottom], ['Shoes', o.shoes]];
      if (o.belt) rows.push(['Belt', o.belt]);
      ['Watch', 'Chain', 'Socks'].forEach((c) => { const x = ui.extras[c] && state.items.find((i) => i.cat === c); if (x) rows.push([c, x]); });
      if (ui.extras.Jacket && layers[0]) rows.push(['Jacket', layers[0]]);
      o.ids = rows.map((r) => r[1].id);
      ui.current = o.ids;
      const sil = silhouette(o.top, o.bottom);
      body = `<div class="card">${rows.map((r) => `<div class="piece">${thumb(r[1])}<span><small>${r[0]}</small><b>${esc(r[1].name)}</b></span></div>`).join('')}</div>
        <div class="note">Silhouette: <b>${sil.verdict}</b>. ${sil.fix}</div>
        <div class="label">Finishing touches (optional)</div><div class="chips wrap">${['Watch', 'Chain', 'Socks', 'Jacket'].map((n) => `<button class="chip brown" data-act="extra" data-v="${n}" aria-pressed="${!!ui.extras[n]}">${n}</button>`).join('')}</div>
        <button class="btn" data-act="wear">Wear this</button>
        ${list.length > 1 ? `<button class="btn ghost" data-act="next">Show another (${ui.index % list.length + 1} of ${list.length})</button>` : ''}`;
    } else {
      const need = ui.mode === 'Formal' ? 'a formal shirt, formal trousers, formal shoes and a matching belt' : 'a top, trousers and shoes at this level that pass the rules';
      body = `<div class="card pad">No ${ui.mode.toLowerCase()} outfit yet. Add ${need}.</div><a class="btn" href="#add">Add an item</a>`;
    }
    return head("Today's outfit", w) + `<main>${chips('mode', LEVELS, ui.mode)}${body}<a class="btn ghost" href="#check">Check my own combination</a></main>`;
  },
  check() {
    const slots = [['top', 'Top'], ['bottom', 'Bottom'], ['shoes', 'Shoes'], ['belt', 'Belt'], ['layer', 'Layer']];
    const outfit = {};
    const selects = slots.map(([k, label]) => {
      const list = state.items.filter((i) => CATS[i.cat][0] === k);
      const optional = k === 'belt' || k === 'layer';
      let id = ui.check[k];
      if (id === undefined || (id && !item(id))) {
        const match = k === 'belt' && list.find((i) => leatherOf(i) === leatherOf(outfit.shoes));
        id = match ? match.id : optional || !list[0] ? '' : list[0].id;
      }
      outfit[k] = item(id);
      return `<label class="slot"><span>${label}</span><select data-change="slot" data-k="${k}">${optional || !list.length ? '<option value="">None</option>' : ''}${list.map((i) => `<option value="${i.id}" ${i.id === id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select></label>`;
    }).join('');
    const style = ui.checkStyle || (RULED.includes(state.style) ? state.style : 'Old money');
    let result = '<div class="card pad">Add at least a top, trousers and shoes to check a combination.</div>';
    if (outfit.top && outfit.bottom && outfit.shoes) {
      const rules = judge(outfit, style, temp()), fails = rules.filter((r) => !r.ok).length;
      result = `<div class="verdict ${fails ? 'bad' : ''}">${fails ? (fails === 1 ? 'Change one thing' : 'Change ' + fails + ' things') : 'Goes well'}</div>
        ${rules.map((r) => `<div class="rule"><b class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✓' : '✗'}</b><span><b>${r.name}:</b> ${r.why}</span></div>`).join('')}
        <a class="btn ghost" href="#silhouette">Check the silhouette</a>`;
    }
    return head('Does it go?', '', ['today', 'Today']) + `<main>${chips('checkStyle', RULED, style)}${selects}${result}</main>`;
  },
  silhouette() {
    const top = item(ui.check.top) || state.items.find((i) => CATS[i.cat][0] === 'top');
    const bottom = item(ui.check.bottom) || state.items.find((i) => CATS[i.cat][0] === 'bottom');
    const t = (top && top.cut) || 'Tailored', b = (bottom && bottom.cut) || 'Tailored';
    const [s, w] = { Fitted: [44, 30], Tailored: [48, 34], Regular: [50, 45], Loose: [62, 60] }[t];
    const [th, hem] = { Fitted: [24, 14], Tailored: [28, 19], Regular: [33, 28], Loose: [42, 44] }[b];
    const pts = (a) => a.map((p) => p.join(',')).join(' ');
    const leg = (d) => pts([[100, 180], [100 + d * Math.max(w, 34), 180], [100 + d * (4 + th), 240], [100 + d * (10 + hem), 330], [100 + d * 10, 330], [100 + d * 2, 205]]);
    const r = silhouette(top, bottom);
    return head('Silhouette', '<span>How sharp does it look?</span>', ['check', 'Outfit check']) + `<main>
      ${top && bottom ? `<div class="note">${esc(top.name)} (${top.cut || 'cut not set'}) with ${esc(bottom.name)} (${bottom.cut || 'cut not set'})</div>` : ''}
      <div class="card pad center"><svg width="200" height="340" viewBox="0 0 200 340" role="img" aria-label="Outline of the outfit shape"><circle cx="100" cy="34" r="22" fill="#C9B99A"/><polygon points="${pts([[100 - s, 66], [100 + s, 66], [100 + w, 180], [100 - w, 180]])}" fill="#24483A"/><polygon points="${leg(-1)}" style="fill:var(--ink)"/><polygon points="${leg(1)}" style="fill:var(--ink)"/></svg></div>
      <div class="verdict ${r.verdict === 'Sharp' ? '' : r.verdict === 'Baggy' ? 'bad' : 'soft'}">${r.verdict}<small>${r.fix}</small></div>
      <a class="btn ghost" href="#measure">My measurements</a></main>`;
  },
  wardrobe() {
    const mine = state.items.map((i) => `<a class="tile" href="#edit/${i.id}">${thumb(i)}<span>${esc(i.name)}</span></a>`).join('');
    return head('Your wardrobe', `<span>${state.items.length} item${state.items.length === 1 ? '' : 's'}</span>`, '', 'OLD MONEY FIRST') + `<main>
      ${mine ? `<div class="grid three">${mine}</div>` : '<div class="card pad">Nothing here yet. Start with the jeans and t-shirts you already own.</div>'}
      ${GROUPS.map(([title, cats]) => `<h2>${title}</h2><div class="grid">${cats.map((c) => `<a class="cat" href="#add/${encodeURIComponent(c)}">${c}<i>+</i></a>`).join('')}</div>`).join('')}</main>`;
  },
  form() {
    const f = ui.form, slot = CATS[f.cat][0], fabric = ['top', 'bottom', 'layer', 'other'].includes(slot);
    const img = f.photo || (f.id && photos[f.id]);
    return head(f.id ? 'Edit item' : 'Add an item', '', f.id ? ['wardrobe', 'Wardrobe'] : '') + `<main>
      <label class="drop">${img ? `<img src="${esc(img)}" alt="Photo of the item">` : '<b>Take or upload a photo</b><small>One item, flat, plain background</small>'}<input type="file" accept="image/*" data-change="photo"></label>
      <label class="field">Category<select data-change="cat">${Object.keys(CATS).map((c) => `<option ${c === f.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="field">Name (optional)<input data-input="name" value="${esc(f.name)}" placeholder="${esc(autoName(f))}" maxlength="40"></label>
      <div class="label">Colour</div><div class="swatches">${COLOURS.map(([n, h]) => `<button class="swatch" style="background:${h}" data-act="f-colour" data-v="${n}" aria-label="${n}" aria-pressed="${n === f.colour}"></button>`).join('')}</div>
      ${fabric ? `<div class="label">Cut (after trying on)</div>${chips('f-cut', CUTS, f.cut)}` : ''}
      <div class="label">Level</div>${chips('f-level', LEVELS, LEVELS[f.level - 1])}
      ${fabric ? `<div class="label">Pattern</div>${chips('f-pattern', ['Plain', 'Stripe or check', 'Graphic'], f.pattern)}` : ''}
      ${slot === 'layer' || f.cat === 'Knitwear' ? `<div class="label">Warmth</div>${chips('f-heavy', ['Light', 'Warm'], f.heavy ? 'Warm' : 'Light')}` : ''}
      <button class="btn" data-act="save-item">Save item</button>
      ${f.id ? '<button class="btn danger" data-act="delete-item">Delete item</button>' : ''}</main>`;
  },
  settings() {
    return head('Settings') + `<main><div class="label">Appearance</div>${chips('theme', ['Light', 'Dark'], state.theme === 'dark' ? 'Dark' : 'Light')}
      <div class="between"><span class="label">Primary aesthetic</span><a class="btn ghost small" href="#help">? Help</a></div>
      ${STYLES.map((s) => `<button class="row" data-act="style" data-v="${s}" aria-pressed="${s === state.style}"><b>${s}</b><span class="side">${s === state.style ? 'Primary ✓' : RULED.includes(s) ? '' : 'No rules yet'}</span></button>`).join('')}
      ${RULED.includes(state.style) ? '' : '<div class="note">This style has no outfit rules yet, so Old money rules are used.</div>'}
      <a class="btn ghost" href="#backup">Backup &amp; restore</a><div class="note center">${backupLabel()}</div>
      <a class="btn ghost" href="#measure">My measurements</a></main>`;
  },
  help() {
    return head('The aesthetics', '', ['settings', 'Settings']) + `<main>${HELP.map((h) => `<div class="card pad"><h2>${h[0]}</h2><div class="tag">${h[1]}</div><div><b>Values:</b> ${h[2]}</div><div><b>Key pieces:</b> ${h[3]}</div><div><b>Colours:</b> ${h[4]}</div></div>`).join('')}</main>`;
  },
  measure() {
    return head('My measurements', '<span>In centimetres · kept on this phone</span>', ['home', 'Home']) + `<main><div class="grid">${MEASURES.map(([n, how]) => `<label class="field">${n}<input inputmode="decimal" data-measure="${n}" value="${esc(state.measures[n] || '')}"><small>${how}</small></label>`).join('')}</div><div class="note center">Saved as you type.</div></main>`;
  },
  backup() {
    return head('Backup &amp; restore', `<span>${backupLabel()}</span>`, ['settings', 'Settings']) + `<main>
      <div class="note">${keep.status()} You will be reminded after 7 days.</div>
      <button class="btn" data-act="backup">Back up now (with photos)</button>
      <button class="btn ghost" data-act="copy">Copy as text (no photos)</button>
      <label class="btn ghost">Restore from a file<input type="file" accept=".json,application/json,text/plain" data-change="restore-file"></label>
      <label class="field">Or paste backup text<textarea id="paste" rows="4"></textarea></label>
      <button class="btn ghost" data-act="restore-text">Restore from text</button>
      <div class="note">You will be asked to confirm before a restore replaces anything.</div></main>`;
  }
};

const newForm = (cat) => ({ id: null, cat, name: '', colour: 'Navy', cut: '', level: CATS[cat][1], pattern: 'Plain', heavy: false, photo: null });
const autoName = (f) => `${f.colour} ${f.cat === 'Trousers or chinos' ? 'trousers' : f.cat.toLowerCase()}`;
let shown = '';
function route() {
  const [name, arg] = location.hash.slice(1).split('/');
  if (name === 'add') { const c = arg && decodeURIComponent(arg); ui.form = newForm(CATS[c] ? c : 'Shirt'); return ['form', '']; }
  if (name === 'edit' && item(arg)) { const i = item(arg); ui.form = Object.assign(newForm(i.cat), i, { name: i.name, photo: null }); return ['form', '']; }
  return [views[name] && name !== 'form' ? name : 'home', arg];
}
let current = ['home', ''];
function render() {
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
  const top = shown === location.hash ? ($('main') || {}).scrollTop || 0 : 0;
  $('#app').innerHTML = views[current[0]](current[1]);
  shown = location.hash;
  if ($('main')) $('main').scrollTop = top;
  const tab = { form: 'add', fit: 'home', check: 'today', silhouette: 'today', help: 'settings', backup: 'settings', measure: 'home' }[current[0]] || current[0];
  document.querySelectorAll('nav a').forEach((a) => a.setAttribute('aria-current', a.hash === '#' + tab ? 'page' : 'false'));
}

function loadWeather() {
  if (!navigator.geolocation) return toast('Location is not available');
  navigator.geolocation.getCurrentPosition(async (p) => {
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude.toFixed(1)}&longitude=${p.coords.longitude.toFixed(1)}&current=temperature_2m,relative_humidity_2m`;
      const c = (await (await fetch(u)).json()).current;
      weather = { temp: c.temperature_2m, humidity: c.relative_humidity_2m, at: Date.now() };
      if (!Number.isFinite(weather.temp)) throw new Error('bad');
      try { localStorage.setItem('wardrobe-app.weather', JSON.stringify(weather)); } catch (e) {}
      if (current[0] === 'today') render();
    } catch (e) { weather = null; toast('Could not fetch the weather'); }
  }, () => toast('Location was not allowed'));
}

async function restore(text) {
  let data, next;
  try {
    data = JSON.parse(text);
    next = parse(JSON.stringify(data.state || data));
    if (data.photos && !Object.values(data.photos).every((u) => typeof u === 'string' && u.startsWith('data:image/'))) throw new Error('bad photo');
  } catch (e) { return toast('That is not a readable wardrobe backup. Nothing was changed.'); }
  if (!confirm(`Replace what is on this phone with ${next.items.length} items from the backup?`)) return;
  try { if (data.photos) { await photoStore.replace(data.photos); photos = data.photos; } }
  catch (e) { return toast('Could not store the photos. Nothing was changed.'); }
  state = next; ui.check = {};
  if (save()) toast('Restored');
  render();
}

const acts = {
  tick: (v, el) => { const d = ui.fit[el.dataset.id]; d[v] = !d[v]; },
  buy: (v, el) => {
    const s = STARTER.find((x) => x[0] === el.dataset.id);
    state.bought[s[0]] = true; save();
    ui.prefill = Object.assign(newForm(s[2]), { name: s[1], colour: s[3], level: s[4] });
    toast('Marked as bought. Add a photo to put it in your wardrobe.'); location.hash = 'add/new'; return false;
  },
  unbuy: (v, el) => { delete state.bought[el.dataset.id]; save(); },
  mode: (v) => { ui.mode = v; ui.index = 0; },
  next: () => { ui.index++; },
  extra: (v) => { ui.extras[v] = !ui.extras[v]; if (ui.extras[v] && !state.items.some((i) => (v === 'Jacket' ? CATS[i.cat][0] === 'layer' : i.cat === v))) toast(`Add a ${v.toLowerCase()} to your wardrobe first`); },
  wear: () => { state.worn = [...state.worn, { at: Date.now(), ids: ui.current }].slice(-200); if (save()) toast('Noted. Other pieces get priority next time.'); ui.index = 0; },
  weather: () => { loadWeather(); return false; },
  checkStyle: (v) => { ui.checkStyle = v; },
  theme: (v) => { state.theme = v.toLowerCase(); save(); },
  style: (v) => { state.style = v; ui.checkStyle = null; save(); },
  'f-colour': (v) => { ui.form.colour = v; },
  'f-cut': (v) => { ui.form.cut = v; },
  'f-level': (v) => { ui.form.level = LEVELS.indexOf(v) + 1; },
  'f-pattern': (v) => { ui.form.pattern = v; },
  'f-heavy': (v) => { ui.form.heavy = v === 'Warm'; },
  'save-item': async () => {
    const f = ui.form, { photo, ...rest } = f;
    const it = Object.assign(rest, { id: f.id || 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: f.name.trim() || autoName(f) });
    if (photo) { try { await photoStore.put(it.id, photo); photos[it.id] = photo; } catch (e) { return toast('Could not store the photo. Item not saved.'); } }
    const at = state.items.findIndex((i) => i.id === it.id);
    if (at < 0) state.items.push(it); else state.items[at] = it;
    if (save()) toast('Saved');
    location.hash = 'wardrobe';
  },
  'delete-item': () => {
    if (!confirm('Delete this item and its photo?')) return false;
    const id = ui.form.id;
    state.items = state.items.filter((i) => i.id !== id); delete photos[id]; save(); photoStore.remove(id).catch(() => {});
    location.hash = 'wardrobe'; return false;
  },
  backup: async () => {
    try {
      const at = Date.now(), name = `wardrobe-backup-${new Date(at).toISOString().slice(0, 10)}.json`;
      const mine = {}; state.items.forEach((i) => { if (photos[i.id]) mine[i.id] = photos[i.id]; });
      await keep.shareFile(JSON.stringify({ state: { ...state, lastBackup: at }, photos: mine }), name);
      state.lastBackup = at; save(); toast('Backup made. Check it is in iCloud Drive.');
    } catch (e) { toast(e.name === 'AbortError' ? 'Backup cancelled' : 'Backup did not work'); }
  },
  copy: async () => { try { await keep.copyText(JSON.stringify(state)); toast('Copied. Photos are not included.'); } catch (e) { toast('Could not copy'); } return false; },
  'restore-text': () => { restore($('#paste').value); return false; }
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (await acts[el.dataset.act](el.dataset.v, el) !== false) render();
});
document.addEventListener('input', (e) => {
  const d = e.target.dataset;
  if (d.input === 'name') ui.form.name = e.target.value;
  if (d.measure) { state.measures[d.measure] = e.target.value; save(); }
});
document.addEventListener('change', async (e) => {
  const el = e.target, kind = el.dataset.change;
  if (kind === 'slot') { ui.check[el.dataset.k] = el.value; render(); }
  if (kind === 'cat') { ui.form.cat = el.value; ui.form.level = CATS[el.value][1]; render(); }
  if (kind === 'photo' && el.files[0]) {
    const form = ui.form;
    try { form.photo = await photoStore.shrink(el.files[0]); } catch (err) { return toast('Could not read that picture'); }
    if (ui.form === form) render();
  }
  if (kind === 'restore-file' && el.files[0]) { const f = el.files[0]; el.value = ''; restore(await f.text()); }
});
window.addEventListener('hashchange', () => {
  current = route();
  if (location.hash === '#add/new' && ui.prefill) { ui.form = ui.prefill; ui.prefill = null; }
  render();
});

(async () => {
  current = route(); render();
  const found = await keep.recover(() => state);
  if (found) { state = found; save(); toast('Your data was restored from the second copy'); }
  try { photos = await photoStore.all(); } catch (e) { toast('Photos could not be opened'); }
  await keep.protect();
  current = route(); render();
  try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted' && !weather) loadWeather(); } catch (e) {}
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
