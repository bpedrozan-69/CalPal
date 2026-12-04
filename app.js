'use strict';

/* Cal Pal: everything lives in one localStorage key. No network, no accounts. */

const STORE_KEY = 'calpal';
const SCHEMA = 1;
const DAY_START_HOUR = 4; // the day ends at 4 AM: 00:00-03:59 belongs to the previous date
const BACKUP_DAYS = 7;
const NEAR_MAINTENANCE = 200; // net above -200 kcal counts as "near maintenance" (amber)

const BUCKETS = [
  { name: 'Dawn', short: 'Dawn', hours: '4–8' },
  { name: 'Morning', short: 'Morning', hours: '8–12' },
  { name: 'Early Afternoon', short: 'Early Aft.', hours: '12–3' },
  { name: 'Afternoon', short: 'Afternoon', hours: '3–6' },
  { name: 'Evening', short: 'Evening', hours: '6–9' },
  { name: 'Night', short: 'Night', hours: '9–12' },
  { name: 'Late Night', short: 'Late Night', hours: '12–4' },
];
const CATEGORIES = ['Meal', 'Snack', 'Dessert', 'Drink', 'Water', 'Alcoholic Beverage'];
const RANGES = [
  { label: 'Today', days: 1 },
  { label: '3d', days: 3 },
  { label: '7d', days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90 days', days: 90, more: true },
  { label: '180 days', days: 180, more: true },
  { label: '365 days', days: 365, more: true },
  { label: 'All time', days: 0, more: true },
];
const DEFAULT_PRESETS = [
  { name: 'Coke Sin Azúcar (300ml)', category: 'Drink', calories: 0 },
  { name: 'Heineken Can (310ml)', category: 'Alcoholic Beverage', calories: 130 },
  { name: 'White Wine (100ml)', category: 'Alcoholic Beverage', calories: 82 },
  { name: "Papa John's Slice", category: 'Meal', calories: 380 },
];

/* ---------- Dates (always local, never UTC) ---------- */

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (iso, n) => { const d = dateOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
const logicalToday = () => { const d = new Date(); d.setHours(d.getHours() - DAY_START_HOUR); return isoOf(d); };
function bucketForHour(h) {
  if (h < 4) return 'Late Night';
  if (h < 8) return 'Dawn';
  if (h < 12) return 'Morning';
  if (h < 15) return 'Early Afternoon';
  if (h < 18) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}
const fmtDay = (iso, opts) => dateOf(iso).toLocaleDateString('en-US', opts);
const fmtLong = (iso) => fmtDay(iso, { month: 'short', day: 'numeric', year: 'numeric' });

/* ---------- Numbers ---------- */

const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
const fmtSigned = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtInt(Math.abs(n));
const fmtSignedAscii = (n) => (n > 0 ? '+' : n < 0 ? '-' : '') + fmtInt(Math.abs(n));
const fmtKg = (n) => (Math.round(n * 10) / 10).toFixed(1);

/* ---------- Storage + migrations ---------- */

function freshState() {
  return {
    schema: SCHEMA,
    entries: [],
    dailyBurned: {},
    weights: {},
    exercise: {}, // reserved: { "YYYY-MM-DD": [{ type, minutes, kcal }] } — no UI yet
    presets: DEFAULT_PRESETS.map((p) => ({ ...p })),
    meta: { createdAt: Date.now(), lastBackupAt: 0, lastExportAt: 0 },
  };
}

// Each step takes state at version N-1 and returns version N. Add new steps at the end.
const MIGRATIONS = {
  // v0 = spec-shaped object without a schema number
  1: (s) => ({
    schema: 1,
    entries: Array.isArray(s.entries) ? s.entries : [],
    dailyBurned: s.dailyBurned && typeof s.dailyBurned === 'object' ? s.dailyBurned : {},
    weights: s.weights && typeof s.weights === 'object' ? s.weights : {},
    exercise: s.exercise && typeof s.exercise === 'object' ? s.exercise : {},
    presets: Array.isArray(s.presets) ? s.presets : DEFAULT_PRESETS.map((p) => ({ ...p })),
    meta: { createdAt: Date.now(), lastBackupAt: 0, lastExportAt: 0, ...(s.meta || {}) },
  }),
};

function migrate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a Cal Pal data object');
  let s = raw;
  let v = Number.isInteger(s.schema) ? s.schema : 0;
  if (v > SCHEMA) throw new Error(`Data is from a newer app version (schema ${v})`);
  while (v < SCHEMA) { v += 1; s = MIGRATIONS[v](s); }
  s.entries = s.entries.filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Number.isFinite(+e.calories))
    .map((e) => ({ ...e, id: e.id || uid(), calories: Math.round(+e.calories), name: String(e.name || '') }));
  return s;
}

function load() {
  try {
    const txt = localStorage.getItem(STORE_KEY);
    return txt ? migrate(JSON.parse(txt)) : freshState();
  } catch (err) {
    console.error(err);
    // Keep the unreadable copy so nothing is silently lost.
    try { localStorage.setItem(`${STORE_KEY}-broken-${Date.now()}`, localStorage.getItem(STORE_KEY)); } catch (_) {}
    return freshState();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    toast('Could not save: storage is full. Back up now.');
    return false;
  }
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);

let state = load();
let selected = logicalToday();
let shownToday = selected;

/* ---------- DOM helpers ---------- */

const $ = (id) => document.getElementById(id);
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
}

/* ---------- Derived data ---------- */

const entriesFor = (iso) => state.entries.filter((e) => e.date === iso);
const eatenOn = (iso) => entriesFor(iso).reduce((a, e) => a + e.calories, 0);
const hasData = (iso) => state.entries.some((e) => e.date === iso) || iso in state.dailyBurned || iso in state.weights;

// Green only means a real deficit; amber means near maintenance or a surplus.
function netClass(net) { return net <= -NEAR_MAINTENANCE ? 'good' : 'warn'; }
const GOAL_LOW = 80;
const GOAL_HIGH = 83;
// Hand-drawn 24px line icons: one grid, one 1.8 stroke, round caps. Static strings only (never user data).
const ICON_PATHS = {
  Meal: '<path d="M6 3v6a2 2 0 0 0 4 0V3"/><path d="M8 11v10"/><path d="M8 3v5"/><path d="M18 21V3c-2 1.2-3.2 3.8-3.2 7v3.5H18"/>',
  Snack: '<path d="M12 8.2c-1.6-1.4-5.4-1.6-6.6 1.5-1.3 3.3.2 8.4 2.7 10.4 1.2 1 2.5.9 3.9.2 1.4.7 2.7.8 3.9-.2 2.5-2 4-7.1 2.7-10.4-1.2-3.1-5-2.9-6.6-1.5z"/><path d="M12 8.2C12 6 13 4.2 15 3.5"/>',
  Dessert: '<path d="M5.5 12.5h13l-1.6 8h-9.8z"/><path d="M5.5 12.5a6.5 6.5 0 0 1 13 0"/><path d="M12 6V3.8"/><path d="M10 16.5v1.5M14 16.5v1.5"/>',
  Drink: '<path d="M6.5 8h11l-1.3 12.5H7.8z"/><path d="M5.5 8h13"/><path d="M12.5 8l1.8-5h3.2"/>',
  Water: '<path d="M12 3.2s6.2 6.6 6.2 11.1a6.2 6.2 0 0 1-12.4 0C5.8 9.8 12 3.2 12 3.2z"/><path d="M9.2 14.6a2.8 2.8 0 0 0 2.8 2.8"/>',
  'Alcoholic Beverage': '<path d="M7.5 3h9v4.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.7 6.5h8.6"/><path d="M12 12v8.5M8.5 20.8h7"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevDown: '<path d="M6 9l6 6 6-6"/>',
};
// Faint per-category tint so the list can be scanned by colour (no green: green means deficit).
const CAT_TINT = {
  Meal: '#F59E5B', Snack: '#E8C547', Dessert: '#F07AB0', Drink: '#A48BF5', Water: '#4FB6F0', 'Alcoholic Beverage': '#E0626A',
};
function icon(name, size = 20) {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] || ''}</svg>`;
  return s;
}

// Most recent weigh-in on or before a date (weight is per day, but the last one carries forward).
function lastWeight(iso) {
  const d = Object.keys(state.weights).filter((k) => k <= iso).sort().pop();
  return d ? { date: d, kg: state.weights[d] } : null;
}

/* ---------- Render: header, feed, dock ---------- */

function render() {
  const today = logicalToday();
  const eaten = eatenOn(selected);
  const burned = state.dailyBurned[selected];

  const diff = daysBetween(selected, today);
  $('dayTitle').textContent = diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : fmtDay(selected, { weekday: 'long' });
  $('daySub').textContent = fmtDay(selected, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  $('eaten').textContent = fmtInt(eaten);
  const bEl = $('burned');
  bEl.textContent = burned != null ? fmtInt(burned) : 'Add';
  bEl.className = 'num' + (burned != null ? '' : ' add');
  const nEl = $('net');
  const meter = $('meterRow');
  if (burned != null) {
    const net = eaten - burned;
    nEl.textContent = fmtSigned(net);
    nEl.className = 'num ' + netClass(net);
    meter.hidden = false;
    const fill = $('meterFill');
    const pct = burned > 0 ? Math.round((eaten / burned) * 100) : 100;
    fill.style.width = `${Math.min(100, pct)}%`;
    fill.className = 'meter-fill ' + netClass(net);
    $('meterText').textContent = `${pct}% of burned`;
  } else {
    nEl.textContent = '–';
    nEl.className = 'num muted';
    meter.hidden = true;
  }

  renderWeight();
  renderFeed();
  renderStrip();
  renderBanner();
}

function renderWeight() {
  const v = $('weightVal');
  const m = $('weightMeta');
  const own = state.weights[selected];
  const last = lastWeight(selected);
  if (own != null) {
    v.textContent = `${fmtKg(own)} kg`;
    v.className = 'weight-val';
    m.textContent = '';
  } else if (last) {
    v.textContent = `${fmtKg(last.kg)} kg`;
    v.className = 'weight-val';
    m.textContent = `· ${fmtDay(last.date, { month: 'short', day: 'numeric' })}`;
  } else {
    v.textContent = 'Add';
    v.className = 'weight-val add';
    m.textContent = '';
  }
}

function renderFeed(flashId) {
  const feed = $('feed');
  feed.replaceChildren();
  const list = entriesFor(selected);
  if (!list.length) {
    feed.append(el('p', { class: 'empty' }, daysBetween(selected, logicalToday()) === 0
      ? 'Nothing logged yet. Your first meal goes here.'
      : 'Nothing logged on this day.'));
    return;
  }
  for (const b of BUCKETS) {
    const items = list.filter((e) => e.timeOfDay === b.name).sort((x, y) => x.createdAt - y.createdAt);
    if (!items.length) continue;
    const sum = items.reduce((a, e) => a + e.calories, 0);
    feed.append(el('section', { class: 'group' },
      el('h3', {}, el('span', {}, b.name), el('span', { class: 'tnum' }, `${fmtInt(sum)} kcal`)),
      el('div', { class: 'group-list' }, items.map((e) => {
        const row = el('button', { class: 'row', type: 'button', 'data-id': e.id, 'aria-label': `${e.name}, ${e.calories} kcal. Swipe left to delete.` },
          el('span', { class: 'row-ico', style: `--tint:${CAT_TINT[e.category] || '#8A9199'}` }, icon(e.category)),
          el('span', { class: 'row-text' },
            el('span', { class: 'row-name' }, e.name),
            el('span', { class: 'row-cat' }, e.category)),
          el('span', { class: 'row-kcal' }, fmtInt(e.calories)));
        attachSwipe(row, () => openLog(e), () => deleteEntry(e.id));
        return el('div', { class: 'row-wrap' + (e.id === flashId ? ' flash' : '') }, row);
      })),
    ));
  }
}

// Swipe a row left past a threshold to delete it (Undo toast follows); a plain tap opens the editor.
function attachSwipe(row, onTap, onDelete) {
  let startX = 0; let startY = 0; let dx = 0; let tracking = false; let swiping = false; let pid = null;
  const reset = () => { row.classList.add('snap'); row.style.transform = ''; };
  row.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    startX = ev.clientX; startY = ev.clientY; dx = 0; tracking = true; swiping = false; pid = ev.pointerId;
    row.classList.remove('snap');
  });
  row.addEventListener('pointermove', (ev) => {
    if (!tracking || ev.pointerId !== pid) return;
    const mx = ev.clientX - startX; const my = ev.clientY - startY;
    if (!swiping) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { tracking = false; return; } // vertical scroll wins
      if (mx < -10 && Math.abs(mx) > Math.abs(my)) { swiping = true; try { row.setPointerCapture(pid); } catch (_) {} }
    }
    if (swiping) { dx = Math.min(0, mx); row.style.transform = `translateX(${dx}px)`; }
  });
  const end = () => {
    if (!tracking) return;
    tracking = false;
    if (!swiping) return;
    const w = row.offsetWidth || 300;
    if (dx < -Math.min(110, w * 0.3)) {
      row.classList.add('snap');
      row.style.transform = `translateX(${-w}px)`;
      setTimeout(onDelete, 180);
    } else reset();
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', () => { tracking = false; if (swiping) reset(); });
  row.addEventListener('click', (ev) => { if (swiping) { ev.preventDefault(); swiping = false; return; } onTap(); });
}

function dayDot(iso) {
  const b = state.dailyBurned[iso];
  const has = state.entries.some((e) => e.date === iso);
  if (has && b != null) return netClass(eatenOn(iso) - b);
  return has || iso in state.weights || b != null ? 'has' : '';
}

function renderStrip() {
  const today = logicalToday();
  const strip = $('dateStrip');
  strip.replaceChildren();
  // 21 days ending today; if an older date is selected, start from it instead
  const span = Math.max(21, daysBetween(selected, today) + 1);
  for (let i = span - 1; i >= 0; i--) {
    const iso = addDays(today, -i);
    const d = dateOf(iso);
    strip.append(el('button', {
      class: 'day' + (iso === selected ? ' sel' : '') + (iso === today ? ' today' : ''),
      type: 'button', 'aria-label': fmtLong(iso), 'aria-pressed': iso === selected ? 'true' : 'false',
      onclick: () => selectDate(iso),
    }, iso === today ? null : el('small', {}, d.toLocaleDateString('en-US', { weekday: 'short' })),
       el('b', {}, String(d.getDate())), el('i', { class: dayDot(iso) })));
  }
  const sel = strip.querySelector('.sel');
  if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  const dp = $('datePicker');
  dp.max = today;
  dp.value = selected;
}

function selectDate(iso) {
  if (!iso || iso > logicalToday()) return;
  selected = iso;
  render();
}

/* ---------- Backup reminder + persistent storage ---------- */

function lastSafeAt() {
  return Math.max(state.meta.lastBackupAt || 0, state.meta.lastExportAt || 0, state.meta.createdAt || 0);
}
function renderBanner() {
  const stale = Date.now() - lastSafeAt() > BACKUP_DAYS * 86400000;
  $('backupBanner').hidden = !(stale && state.entries.length > 0);
}

async function askPersist() {
  if (!navigator.storage || !navigator.storage.persist) return null;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch (_) { return null; }
}

async function storageInfo() {
  const p = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => null) : null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const last = Math.max(state.meta.lastBackupAt || 0, state.meta.lastExportAt || 0);
  const parts = [
    p === true ? 'Storage: persistent.' : p === false ? 'Storage: not persistent yet.' : 'Storage: unknown.',
    standalone ? 'Running from home screen.' : 'Tip: add to Home Screen so iOS keeps your data.',
    last ? `Last backup/export: ${new Date(last).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.` : 'No backup yet.',
    `${state.entries.length} entries.`,
  ];
  if (window.caches) {
    const v = (await caches.keys().catch(() => [])).filter((k) => k.startsWith('kcal-v')).sort().pop();
    if (v) parts.push(`App version: ${v}.`);
  }
  $('storageInfo').textContent = parts.join(' ');
}

/* ---------- Sheets ---------- */

let openSheetEl = null;
function openSheet(id) {
  closeSheet();
  openSheetEl = $(id);
  openSheetEl.hidden = false;
}
function closeSheet() {
  if (openSheetEl) openSheetEl.hidden = true;
  openSheetEl = null;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

// Keep the sheet's bottom buttons above the iOS keyboard.
if (window.visualViewport) {
  const vv = window.visualViewport;
  const onVV = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', `${kb}px`);
  };
  vv.addEventListener('resize', onVV);
  vv.addEventListener('scroll', onVV);
}

/* ---------- Log form ---------- */

let editing = null; // entry being edited, or null
let form = { tod: null, cat: null };

function radioGroup(container, items, current, onPick) {
  container.replaceChildren(...items.map((it) => el('button', {
    type: 'button', role: 'radio', 'aria-checked': it.value === current ? 'true' : 'false',
    class: it.cls || '', onclick: () => onPick(it.value),
  }, it.label)));
}

function renderTod() {
  radioGroup($('todPills'), BUCKETS.map((b) => ({ value: b.name, label: [b.short, el('small', {}, b.hours)] })), form.tod,
    (v) => { form.tod = v; renderTod(); });
}
function renderCats() {
  radioGroup($('catChips'), CATEGORIES.map((c) => ({ value: c, label: [Object.assign(icon(c, 18), { style: `--tint:${CAT_TINT[c]}` }), c], cls: 'chip cat' })), form.cat,
    (v) => { form.cat = v; renderCats(); });
}

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

// Suggestions: saved presets + items learned from history (frequency, boosted by recency).
function suggestions(query) {
  const q = norm(query);
  const today = logicalToday();
  const learned = new Map();
  for (const e of state.entries) {
    const key = norm(e.name);
    if (!key) continue;
    const age = Math.max(0, daysBetween(e.date, today));
    const recency = age <= 1 ? 3 : age <= 7 ? 1.5 : age <= 30 ? 0.5 : 0;
    const prev = learned.get(key);
    const newer = !prev || e.createdAt > prev.createdAt;
    learned.set(key, {
      name: newer ? e.name : prev.name,
      calories: newer ? e.calories : prev.calories,
      category: newer ? e.category : prev.category,
      createdAt: newer ? e.createdAt : prev.createdAt,
      score: (prev ? prev.score : 0) + 1 + recency,
    });
  }
  const presetKeys = new Set(state.presets.map((p) => norm(p.name)));
  const presets = state.presets.map((p) => ({ ...p, preset: true, score: (learned.get(norm(p.name)) || { score: 0 }).score + 0.5 }));
  const hist = [...learned.entries()].filter(([k]) => !presetKeys.has(k)).map(([, v]) => v);
  let all;
  if (q) {
    all = [...presets, ...hist].filter((s) => norm(s.name).includes(q) && norm(s.name) !== q)
      .sort((a, b) => (norm(b.name).startsWith(q) - norm(a.name).startsWith(q)) || b.score - a.score);
  } else {
    hist.sort((a, b) => b.score - a.score || b.createdAt - a.createdAt);
    presets.sort((a, b) => b.score - a.score);
    all = [...hist.slice(0, 6), ...presets]; // learned first, presets always visible
  }
  return all.slice(0, 12);
}

function renderSuggestions() {
  const list = suggestions($('nameInput').value);
  $('suggestions').replaceChildren(...list.map((s) => el('button', {
    type: 'button', class: 'chip' + (s.preset ? ' preset' : ''),
    onclick: () => {
      $('nameInput').value = s.name;
      $('kcalInput').value = String(s.calories);
      form.cat = CATEGORIES.includes(s.category) ? s.category : form.cat;
      renderCats();
      renderSuggestions();
      $('logError').hidden = true;
    },
  }, s.name, ' ', el('span', { class: 'tnum' }, fmtInt(s.calories)))));
  $('suggestions').scrollLeft = 0;
}

function openLog(entry = null) {
  editing = entry;
  const nowBucket = bucketForHour(new Date().getHours());
  form = { tod: entry ? entry.timeOfDay : nowBucket, cat: entry ? entry.category : null };
  $('logTitle').textContent = entry ? 'Edit entry' : `Log · ${daysBetween(selected, logicalToday()) === 0 ? 'Today' : fmtDay(selected, { month: 'short', day: 'numeric' })}`;
  $('saveEntryBtn').textContent = entry ? 'Save' : 'Add Entry';
  $('deleteEntryBtn').hidden = !entry;
  $('nameInput').value = entry ? entry.name : '';
  $('kcalInput').value = entry ? String(entry.calories) : '';
  $('presetToggle').checked = entry ? state.presets.some((p) => norm(p.name) === norm(entry.name)) : false;
  $('logError').hidden = true;
  renderTod(); renderCats(); renderSuggestions();
  openSheet('logSheet');
  $('logForm').scrollTop = 0;
}

function logError(msg) { const e = $('logError'); e.textContent = msg; e.hidden = false; }

$('nameInput').addEventListener('input', renderSuggestions);
$('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('kcalInput').focus(); } });
$('kcalInput').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); });
$('kcalInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });

$('logForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('nameInput').value.trim().replace(/\s+/g, ' ');
  const kcalTxt = $('kcalInput').value.trim();
  if (!name) return logError('Add a name.');
  if (kcalTxt === '') return logError('Add calories (0 is fine).');
  if (!form.cat) return logError('Pick a category.');
  if (!form.tod) return logError('Pick a time of day.');
  const calories = parseInt(kcalTxt, 10);

  let id;
  if (editing) {
    Object.assign(editing, { name, calories, category: form.cat, timeOfDay: form.tod });
    id = editing.id;
  } else {
    id = uid();
    state.entries.push({ id, date: selected, timeOfDay: form.tod, name, category: form.cat, calories, createdAt: Date.now() });
  }
  const key = norm(name);
  const pi = state.presets.findIndex((p) => norm(p.name) === key);
  if ($('presetToggle').checked) {
    const p = { name, category: form.cat, calories };
    if (pi >= 0) state.presets[pi] = p; else state.presets.push(p);
  } else if (pi >= 0 && editing) {
    state.presets.splice(pi, 1);
  }
  save();
  closeSheet();
  render();
  renderFeed(id);
  const row = document.querySelector(`.row[data-id="${id}"]`);
  if (row) row.scrollIntoView({ block: 'nearest' });
  if (state.entries.length === 1) askPersist();
});

$('deleteEntryBtn').addEventListener('click', () => { const id = editing && editing.id; closeSheet(); if (id) deleteEntry(id); });

/* ---------- Delete with Undo ---------- */

function deleteEntry(id) {
  const i = state.entries.findIndex((e) => e.id === id);
  if (i < 0) return;
  const [removed] = state.entries.splice(i, 1);
  save();
  render();
  toast(`Deleted “${removed.name}”`, 'Undo', () => {
    state.entries.splice(Math.min(i, state.entries.length), 0, removed);
    save();
    selected = removed.date;
    render();
  });
}

/* ---------- Toast ---------- */

let toastTimer = null;
function toast(text, actionLabel, action) {
  const t = $('toast');
  $('toastText').textContent = text;
  const btn = $('toastAction');
  btn.hidden = !actionLabel;
  btn.textContent = actionLabel || '';
  btn.onclick = () => { hideToast(); if (action) action(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2500);
}
function hideToast() { $('toast').hidden = true; clearTimeout(toastTimer); }

/* ---------- Burned + weight ---------- */

let numMode = null;
function openNum(mode) {
  numMode = mode;
  const i = $('numInput');
  const day = fmtDay(selected, { month: 'short', day: 'numeric' });
  if (mode === 'burned') {
    $('numTitle').textContent = `Burned · ${day}`;
    $('numHint').textContent = 'Total from Google Health / Fitbit (kcal).';
    i.inputMode = 'numeric';
    i.placeholder = 'kcal';
    i.value = state.dailyBurned[selected] != null ? String(state.dailyBurned[selected]) : '';
  } else {
    $('numTitle').textContent = `Weigh-in · ${day}`;
    const last = lastWeight(selected);
    $('numHint').textContent = (last && last.date !== selected
      ? `Last: ${fmtKg(last.kg)} kg on ${fmtDay(last.date, { month: 'short', day: 'numeric' })}. ` : '')
      + `Goal ${GOAL_LOW}–${GOAL_HIGH} kg. One weigh-in per day, best in the morning.`;
    i.inputMode = 'decimal';
    i.placeholder = last ? fmtKg(last.kg) : 'kg';
    i.value = state.weights[selected] != null ? fmtKg(state.weights[selected]) : '';
  }
  $('numError').hidden = true;
  openSheet('numSheet');
  i.focus();
}
$('burnedBtn').addEventListener('click', () => openNum('burned'));
$('weightBtn').addEventListener('click', () => openNum('weight'));
$('numForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = $('numInput').value.trim().replace(',', '.');
  const err = (m) => { $('numError').textContent = m; $('numError').hidden = false; };
  if (raw === '') return clearNum();
  const n = Number(raw);
  if (numMode === 'burned') {
    if (!/^\d+$/.test(raw) || n > 20000) return err('Whole number of kcal, please.');
    state.dailyBurned[selected] = n;
  } else {
    if (!Number.isFinite(n) || n < 20 || n > 400) return err('Weight in kg, e.g. 84.6');
    state.weights[selected] = Math.round(n * 10) / 10;
  }
  save(); closeSheet(); render();
});
function clearNum() {
  if (numMode === 'burned') delete state.dailyBurned[selected]; else delete state.weights[selected];
  save(); closeSheet(); render();
}
$('numClear').addEventListener('click', clearNum);

/* ---------- Menu, presets ---------- */

$('menuBtn').addEventListener('click', () => {
  $('restoreConfirm').hidden = true;
  $('presetCount').textContent = String(state.presets.length);
  storageInfo();
  openSheet('menuSheet');
});
$('bannerBackup').addEventListener('click', () => doBackup());

$('openPresets').addEventListener('click', () => { renderPresets(); openSheet('presetSheet'); });
function renderPresets() {
  const ul = $('presetList');
  ul.replaceChildren(...state.presets.map((p, i) => el('li', {},
    el('span', {}, p.name, el('br'), el('small', { class: 'muted' }, p.category)),
    el('span', { class: 'tnum' }, fmtInt(p.calories)),
    el('button', { type: 'button', class: 'row-del', 'aria-label': `Remove preset ${p.name}`, onclick: () => {
      const [gone] = state.presets.splice(i, 1);
      save(); renderPresets();
      toast(`Removed preset “${gone.name}”`, 'Undo', () => { state.presets.splice(i, 0, gone); save(); renderPresets(); });
    } }, icon('close', 18)))));
  if (!state.presets.length) ul.append(el('li', { class: 'muted' }, 'No presets.'));
}

/* ---------- Files: share on phones, download elsewhere ---------- */

async function deliverFile(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  try {
    const file = new File([blob], filename, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [file], title: filename });
      return true;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return false; // user closed the share sheet
  }
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

/* ---------- Backup / restore ---------- */

async function doBackup() {
  const stamp = logicalToday();
  const prev = state.meta.lastBackupAt;
  state.meta.lastBackupAt = Date.now();
  const ok = await deliverFile(`calpal-backup-${stamp}.json`, JSON.stringify(state, null, 1), 'application/json');
  if (!ok) state.meta.lastBackupAt = prev;
  save(); render();
  if (ok) toast('Backup saved');
  if (openSheetEl === $('menuSheet')) storageInfo();
}
$('backupBtn').addEventListener('click', doBackup);

let pendingRestore = null;
$('restoreInput').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = migrate(JSON.parse(await f.text()));
    pendingRestore = data;
    const dates = data.entries.map((x) => x.date).sort();
    const span = dates.length ? ` (${fmtLong(dates[0])} – ${fmtLong(dates[dates.length - 1])})` : '';
    $('restoreText').textContent = `Replace everything on this phone with ${data.entries.length} entries${span}? Your current ${state.entries.length} entries will be gone.`;
    $('restoreConfirm').hidden = false;
  } catch (err) {
    toast(`Can't restore: ${err.message}`);
  }
});
$('restoreCancel').addEventListener('click', () => { pendingRestore = null; $('restoreConfirm').hidden = true; });
$('restoreGo').addEventListener('click', () => {
  if (!pendingRestore) return;
  state = pendingRestore;
  state.meta.lastBackupAt = Date.now(); // it just came from a backup file
  pendingRestore = null;
  save();
  closeSheet();
  selected = logicalToday();
  render();
  toast(`Restored ${state.entries.length} entries`);
});

/* ---------- Export ---------- */

let rangeDays = 7;
function rangeDates(days) {
  const end = logicalToday();
  let start;
  if (days === 0) {
    const all = [...state.entries.map((e) => e.date), ...Object.keys(state.dailyBurned), ...Object.keys(state.weights)].sort();
    start = all[0] || end;
  } else {
    start = addDays(end, -(days - 1));
  }
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

function buildDays(days) {
  return rangeDates(days).filter(hasData).map((date) => {
    const items = entriesFor(date).sort((a, b) =>
      BUCKETS.findIndex((x) => x.name === a.timeOfDay) - BUCKETS.findIndex((x) => x.name === b.timeOfDay) || a.createdAt - b.createdAt);
    const eaten = items.reduce((s, e) => s + e.calories, 0);
    const burned = state.dailyBurned[date];
    return { date, items, eaten, burned, net: burned != null ? eaten - burned : null, weight: state.weights[date] };
  });
}

function buildTxt(days) {
  const list = buildDays(days);
  const dates = rangeDates(days);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const title = first === last ? fmtLong(last) : `${fmtLong(first)} – ${fmtLong(last)}`;
  const lines = [`CALORIE & ENERGY LOG (${title})`, 'Goal weight: 80–83 kg. Day runs 4 AM to 4 AM (Late Night = after midnight).'];
  if (!list.length) { lines.push('', 'No data in this range.'); return lines.join('\n') + '\n'; }
  if (list.length > 1) {
    const withFood = list.filter((d) => d.items.length);
    const withNet = list.filter((d) => d.net != null && d.items.length);
    const avg = (arr, f) => arr.length ? Math.round(arr.reduce((s, d) => s + f(d), 0) / arr.length) : null;
    const parts = [`Days logged: ${withFood.length}`];
    if (withFood.length) parts.push(`Avg eaten ${fmtInt(avg(withFood, (d) => d.eaten))} kcal`);
    if (withNet.length) {
      parts.push(`Avg burned ${fmtInt(avg(withNet, (d) => d.burned))} kcal`);
      parts.push(`Avg net ${fmtSignedAscii(avg(withNet, (d) => d.net))} kcal (${withNet.length} days with burn data)`);
    }
    lines.push(`Overview: ${parts.join(' | ')}`);
    const w = list.filter((d) => d.weight != null);
    if (w.length) {
      const a = w[0]; const b = w[w.length - 1];
      lines.push(w.length > 1
        ? `Weight: ${fmtKg(a.weight)} kg (${fmtDay(a.date, { month: 'short', day: 'numeric' })}) → ${fmtKg(b.weight)} kg (${fmtDay(b.date, { month: 'short', day: 'numeric' })}), change ${b.weight - a.weight >= 0 ? '+' : ''}${fmtKg(b.weight - a.weight)} kg`
        : `Weight: ${fmtKg(a.weight)} kg (${fmtDay(a.date, { month: 'short', day: 'numeric' })})`);
    }
  }
  for (const d of list) {
    lines.push('');
    if (dates.length > 1) lines.push(`== ${fmtDay(d.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} ==`);
    const s = [`Eaten ${fmtInt(d.eaten)} kcal`];
    s.push(d.burned != null ? `Burned ${fmtInt(d.burned)} kcal` : 'Burned: not entered');
    if (d.net != null) s.push(`Net: ${fmtSignedAscii(d.net)} kcal`);
    if (d.weight != null) s.push(`Weight ${fmtKg(d.weight)} kg`);
    lines.push(`Summary: ${s.join(' | ')}`);
    for (const e of d.items) lines.push(`- [${e.timeOfDay}] ${e.name} | ${e.category} | ${fmtInt(e.calories)} kcal`);
  }
  return lines.join('\n') + '\n';
}

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function buildCsv(days) {
  const rows = [['Date', 'TimeOfDay', 'ItemName', 'Category', 'CaloriesEaten', 'DailyBurnedTotal', 'WeightKg']];
  for (const d of buildDays(days)) {
    const w = d.weight != null ? fmtKg(d.weight) : '';
    if (!d.items.length) rows.push([d.date, '', '', '', '', d.burned ?? '', w]);
    for (const e of d.items) rows.push([d.date, e.timeOfDay, e.name, e.category, e.calories, d.burned ?? '', w]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

let showMore = false;
function renderExport() {
  const pickRange = (v) => { rangeDays = v; renderExport(); };
  const isMore = RANGES.some((r) => r.more && r.days === rangeDays);
  const main = RANGES.filter((r) => !r.more).map((r) => ({ value: r.days, label: r.label }));
  const fold = icon('chevDown', 14);
  fold.classList.add('fold');
  if (showMore || isMore) fold.classList.add('open');
  main.push({ value: 'more', label: [isMore ? RANGES.find((r) => r.days === rangeDays).label.replace(' days', 'd').replace('All time', 'All') : 'More', fold] });
  radioGroup($('rangeChips'), main, isMore ? 'more' : rangeDays, (v) => {
    if (v === 'more') { showMore = !showMore; renderExport(); } else { showMore = false; pickRange(v); }
  });
  $('rangeMore').hidden = !(showMore || isMore);
  radioGroup($('rangeMore'), RANGES.filter((r) => r.more).map((r) => ({ value: r.days, label: r.label, cls: 'chip' })), rangeDays, pickRange);
  const list = buildDays(rangeDays);
  const n = list.reduce((s, d) => s + d.items.length, 0);
  $('exportInfo').textContent = list.length ? `${list.length} day${list.length > 1 ? 's' : ''} with data · ${n} entries` : 'No data in this range.';
  $('exportPreview').textContent = buildTxt(rangeDays);
}
function openExport() { showMore = false; renderExport(); openSheet('exportSheet'); $('exportPreview').scrollTop = 0; }
$('openExport').addEventListener('click', openExport);
$('shareBtn').addEventListener('click', openExport);

function exportName(ext) {
  const dates = rangeDates(rangeDays);
  const a = dates[0]; const b = dates[dates.length - 1];
  return `calpal_${a === b ? b : `${a}_to_${b}`}.${ext}`;
}
function markExported() { state.meta.lastExportAt = Date.now(); save(); renderBanner(); }

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    markExported();
    toast('Copied. Paste it into Gemini.');
  } catch (_) {
    toast('Copy blocked. Use .txt file instead.');
  }
}
$('copyTxt').addEventListener('click', () => copyText(buildTxt(rangeDays)));
// Share sheet on the phone (pick Gemini there); copy everywhere else.
$('shareTxt').addEventListener('click', async () => {
  const text = buildTxt(rangeDays);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text });
      markExported();
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  copyText(text);
});
$('saveTxt').addEventListener('click', async () => {
  if (await deliverFile(exportName('txt'), buildTxt(rangeDays), 'text/plain')) markExported();
});
$('saveCsv').addEventListener('click', async () => {
  if (await deliverFile(exportName('csv'), buildCsv(rangeDays), 'text/csv')) markExported();
});

/* ---------- Dates: picker + rollover at 4 AM ---------- */

$('datePicker').addEventListener('change', (e) => selectDate(e.target.value));
$('logBtn').addEventListener('click', () => openLog());

function checkRollover() {
  const t = logicalToday();
  if (t !== shownToday) {
    if (selected === shownToday) selected = t; // follow "today" across 4 AM
    shownToday = t;
    render();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkRollover(); swUpdate(); } });
setInterval(checkRollover, 60000);

// Another tab changed the data: reload it instead of overwriting it later.
window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) { state = load(); render(); } });

/* ---------- Service worker ---------- */

let swReg = null;
function swUpdate() { if (swReg) swReg.update().catch(() => {}); }
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // A new version took over: reload once so the new files are used.
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then((r) => { swReg = r; })
      .catch((err) => console.warn('SW registration failed', err));
  });
}

/* ---------- Go ---------- */

// iOS home-screen apps report navigator.standalone; mirror it as a class so the CSS can add headroom.
if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) document.documentElement.classList.add('standalone');

if (state.entries.length) askPersist();
render();
