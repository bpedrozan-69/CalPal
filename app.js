'use strict';

/* CalPal: everything lives in one localStorage key. No network, no accounts. */

const STORE_KEY = 'calpal';
const SCHEMA = 6;
// v10: "Reach it in" slots (weeks), and the fastest pace a plan asks for.
const WEEK_SLOTS = [2, 4, 6, 8, 12, 16, 20, 26, 39, 52];
const MAX_PACE = 1; // kg a week
const FALLBACK_PACE = 0.5; // before the first weigh-in
const DAY_START_HOUR = 0; // days run midnight to midnight (v7c), like most trackers' burned totals
const BACKUP_DAYS = 30; // remind after this many days without a backup
const NEAR_MAINTENANCE = 200; // net above -200 kcal counts as "near maintenance" (amber)

// Late Night (12–4 AM) is the start of the day, not the end of the one before.
const BUCKETS = [
  { name: 'Late Night', short: 'Late Night', hours: '12–4' },
  { name: 'Dawn', short: 'Dawn', hours: '4–8' },
  { name: 'Morning', short: 'Morning', hours: '8–12' },
  { name: 'Early Afternoon', short: 'Early Aft.', hours: '12–3' },
  { name: 'Afternoon', short: 'Afternoon', hours: '3–6' },
  { name: 'Evening', short: 'Evening', hours: '6–9' },
  { name: 'Night', short: 'Night', hours: '9–12' },
];
// Built-in tags. Starred (pinned) ones show first in the log sheet; the rest sit under "More".
// Meal and Fast food are the catch-alls: anything that fits nowhere else goes there.
const DEFAULT_TAGS = [
  // food
  { id: 't-meal', name: 'Meal', icon: 'utensils', color: '#F59E5B', pinned: true },
  { id: 't-chicken', name: 'Chicken', icon: 'drumstick', color: '#E6A15A', pinned: true },
  { id: 't-meat', name: 'Meat', icon: 'steak', color: '#C8574F', pinned: true },
  { id: 't-fish', name: 'Fish & seafood', icon: 'fish', color: '#6BB8C9', pinned: false },
  { id: 't-eggs', name: 'Eggs & dairy', icon: 'egg', color: '#E8C547', pinned: true },
  { id: 't-grains', name: 'Bread & grains', icon: 'bread', color: '#C9A36B', pinned: false },
  { id: 't-pasta', name: 'Pasta & noodles', icon: 'noodles', color: '#F0B865', pinned: false },
  { id: 't-soup', name: 'Soup', icon: 'soup', color: '#D9895B', pinned: false },
  { id: 't-fruit', name: 'Fruit & veg', icon: 'carrot', color: '#5FC9B8', pinned: true },
  { id: 't-salty', name: 'Salty snacks', icon: 'chips', color: '#E3A44E', pinned: false },
  { id: 't-sweet', name: 'Sweet snacks', icon: 'candy', color: '#F07AB0', pinned: true },
  { id: 't-healthy', name: 'Healthy snacks', icon: 'apple', color: '#D4B84A', pinned: false },
  { id: 't-dessert', name: 'Dessert', icon: 'cupcake', color: '#D98AE8', pinned: false },
  { id: 't-fast', name: 'Fast food', icon: 'fries', color: '#F26B5B', pinned: true },
  { id: 't-burgers', name: 'Burgers', icon: 'burger', color: '#C08457', pinned: false },
  { id: 't-pizza', name: 'Pizza', icon: 'pizza', color: '#E8875B', pinned: false },
  // drinks (Drinks is the catch-all for anything that isn't below)
  { id: 't-drinks', name: 'Drinks', icon: 'cupStraw', color: '#7FB3E0', pinned: false },
  { id: 't-coffee', name: 'Coffee & tea', icon: 'coffee', color: '#B89A7A', pinned: true },
  { id: 't-water', name: 'Water', icon: 'droplet', color: '#4FB6F0', pinned: true },
  { id: 't-soda', name: 'Soda', icon: 'can', color: '#6F8FE8', pinned: false },
  { id: 't-juice', name: 'Juice & smoothies', icon: 'juice', color: '#F5B041', pinned: false },
  { id: 't-milk', name: 'Milk', icon: 'milk', color: '#C9CFD6', pinned: false },
  { id: 't-wine', name: 'Wine', icon: 'wine', color: '#C2577A', pinned: true },
  { id: 't-beer', name: 'Beer', icon: 'beer', color: '#E6B54A', pinned: false },
  { id: 't-cocktails', name: 'Cocktails & spirits', icon: 'cocktail', color: '#A48BF5', pinned: false },
  { id: 't-shake', name: 'Shake & supplement', icon: 'shaker', color: '#8C9BF0', pinned: false },
  { id: 't-sauce', name: 'Sauce & extras', icon: 'sauce', color: '#9AA3AD', pinned: false },
];
// The v4/v5 built-in set, frozen: old migrations must keep producing exactly what they did.
const TAGS_V4 = [
  { id: 't-meal', name: 'Meal', icon: 'utensils', color: '#F59E5B', pinned: true },
  { id: 't-snack', name: 'Snack', icon: 'apple', color: '#E8C547', pinned: true },
  { id: 't-dessert', name: 'Dessert', icon: 'cupcake', color: '#F07AB0', pinned: true },
  { id: 't-fruit', name: 'Fruit & veg', icon: 'carrot', color: '#5FC9B8', pinned: true },
  { id: 't-protein', name: 'Protein', icon: 'drumstick', color: '#C08457', pinned: true },
  { id: 't-coffee', name: 'Coffee & tea', icon: 'coffee', color: '#B89A7A', pinned: true },
  { id: 't-drink', name: 'Drink', icon: 'cupStraw', color: '#A48BF5', pinned: true },
  { id: 't-water', name: 'Water', icon: 'droplet', color: '#4FB6F0', pinned: true },
  { id: 't-alcohol', name: 'Alcoholic Beverage', icon: 'wine', color: '#D98AE8', pinned: true },
  { id: 't-fast', name: 'Fast food', icon: 'burger', color: '#E0626A', pinned: false },
  { id: 't-shake', name: 'Shake & supplement', icon: 'shaker', color: '#8C9BF0', pinned: false },
  { id: 't-sauce', name: 'Sauce & extras', icon: 'sauce', color: '#9AA3AD', pinned: false },
];
// v5c split four old tags. Old entries move only when the name makes it obvious
// (e.g. "Heineken" -> Beer); anything unclear keeps its old tag, so nothing is lost.
const SPLIT_TAGS = {
  'Alcoholic Beverage': [
    ['Wine', /\b(wine|vino|champagne|prosecco|cava|sangria)(?![a-zà-ÿ])/],
    ['Beer', /\b(beer|beers|cerveza|heineken|lager|ipa|pilsner|pilsener|stout|corona|club)(?![a-zà-ÿ])/],
    ['Cocktails & spirits', /\b(cocktail|whisky|whiskey|vodka|rum|ron|gin|tequila|mezcal|margarita|mojito|aguardiente|shot|shots|spritz|negroni|pisco)(?![a-zà-ÿ])/],
  ],
  Protein: [
    ['Chicken', /\b(chicken|pollo|turkey|pavo|tenders?|wings?|nuggets?)(?![a-zà-ÿ])/],
    ['Fish & seafood', /\b(fish|pescado|tuna|atun|atún|salmon|salmón|shrimp|camarones?|ceviche|tilapia|seafood|sushi|corvina)(?![a-zà-ÿ])/],
    ['Eggs & dairy', /\b(eggs?|huevos?|cheese|queso|yogurt|yoghurt)(?![a-zà-ÿ])/],
    ['Meat', /\b(beef|steak|carne|pork|cerdo|ham|jam[oó]n|bacon|sausages?|salchichas?|chorizo|lamb|meat|ribs|lomo)(?![a-zà-ÿ])/],
  ],
  Drink: [
    ['Coffee & tea', /\b(coffee|caf[eé]|tea|t[eé]|latte|espresso|cappuccino)(?![a-zà-ÿ])/],
    ['Milk', /\b(milk|leche)(?![a-zà-ÿ])/],
    ['Juice & smoothies', /\b(juice|jugo|smoothie|batido)(?![a-zà-ÿ])/],
    ['Soda', /\b(coke|cola|soda|sprite|fanta|pepsi|7 ?up|energy|red ?bull|monster|gatorade|powerade|tonic)(?![a-zà-ÿ])/],
  ],
  Snack: [
    ['Salty snacks', /\b(chips|crisps|popcorn|pretzels?|nachos|crackers|doritos|pringles|cheetos|chifles|tostitos|pl[aá]tanitos)(?![a-zà-ÿ])/],
    ['Sweet snacks', /\b(chocolate|candy|candies|cookies?|galletas?|muffins?|gummy|gummies|brownies?|donuts?|chinchins?|alfajor|caramelo)(?![a-zà-ÿ])/],
    ['Healthy snacks', /\b(nuts|almonds?|peanuts?|man[ií]|cashews?|yogurt|fruit|apple|banana|granola|protein bar|rice cakes?|seeds)(?![a-zà-ÿ])/],
  ],
};
function splitTag(category, name) {
  const rules = SPLIT_TAGS[category];
  if (!rules) return category;
  const n = String(name || '').toLowerCase();
  const hit = rules.find(([, re]) => re.test(n));
  return hit ? hit[0] : category;
}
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
  { name: 'Coke Sin Azúcar (300ml)', category: 'Soda', calories: 0 },
  { name: 'Heineken Can (310ml)', category: 'Beer', calories: 130 },
  { name: 'White Wine (100ml)', category: 'Wine', calories: 82 },
  { name: "Papa John's Slice", category: 'Pizza', calories: 380 },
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
// On screen: dates in the chosen language. Exports: always English (the Gemini coach reads them).
const fmtDay = (iso, opts) => dateOf(iso).toLocaleDateString(LOCALE, opts);
const fmtLong = (iso) => fmtDay(iso, { month: 'short', day: 'numeric', year: 'numeric' });
const fmtDayEn = (iso, opts) => dateOf(iso).toLocaleDateString('en-US', opts);
const fmtLongEn = (iso) => fmtDayEn(iso, { month: 'short', day: 'numeric', year: 'numeric' });
// Built-in tag names are stored in English; show them in the chosen language. Custom tags stay as typed.
const tagLabel = (name) => (name ? t(name) : name);
const cap = (x) => (x ? x[0].toUpperCase() + x.slice(1) : x);

/* ---------- Numbers ---------- */

const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
const fmtSigned = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtInt(Math.abs(n));
const fmtSignedAscii = (n) => (n > 0 ? '+' : n < 0 ? '-' : '') + fmtInt(Math.abs(n));
const fmtKg = (n) => (Math.round(n * 10) / 10).toFixed(1);

// Hand-drawn 24px line icons: one grid, one 1.8 stroke, round caps. Static strings only (never user data).
const ICON_PATHS = {
  // food & drink (used by tags; pick any of these for a custom tag)
  utensils: '<path d="M6 3v6a2 2 0 0 0 4 0V3"/><path d="M8 11v10M8 3v5"/><path d="M18 21V3c-2 1.2-3.2 3.8-3.2 7v3.5H18"/>',
  apple: '<path d="M12 8.2c-1.6-1.4-5.4-1.6-6.6 1.5-1.3 3.3.2 8.4 2.7 10.4 1.2 1 2.5.9 3.9.2 1.4.7 2.7.8 3.9-.2 2.5-2 4-7.1 2.7-10.4-1.2-3.1-5-2.9-6.6-1.5z"/><path d="M12 8.2C12 6 13 4.2 15 3.5"/>',
  cupcake: '<path d="M5.5 12.5h13l-1.6 8h-9.8z"/><path d="M5.5 12.5a6.5 6.5 0 0 1 13 0"/><path d="M12 6V3.8"/><path d="M10 16.5v1.5M14 16.5v1.5"/>',
  carrot: '<path d="M14.5 9.5 4 20l1 .5c3.6-1.2 7.4-3.8 10.4-7.2a2.7 2.7 0 0 0-.9-3.8z"/><path d="M15 9c1-2.2 3-3.5 5.5-3.5M15 9c-.3-2.4.3-4.5 2-6M15 9c2.4.3 4.3 1.6 5 3.6"/><path d="M8.5 15.5l1.5 1.5M11 13l1.5 1.5"/>',
  drumstick: '<path d="M15.5 3.5a5 5 0 0 1 5 5c0 4-4.5 6.5-8 5.5l-3 3a2 2 0 1 1-2.8 2.8 2 2 0 1 1-2.8-2.8l3-3c-1-3.5 1.5-8 5.5-8z"/>',
  burger: '<path d="M4 10.5a8 6 0 0 1 16 0z"/><path d="M3.5 14h17"/><path d="M4.5 17h15a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17z"/><path d="M9 7.5h.01M12 6.5h.01M15 7.5h.01"/>',
  coffee: '<path d="M4.5 9h12v6.5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z"/><path d="M16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.5"/><path d="M8.5 3.5c-.8 1 .8 2 0 3M12.5 3.5c-.8 1 .8 2 0 3"/>',
  cupStraw: '<path d="M6.5 8h11l-1.3 12.5H7.8z"/><path d="M5.5 8h13"/><path d="M12.5 8l1.8-5h3.2"/>',
  droplet: '<path d="M12 3.2s6.2 6.6 6.2 11.1a6.2 6.2 0 0 1-12.4 0C5.8 9.8 12 3.2 12 3.2z"/><path d="M9.2 14.6a2.8 2.8 0 0 0 2.8 2.8"/>',
  wine: '<path d="M7.5 3h9v4.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.7 6.5h8.6"/><path d="M12 12v8.5M8.5 20.8h7"/>',
  shaker: '<path d="M8 7h8l-.8 13.5H8.8z"/><path d="M7.5 7V4.5h9V7"/><path d="M8.4 12h7.2"/>',
  sauce: '<path d="M10 3h4v3l2 2.5V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8.5L10 6z"/><path d="M8 12.5h8"/>',
  pizza: '<path d="M12 21 3.5 6a14 14 0 0 1 17 0z"/><path d="M5.3 9a11 11 0 0 1 13.4 0"/><path d="M11 11h.01M13.5 14h.01M10.5 16h.01"/>',
  bread: '<path d="M6 20V11a4 4 0 0 1-1.5-3c0-2.5 3.4-4 7.5-4s7.5 1.5 7.5 4a4 4 0 0 1-1.5 3v9z"/>',
  cheese: '<path d="M3.5 18.5V11l14-6.5 3 6.5v8z"/><path d="M3.5 11h17"/><circle cx="9" cy="15" r="1.4"/><circle cx="15" cy="16" r="1"/>',
  fish: '<path d="M3 12c3-4.5 9-6 13.5-2L21 7v10l-4.5-3C12 18 6 16.5 3 12z"/><path d="M7.5 11.5h.01"/>',
  bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M8 20.5h8"/><path d="M9 7.5c-.8-1 .8-2 0-3M13 8c-.8-1 .8-2 0-3"/>',
  noodles: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z"/><path d="M14 3 9.5 12M19 4l-7 8"/>',
  salad: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z"/><path d="M7 12c-.5-3 1.5-5 4-4.5M11.5 12c0-3.5 3-5.5 6-4M15 12a3 3 0 0 1 4-2.5"/>',
  sandwich: '<path d="M3.5 10 12 4.5l8.5 5.5z"/><path d="M3.5 10v3h17v-3"/><path d="M3.5 13l2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2"/><path d="M3.5 17h17v2.5h-17z"/>',
  taco: '<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M6 14c1-.8 2-.8 3 0s2 .8 3 0 2-.8 3 0 2 .8 3 0"/>',
  cookie: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9h.01M14.5 8.5h.01M8.5 14h.01M13 13.5h.01M15.5 16h.01"/>',
  iceCream: '<path d="M7.5 11 12 21l4.5-10"/><path d="M7 11a5 5 0 1 1 10 0z"/>',
  donut: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M7 7.5l1 1M16 7l-1 1.2M17 15.5l-1-.7M8 16.5l.8-1"/>',
  candy: '<circle cx="12" cy="12" r="4"/><path d="M8.5 10 4 7.5v9L8.5 14M15.5 10 20 7.5v9L15.5 14"/>',
  chocolate: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M6 9h12M6 15h12M12 3v18"/>',
  popcorn: '<path d="M6 10h12l-1.5 11h-9z"/><path d="M10 10l.5 11M14 10l-.5 11"/><path d="M6 10a2.5 2.5 0 0 1 2-4.5A3 3 0 0 1 13 4a2.5 2.5 0 0 1 4.5 2A2.3 2.3 0 0 1 18 10"/>',
  chips: '<path d="M6 3.5h12l-1 4 1 4-1 4 1 5H6l1-5-1-4 1-4z"/><path d="M10 10.5h4"/>',
  beer: '<path d="M5.5 7.5h10V20a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1z"/><path d="M15.5 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2"/><path d="M5.5 7.5a2.5 2.5 0 0 1 2.5-4 3 3 0 0 1 5 0 2.5 2.5 0 0 1 2.5 4"/><path d="M9 11v6M12 11v6"/>',
  cocktail: '<path d="M4 4h16l-8 8.5z"/><path d="M12 12.5V20.5M8.5 20.8h7"/><path d="M15.5 4 18 1.5"/>',
  bottle: '<path d="M10 2.5h4v4l1.5 2.5V20a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V9L10 6.5z"/><path d="M8.5 12.5h7v4h-7"/>',
  can: '<path d="M7 5h10v15a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M8 3h8l1 2H7z"/><path d="M7 9h10M7 17h10"/>',
  tea: '<path d="M4.5 10h12v4.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 11.5h1a2.5 2.5 0 0 1 0 5h-1"/><path d="M10.5 10V5.5l2.5 1.5"/><rect x="11" y="6" width="3" height="3" rx=".5"/>',
  milk: '<path d="M8 8.5 10 4.5h4l2 4V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><path d="M10 2.5h4v2h-4z"/><path d="M8 12.5h8"/>',
  juice: '<rect x="6" y="7" width="10" height="14" rx="1"/><path d="M6 7l2-3h6l2 3"/><path d="M13.5 4 15 1.5h3"/><circle cx="11" cy="14" r="2.5"/>',
  banana: '<path d="M4 13c3 5 11 6 15.5-1.5.3-.6 0-1-.6-.8C14.5 12.5 9 12 5.5 8.5 4 10 3.5 11.8 4 13z"/><path d="M19 10.5l.8-2.5"/>',
  cherry: '<circle cx="7.5" cy="16.5" r="3.5"/><circle cx="16.5" cy="17.5" r="3"/><path d="M7.5 13c1-4 4-7 9-9.5M16.5 14.5c-.5-4-1-7.5 0-11"/>',
  grapes: '<circle cx="9" cy="10" r="2.2"/><circle cx="14" cy="10" r="2.2"/><circle cx="11.5" cy="14" r="2.2"/><circle cx="7" cy="14.2" r="2"/><circle cx="16" cy="14.2" r="2"/><circle cx="11.5" cy="18.3" r="2"/><path d="M11.5 7.5V3.5l3-1"/>',
  lemon: '<path d="M5 13.5a7 6 -35 1 0 13-6.5c.8-1 .6-2.5-.8-3s-2.3.4-2.7 1.2A7 6 -35 0 0 5 13.5z"/><path d="M4.5 13c-1.5.5-2 2-1 3.2"/>',
  avocado: '<path d="M12 3c-3 0-4.5 3-5 6-.5 2.5-2 4-2 6.5a7 7 0 0 0 14 0c0-2.5-1.5-4-2-6.5-.5-3-2-6-5-6z"/><circle cx="12" cy="15.5" r="2.8"/>',
  egg: '<path d="M12 3c3.6 0 6.5 6 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 9 8.4 3 12 3z"/><circle cx="12" cy="14" r="2.5"/>',
  steak: '<path d="M6.5 5.5C10 3 18 3.5 20 8c1.8 4-1 8.5-5 10.5-3.8 2-9.5 2-11-1.5-1.2-2.8 1.5-4 1-6.5-.4-2 .2-3.8 1.5-5z"/><path d="M14 9.5a2 2 0 1 1-.01 0"/>',
  soup: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M15 11l5-7"/><path d="M7 7.5c-.8-1 .8-2 0-3"/>',
  pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 15-14.5-.5 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 9-8"/>',
  flame: '<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4-3.5-6-4-10.5-2.5 1.5-4 4-4 6.5-1-.6-1.6-1.6-1.8-2.7C7 9.5 5.5 12 5.5 14.5A6.5 6.5 0 0 0 12 21z"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  heart: '<path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z"/>',
  moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  // UI
  fries: '<path d="M5.5 10.5h13l-1.6 9.2a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8z"/><path d="M8 10.5 7.2 4.5M10.5 10.5V3.5M13.5 10.5V3.5M16 10.5l.8-6"/><path d="M9 14.5a3 3 0 0 0 6 0"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevDown: '<path d="M6 9l6 6 6-6"/>',
  chevRight: '<path d="M9 6l6 6-6 6"/>',
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14.5h3"/>',
  chart: '<path d="M4 20.5h16"/><path d="M6.5 17v-5M11 17V7M15.5 17v-8M20 17V4.5" stroke-width="2.2"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  backup: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 17v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  restore: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 17v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
  tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.6"/>',
  shapes: '<circle cx="7.5" cy="7.5" r="3.5"/><path d="M13.5 4h6.5v6.5h-6.5z"/><path d="M7.5 13.5 11.5 20.5h-8z"/><circle cx="17" cy="17" r="3.5"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.3-1.6-1.3-2.8 0-1 .8-1.5 1.8-1.5h2.2a4 4 0 0 0 4-4c0-3.9-3.8-7-8.5-7z"/><path d="M7.5 11h.01M9.5 7.5h.01M14 7h.01M17 10h.01"/>',
  layers: '<path d="m12 3.5 8.5 4.5-8.5 4.5-8.5-4.5z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-2 4.4-4.4 2 2-4.4z"/>',
  shield: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.6"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6h.01"/>',
  trash: '<path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.5h5v2"/><path d="M6.5 6.5l.9 12.6a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12.6"/><path d="M10 10.5v6M14 10.5v6"/>',
  chevLeft: '<path d="M15 6l-6 6 6 6"/>',
  repeat: '<path d="M4.5 11V9.5a3 3 0 0 1 3-3h11M15.5 3.5l3 3-3 3"/><path d="M19.5 13v1.5a3 3 0 0 1-3 3h-11M8.5 20.5l-3-3 3-3"/>',
  person: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.6-3.9 3.5-6.2 7.2-6.2s6.6 2.3 7.2 6.2"/>',
  bulb: '<path d="M9 17.5h6M9.8 20.5h4.4"/><path d="M12 3.5a5.6 5.6 0 0 0-3.4 10c.6.5 1 1.2 1 2v.4h4.8v-.4c0-.8.4-1.5 1-2A5.6 5.6 0 0 0 12 3.5z"/>',
};
// Icons a custom tag can use (everything above the UI block).
const TAG_ICONS = Object.keys(ICON_PATHS).slice(0, Object.keys(ICON_PATHS).indexOf('close'));
// Tag colours: faint tile tint so the list scans by colour. No green: green means deficit.
const TAG_COLORS = ['#F59E5B', '#E8C547', '#F07AB0', '#A48BF5', '#4FB6F0', '#E0626A', '#C08457', '#5FC9B8', '#8C9BF0', '#D98AE8', '#9AA3AD', '#E6A15A'];

function icon(name, size = 20) {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] || ICON_PATHS.utensils}</svg>`;
  return s;
}

/* ---------- Storage + migrations ---------- */

function freshState() {
  return {
    schema: SCHEMA,
    entries: [],
    dailyBurned: {},
    weights: {},
    water: {}, // glasses of water per day (v8). Not calories.
    exercise: {}, // reserved: { "YYYY-MM-DD": [{ type, minutes, kcal }] } — no UI yet
    presets: DEFAULT_PRESETS.map((p) => ({ ...p })),
    tags: DEFAULT_TAGS.map((t) => ({ ...t })),
    settings: { theme: 'system', multiTime: false, burnNudge: true, lang: 'en', target: null },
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
  // v2 (CalPal v4): editable types + settings. Any category already used becomes a type.
  2: (s) => {
    const types = TAGS_V4.map((t) => ({ ...t }));
    const known = new Set(types.map((t) => t.name));
    for (const e of s.entries) {
      if (e.category && !known.has(e.category)) {
        known.add(e.category);
        types.push({ id: uid(), name: e.category, icon: 'utensils', color: '#9AA3AD', pinned: false, custom: true });
      }
    }
    return { ...s, schema: 2, types, settings: { theme: 'system', multiTime: false } };
  },
  // v3 (CalPal v5): "types" are called "tags" now. Entries keep their `category` field
  // (it is also the Category column in exports, which the Gemini coach reads).
  3: (s) => {
    const { types, ...rest } = s;
    return { ...rest, schema: 3, tags: Array.isArray(types) && types.length ? types : TAGS_V4.map((t) => ({ ...t })) };
  },
  // v4 (CalPal v5c): a fuller built-in tag set. Custom tags stay as they are. Entries and presets
  // on a split tag (Snack, Protein, Drink, Alcoholic Beverage) move when the name is obvious;
  // an old tag still in use afterwards is kept (unstarred) so those entries keep their tile.
  4: (s) => {
    const builtIn = new Set(DEFAULT_TAGS.map((t) => t.name));
    const entries = s.entries.map((e) => ({ ...e, category: splitTag(e.category, e.name) }));
    const presets = (s.presets || []).map((p) => ({ ...p, category: splitTag(p.category, p.name) }));
    const used = new Set([...entries, ...presets].map((e) => e.category));
    const oldTags = s.tags || [];
    const keep = oldTags.filter((t) => !builtIn.has(t.name) && (t.custom || used.has(t.name)))
      .map((t) => (t.custom ? t : { ...t, pinned: false, custom: true }));
    return { ...s, schema: 4, entries, presets, tags: [...DEFAULT_TAGS.map((t) => ({ ...t })), ...keep] };
  },
  // v5 (CalPal v6): a general "Drinks" tag. Leftover entries on the old "Drink" tag move to it.
  5: (s) => {
    const entries = s.entries.map((e) => (e.category === 'Drink' ? { ...e, category: 'Drinks' } : e));
    const presets = (s.presets || []).map((p) => (p.category === 'Drink' ? { ...p, category: 'Drinks' } : p));
    let tags = (s.tags || []).filter((t) => !(t.name === 'Drink' && t.id === 't-drink'));
    if (!tags.some((t) => t.name === 'Drinks')) {
      const drinks = DEFAULT_TAGS.find((t) => t.name === 'Drinks');
      const at = tags.findIndex((t) => t.name === 'Coffee & tea');
      tags = at >= 0 ? [...tags.slice(0, at), { ...drinks }, ...tags.slice(at)] : [...tags, { ...drinks }];
    }
    return { ...s, schema: 5, entries, presets, tags, settings: { burnNudge: true, ...(s.settings || {}) } };
  },
  // v6 (CalPal v7c): days run midnight to midnight. Late Night entries (12–4 AM) used to be filed
  // under the evening before; they move to the date they really happened on. Never into the future.
  6: (s) => {
    const today = logicalToday();
    const entries = s.entries.map((e) => {
      if (e.timeOfDay !== 'Late Night' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) return e;
      const next = addDays(e.date, 1);
      return next <= today ? { ...e, date: next } : e;
    });
    return { ...s, schema: 6, entries };
  },
};

function migrate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a CalPal data object');
  let s = raw;
  let v = Number.isInteger(s.schema) ? s.schema : 0;
  if (v > SCHEMA) throw new Error(`Data is from a newer app version (schema ${v})`);
  while (v < SCHEMA) { v += 1; s = MIGRATIONS[v](s); }
  s.entries = s.entries.filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Number.isFinite(+e.calories))
    .map((e) => ({ ...e, id: e.id || uid(), calories: Math.round(+e.calories), name: String(e.name || '') }));
  s.settings = { theme: 'system', multiTime: false, burnNudge: true, lang: 'en', ...(s.settings || {}) };
  if (!s.water || typeof s.water !== 'object') s.water = {};
  // v9: targets for eaten, burned and water (off / manual / dynamic) and a goal weight with a pace.
  if (!s.settings.targets || typeof s.settings.targets !== 'object') {
    const old = Number.isFinite(s.settings.target) && s.settings.target > 0 ? s.settings.target : null;
    s.settings.targets = { eaten: { mode: old ? 'manual' : 'off', manual: old } };
  }
  for (const k of ['eaten', 'burned', 'water', 'net']) {
    const x = s.settings.targets[k];
    s.settings.targets[k] = { mode: 'off', manual: null, dyn: null, dynAt: 0, dynDays: 0, ...(x && typeof x === 'object' ? x : {}) };
    if (!['off', 'manual', 'dynamic'].includes(s.settings.targets[k].mode)) s.settings.targets[k].mode = 'off';
  }
  delete s.settings.target;
  const g = s.settings.goal && typeof s.settings.goal === 'object' ? s.settings.goal : {};
  if (!['moving', 'still', 'off'].includes(s.settings.bg)) s.settings.bg = 'moving';
  // v10b styles; v10c: Sand is the default. Anyone who never picked one gets Sand.
  // (10b had no way to tell a pick from the default, so 10b phones move to Sand once.)
  if (!s.settings.bgStylePicked || !['waves', 'mist', 'sand'].includes(s.settings.bgStyle)) s.settings.bgStyle = 'sand';
  // v10: the pace switch became "reach it in N weeks" (a date). An old pace turns into the slot
  // nearest to what that pace would take, from the latest weigh-in.
  const gw = Number.isFinite(g.weight) ? g.weight : 83;
  let weeks = WEEK_SLOTS.includes(g.weeks) ? g.weeks : null;
  let by = typeof g.by === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.by) ? g.by : null;
  if (!weeks || !by) {
    const days = Object.keys(s.weights || {}).filter((d) => Number.isFinite(s.weights[d])).sort();
    const last = days.length ? s.weights[days[days.length - 1]] : null;
    const pace = [0.25, 0.5, 0.75, 1].includes(g.pace) ? g.pace : 0.5;
    const want = last != null && last > gw ? (last - gw) / pace : 16;
    weeks = WEEK_SLOTS.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
    weeks = WEEK_SLOTS.find((w) => w >= weeks && (last == null || (last - gw) / w <= MAX_PACE + 1e-9)) || 52;
    by = addDays(logicalToday(), weeks * 7);
  }
  s.settings.goal = { weight: gw, weeks, by };
  const pr = s.settings.profile && typeof s.settings.profile === 'object' ? s.settings.profile : {};
  s.settings.profile = {
    age: Number.isFinite(pr.age) && pr.age >= 10 && pr.age <= 120 ? pr.age : null,
    heightCm: Number.isFinite(pr.heightCm) && pr.heightCm >= 100 && pr.heightCm <= 250 ? pr.heightCm : null,
    units: pr.units === 'ftin' ? 'ftin' : 'cm',
  };
  if (!s.meta || typeof s.meta !== 'object') s.meta = { createdAt: Date.now() }; // a hand-edited or partial file must not break the app
  if (!Array.isArray(s.tags) || !s.tags.length) s.tags = DEFAULT_TAGS.map((t) => ({ ...t }));
  return s;
}

function load() {
  try {
    const txt = localStorage.getItem(STORE_KEY);
    return txt ? migrate(JSON.parse(txt)) : migrate(freshState());
  } catch (err) {
    console.error(err);
    // Keep the unreadable copy so nothing is silently lost.
    try { localStorage.setItem(`${STORE_KEY}-broken-${Date.now()}`, localStorage.getItem(STORE_KEY)); } catch (_) {}
    return migrate(freshState());
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    toast(t('Could not save: storage is full. Back up now.'));
    return false;
  }
}

function uid() { return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`; }

let state = load();
let selected = logicalToday();
let shownToday = selected;
let page = 'today';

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
const hasData = (iso) => state.entries.some((e) => e.date === iso) || iso in state.dailyBurned || iso in state.weights || (state.water[iso] || 0) > 0;

// Three states: green = a real deficit, amber = near maintenance (a small deficit or even),
// red = a surplus (ate more than you burned).
function netClass(net) { return net <= -NEAR_MAINTENANCE ? 'good' : net > 0 ? 'over' : 'warn'; }
// Goal range: the goal weight (a setting, 83 kg by default) and 3 kg under it.
function goalHigh() { return state.settings.goal.weight; }
function goalLow() { return Math.round((goalHigh() - 3) * 10) / 10; }

// "Glass of wine" eaten 3 times reads "Glass of wine × 3" in exports; calories are always the total.
const qtyOf = (e) => (Number.isInteger(e.qty) && e.qty > 1 ? e.qty : 1);
const nameWithQty = (e) => (qtyOf(e) > 1 ? `${e.name} × ${qtyOf(e)}` : e.name);

/* ---------- Tags ---------- */

const tagByName = (name) => state.tags.find((t) => t.name === name)
  || { name, icon: 'utensils', color: '#9AA3AD' };
function tagTile(name, cls = 'row-ico', size = 20) {
  const t = tagByName(name);
  return el('span', { class: cls, style: `--tint:${t.color}` }, icon(t.icon, size));
}

// Fill every [data-icon] placeholder in the static HTML.
function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((n) => {
    n.replaceChildren(icon(n.dataset.icon, Number(n.dataset.size) || 20));
  });
}

// Most recent weigh-in on or before a date (weight is per day, but the last one carries forward).
function lastWeight(iso) {
  const d = Object.keys(state.weights).filter((k) => k <= iso).sort().pop();
  return d ? { date: d, kg: state.weights[d] } : null;
}

/* ---------- Render ---------- */

function render() {
  const today = logicalToday();
  const onToday = page === 'today';
  $('todayPage').hidden = !onToday;
  $('progressPage').hidden = onToday;
  $('dock').hidden = !onToday;
  document.querySelectorAll('.page-link').forEach((b) => b.setAttribute('aria-current', b.dataset.page === page ? 'page' : 'false'));

  $('streakBtn').hidden = !onToday;
  $('todayBtn').hidden = onToday;
  if (window.CalBg) CalBg.sync();
  if (onToday) requestAnimationFrame(() => { const w = $('streakBtn').offsetWidth; if (w) document.documentElement.style.setProperty('--pill-w', w + 'px'); });
  $('calNum').textContent = String(Number(logicalToday().slice(8)));
  if (!onToday) {
    $('dayTitle').textContent = t('Progress');
    renderProgress();
    renderBanner();
    renderStreakBtn();
    return;
  }

  const eaten = eatenOn(selected);
  const burned = state.dailyBurned[selected];
  const diff = daysBetween(selected, today);
  $('dayTitle').textContent = diff === 0 ? t('Today') : diff === 1 ? t('Yesterday') : cap(fmtDay(selected, { weekday: 'long' }));
  $('daySub').textContent = fmtDay(selected, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  $('eaten').textContent = fmtInt(eaten);
  const bEl = $('burned');
  bEl.textContent = burned != null ? fmtInt(burned) : t('Add');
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
    $('meterText').textContent = t('{n}% of burned', { n: pct });
  } else {
    nEl.textContent = '–';
    nEl.className = 'num muted';
    meter.hidden = true;
  }
  $('netHint').hidden = burned != null;
  const nGoal = targetOf('net');
  $('netGoal').hidden = nGoal == null || burned == null;
  if (nGoal != null && burned != null) {
    $('netGoal').textContent = t('target {n}', { n: nGoal ? `−${fmtInt(nGoal)}` : '0' });
    $('netGoal').className = 'metric-sub tnum' + (netHit(eaten - burned, nGoal) ? ' good' : '');
  }
  const bGoal = targetOf('burned');
  $('burnGoal').hidden = !bGoal;
  if (bGoal) {
    $('burnGoal').textContent = t('target {n}', { n: fmtInt(bGoal) });
    $('burnGoal').className = 'metric-sub tnum' + (burned != null && burned >= bGoal ? ' good' : '');
  }

  renderTarget(eaten);
  renderWeight();
  renderWater();
  renderFeed();
  renderStrip();
  renderBanner();
  renderCheckin();
  renderPlanToday();
  renderStreakBtn();
  requestAnimationFrame(onPageScroll);
}

// Water: just glasses. Tap +1; it never touches calories.
function renderWater() {
  const n = state.water[selected] || 0;
  const goal = targetOf('water');
  $('waterVal').textContent = goal ? t('{n} of {g} glasses', { n, g: goal }) : t(n === 1 ? '1 glass' : '{n} glasses', { n });
  $('waterVal').classList.toggle('muted', !n);
  $('waterVal').classList.toggle('good', !!goal && n >= goal);
  $('waterMinus').disabled = !n;
}
function addWater(d) {
  const n = Math.max(0, Math.min(40, (state.water[selected] || 0) + d));
  if (n) state.water[selected] = n; else delete state.water[selected];
  save(); renderWater(); renderStrip();
}
$('waterPlus').addEventListener('click', () => addWater(1));
$('waterMinus').addEventListener('click', () => addWater(-1));

// Daily target: a second bar under the balance, filled by what you've eaten, with what's left.
function renderTarget(eaten) {
  const goal = targetOf('eaten');
  const row = $('targetRow');
  row.hidden = !goal;
  if (!goal) return;
  const left = goal - eaten;
  const fill = $('targetFill');
  fill.style.width = `${Math.min(100, Math.round((eaten / goal) * 100))}%`;
  fill.className = 'meter-fill ' + (left < 0 ? 'warn' : 'eaten');
  const tx = $('targetText');
  tx.textContent = t(left >= 0 ? '{e} of {goal} · {n} left' : '{e} of {goal} · {n} over', { e: fmtInt(eaten), goal: fmtInt(goal), n: fmtInt(Math.abs(left)) });
  tx.className = 'meter-text tnum' + (left < 0 ? ' warn' : '');
  row.setAttribute('aria-label', t('Daily target') + ': ' + tx.textContent);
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
    v.textContent = t('Add');
    v.className = 'weight-val add';
    m.textContent = '';
  }
}

// The sky at each time of day: a small coloured mark on each feed heading.
const TOD_COLORS = ['#7C78C8', '#F2A7B8', '#F2C94C', '#F59E5B', '#E8875B', '#A48BF5', '#5B7BE0']; // same order as BUCKETS

function renderFeed(flashIds = []) {
  const feed = $('feed');
  feed.replaceChildren();
  const list = entriesFor(selected);
  if (!list.length) {
    feed.append(el('p', { class: 'empty' }, daysBetween(selected, logicalToday()) === 0
      ? t('Nothing logged yet. Your first meal goes here.')
      : t('Nothing logged on this day.')));
    // A brand-new install (or a re-added home-screen app) starts empty: offer the backup right here.
    if (!state.entries.length) {
      feed.append(el('button', { type: 'button', class: 'restore-cta', id: 'emptyRestore',
        onclick: () => { openDrawer(); $('restoreInput').click(); } }, icon('restore', 18), t('Restore from a backup')));
    }
    return;
  }
  for (const b of BUCKETS) {
    const items = list.filter((e) => e.timeOfDay === b.name).sort((x, y) => x.createdAt - y.createdAt);
    if (!items.length) continue;
    const sum = items.reduce((a, e) => a + e.calories, 0);
    feed.append(el('section', { class: 'group' },
      el('h3', {}, el('span', { class: 'tod', style: `--tint:${TOD_COLORS[BUCKETS.indexOf(b)]}` }, t(b.name)), el('span', { class: 'tnum' }, `${fmtInt(sum)} kcal`)),
      el('div', { class: 'group-list' }, items.map((e) => {
        const row = el('button', { class: 'row', type: 'button', 'data-id': e.id, 'aria-label': `${nameWithQty(e)}, ${e.calories} kcal. ${t('Swipe left to delete, right to save as a preset.')}` },
          tagTile(e.category),
          el('span', { class: 'row-text' },
            el('span', { class: 'row-name' }, e.name, qtyOf(e) > 1 ? el('span', { class: 'qty-badge tnum' }, `× ${qtyOf(e)}`) : null),
            el('span', { class: 'row-cat' }, tagLabel(e.category))),
          el('span', { class: 'row-kcal' }, fmtInt(e.calories)));
        const wrap = el('div', { class: 'row-wrap' + (flashIds.includes(e.id) ? ' flash' : '') },
          el('button', { type: 'button', class: 'swipe-act pre', tabindex: '-1', 'aria-label': t('Save as preset') }, icon('bookmark', 20), el('span', {}, t('Preset'))),
          el('button', { type: 'button', class: 'swipe-act del', tabindex: '-1', 'aria-label': t('Delete') }, icon('trash', 20), el('span', {}, t('Delete'))),
          row);
        attachSwipe(wrap, row, { onTap: () => openLog(e), onDelete: () => deleteEntry(e.id), onPreset: () => presetFromEntry(e) });
        return wrap;
      })),
    ));
  }
}

// WhatsApp-style swipes. Left: a red Delete button locks open, and only a tap on it deletes.
// Right: a "Preset" button locks open; a tap saves the item as a preset. One row open at a time;
// a tap anywhere else (or on the row itself) closes it.
const ACT_W = 88;
let openRow = null;
function attachSwipe(wrap, row, { onTap, onDelete, onPreset }) {
  let startX = 0; let startY = 0; let dx = 0; let base = 0; let tracking = false; let swiping = false; let pid = null;
  const set = (x, snap) => {
    row.classList.toggle('snap', !!snap);
    row.style.transform = x ? `translateX(${x}px)` : '';
    wrap.dataset.side = x < 0 ? 'del' : x > 0 ? 'pre' : '';
  };
  const api = { wrap, close: (snap = true) => { base = 0; set(0, snap); if (openRow === api) openRow = null; } };
  const lock = (x) => { base = x; set(x, true); if (openRow && openRow !== api) openRow.close(); openRow = api; };
  row.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (openRow && openRow !== api) openRow.close();
    startX = ev.clientX; startY = ev.clientY; dx = base; tracking = true; swiping = false; pid = ev.pointerId;
    row.classList.remove('snap');
  });
  row.addEventListener('pointermove', (ev) => {
    if (!tracking || ev.pointerId !== pid) return;
    const mx = ev.clientX - startX; const my = ev.clientY - startY;
    if (!swiping) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { tracking = false; return; } // vertical scroll wins
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) { swiping = true; try { row.setPointerCapture(pid); } catch (_) {} }
    }
    if (!swiping) return;
    let x = base + mx;
    // Past the button width it gets stiff, so it never flies off.
    if (Math.abs(x) > ACT_W) x = Math.sign(x) * (ACT_W + (Math.abs(x) - ACT_W) * 0.3);
    dx = x; set(x, false);
  });
  const end = () => {
    if (!tracking) return;
    tracking = false;
    if (!swiping) return;
    if (dx <= -ACT_W / 2) lock(-ACT_W);
    else if (dx >= ACT_W / 2) lock(ACT_W);
    else api.close();
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', () => { tracking = false; if (swiping) (base ? lock(base) : api.close()); });
  row.addEventListener('click', (ev) => {
    if (swiping) { ev.preventDefault(); swiping = false; return; }
    if (base) { api.close(); return; }
    onTap();
  });
  wrap.querySelector('.swipe-act.del').addEventListener('click', () => { api.close(false); onDelete(); });
  wrap.querySelector('.swipe-act.pre').addEventListener('click', () => { api.close(); onPreset(); });
}
document.addEventListener('pointerdown', (ev) => { if (openRow && !openRow.wrap.contains(ev.target)) openRow.close(); }, true);
$('todayPage').addEventListener('scroll', () => { if (openRow) openRow.close(); }, { passive: true });

// Swipe right on a row: keep it as a preset (kcal for one, so "× 3" doesn't triple it).
function presetFromEntry(e) {
  const name = e.name.trim();
  const calories = Math.round(e.calories / qtyOf(e));
  const i = state.presets.findIndex((p) => norm(p.name) === norm(name));
  if (i >= 0 && state.presets[i].calories === calories && state.presets[i].category === e.category) {
    toast(t('“{name}” is already a preset', { name })); return;
  }
  const before = i >= 0 ? { ...state.presets[i] } : null;
  const p = { ...(before || {}), name, category: e.category, calories };
  if (i >= 0) state.presets[i] = p; else state.presets.push(p);
  save();
  toast(t('Saved “{name}” as a preset', { name }), t('Undo'), () => {
    const j = state.presets.findIndex((x) => norm(x.name) === norm(name));
    if (j >= 0) { if (before) state.presets[j] = before; else state.presets.splice(j, 1); }
    save();
  });
}

function dayDot(iso) {
  const b = state.dailyBurned[iso];
  const has = state.entries.some((e) => e.date === iso);
  if (has && b != null) return netClass(eatenOn(iso) - b);
  return has || iso in state.weights || b != null ? 'has' : '';
}

// Every chip has the same three slots: weekday, number, dot. Nothing moves when one is selected.
function renderStrip() {
  const today = logicalToday();
  const strip = $('dateStrip');
  strip.replaceChildren();
  const span = Math.max(21, daysBetween(selected, today) + 1);
  for (let i = span - 1; i >= 0; i--) {
    const iso = addDays(today, -i);
    const d = dateOf(iso);
    strip.append(el('button', {
      class: 'day' + (iso === selected ? ' sel' : '') + (iso === today ? ' today' : ''),
      type: 'button', 'aria-label': fmtLong(iso) + (iso === today ? ` (${t('Today')})` : ''), 'aria-pressed': iso === selected ? 'true' : 'false',
      onclick: () => selectDate(iso),
    }, el('small', {}, d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '')),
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

function goPage(p) {
  const changed = p !== page;
  const viaDrawer = topSheet() === $('drawer');
  page = p;
  closeSheet();
  render();
  const el = $(p === 'today' ? 'todayPage' : 'progressPage');
  el.scrollTop = 0;
  onPageScroll();
  // A short slide-and-fade: Progress comes in from the right, Today from the left.
  if (changed && !reduceMotion()) {
    el.classList.remove('enter-left', 'enter-right', 'enter-fade');
    void el.offsetWidth; // restart the animation
    // From the drawer, the drawer sliding away is the motion: two slides at once looked messy.
    el.classList.add(viaDrawer ? 'enter-fade' : p === 'progress' ? 'enter-right' : 'enter-left');
    if (p === 'today') { $('dock').classList.remove('enter-up'); void $('dock').offsetWidth; $('dock').classList.add('enter-up'); }
  }
}

// The header gets a soft fade under it once the page has scrolled a little (like the dock's).
function onPageScroll() {
  const el = $(page === 'today' ? 'todayPage' : 'progressPage');
  document.querySelector('.top').classList.toggle('scrolled', el.scrollTop > 4);
  // The fade above the dock only shows while there is more list below it.
  const tp = $('todayPage');
  $('dock').classList.toggle('at-end', tp.scrollTop + tp.clientHeight >= tp.scrollHeight - 2);
}
window.addEventListener('resize', () => requestAnimationFrame(onPageScroll));
$('todayPage').addEventListener('scroll', onPageScroll, { passive: true });
$('progressPage').addEventListener('scroll', onPageScroll, { passive: true });

/* ---------- Backup reminder + persistent storage ---------- */

function lastSafeAt() {
  // Only a real backup counts: an export can't be restored.
  return Math.max(state.meta.lastBackupAt || 0, state.meta.createdAt || 0);
}
// Morning nudge: yesterday's burn is only final once the day is over, so offer to update it.
// Shows on Today until 2 PM, once per day, only if yesterday has something logged.
function renderNudge() {
  const y = addDays(logicalToday(), -1);
  const hour = new Date().getHours();
  const morning = hour < 14; // yesterday's burned is final from midnight
  const had = entriesFor(y).length > 0 || state.dailyBurned[y] != null;
  const show = !!state.settings.burnNudge && morning && had && state.settings.burnNudgeDone !== y
    && page === 'today' && selected === logicalToday();
  $('burnNudge').hidden = !show;
  if (show) {
    const b = state.dailyBurned[y];
    $('nudgeText').textContent = b != null
      ? t('Yesterday you burned {n} kcal. Update it now the day is over?', { n: fmtInt(b) })
      : t('Add yesterday’s burned calories now the day is over?');
  }
}
function renderBanner() {
  const stale = Date.now() - lastSafeAt() > BACKUP_DAYS * 86400000;
  $('backupBanner').hidden = !(stale && state.entries.length > 0);
  renderNudge();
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
  const last = Math.max(state.meta.lastBackupAt || 0, state.meta.lastExportAt || 0);
  const parts = [
    t(p === true ? 'Storage: persistent.' : p === false ? 'Storage: not persistent yet.' : 'Storage: unknown.'),
    t(isStandalone() ? 'Running from home screen.' : 'Tip: add to Home Screen so iOS keeps your data.'),
    last ? t('Last backup/export: {date}.', { date: new Date(last).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' }) }) : t('No backup yet.'),
    t('{n} entries.', { n: state.entries.length }),
  ];
  if (window.caches) {
    const v = (await caches.keys().catch(() => [])).filter((k) => k.startsWith('kcal-v')).sort((a, b) => parseInt(a.slice(6), 10) - parseInt(b.slice(6), 10)).pop();
    if (v) parts.push(`${t('App version')}: ${v}.`);
  }
  const vp = viewportInfo();
  parts.push(`Screen ${vp.screen} · view ${vp.view} · safe ${vp.top}/${vp.bottom}${isStandalone() ? (vp.top > 0 ? ' · see-through bar' : ' · solid bar') : ''}${vp.short ? ' · stretch fix on' : ''}.`);
  $('storageInfo').textContent = parts.join(' ');
  const ver = window.caches ? (await caches.keys().catch(() => [])).find((k) => k.startsWith('kcal-v')) : null;
  drawerFoot(p, ver);
}

/* ---------- Sheets (a small stack, so "New tag" can open on top of Log, and tools on top of the drawer) ---------- */

let sheetStack = [];
const topSheet = () => sheetStack[sheetStack.length - 1] || null;
const CLOSE_MS = { drawer: 220, sheet: 280 }; // match the closing animations in styles.css
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function showLayer(s) {
  clearTimeout(s._closeT);
  s.classList.remove('closing');
  s.hidden = false;
}
// Slide/drop a layer out, then hide it. Re-opening it meanwhile cancels the hide.
function hideLayer(s, animate = true) {
  clearTimeout(s._closeT);
  if (!animate || reduceMotion() || s.hidden) { s.classList.remove('closing'); s.hidden = true; return; }
  s.classList.add('closing');
  s._closeT = setTimeout(() => { s.classList.remove('closing'); s.hidden = true; }, s.id === 'drawer' ? CLOSE_MS.drawer : CLOSE_MS.sheet);
}
// stack: open on top of the current layer, which comes back when this one closes
// (Share, Presets and Tags opened from the drawer return to the drawer).
function openSheet(id, { stack = false } = {}) {
  if (!stack) closeSheet(true);
  else if (topSheet()) hideLayer(topSheet(), false);
  const s = $(id);
  showLayer(s);
  sheetStack.push(s);
}
function closeSheet(all = false) {
  if (all) {
    const top = sheetStack.pop();
    sheetStack.forEach((s) => hideLayer(s, false));
    sheetStack = [];
    if (top) hideLayer(top);
  } else {
    const s = sheetStack.pop();
    if (s) hideLayer(s);
    if (topSheet()) showLayer(topSheet());
    if (topSheet() === $('insightSheet')) renderInsight();
    // Back on the menu: its target and backup lines may have changed in Settings.
    if (topSheet() === $('drawer')) { renderTargetSetting(); renderDataCard(); }
  }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
// Tools in the drawer stack on top of it; from anywhere else they open on their own.
const fromDrawer = () => topSheet() === $('drawer');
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

/* ---------- Drawer ---------- */

function openDrawer() {
  $('restoreConfirm').hidden = true;
  renderTargetSetting();
  renderDataCard();
  storageInfo();
  // A peek at the starred tags, in their own colours.
  $('tagsPreview').replaceChildren(...state.tags.filter((t) => t.pinned).slice(0, 5).map((t) => tagTile(t.name, 'row-ico mini', 16)));
  openSheet('drawer');
}
$('menuBtn').addEventListener('click', openDrawer);
document.querySelectorAll('.page-link').forEach((b) => b.addEventListener('click', () => goPage(b.dataset.page)));
$('bannerBackup').addEventListener('click', () => doBackup());
$('multiTimeToggle').addEventListener('change', (e) => { state.settings.multiTime = e.target.checked; save(); });

/* ---------- Log form: one or more items, saved as separate entries ---------- */

let editing = null; // entry being edited, or null
let form = null;     // { tod, items: [{ name, kcal (for one), qty, showQty, cat, tod, preset }], active, showAllTags }

function radioGroup(container, items, current, onPick) {
  container.replaceChildren(...items.map((it) => el('button', {
    type: 'button', role: 'radio', 'aria-checked': it.value === current ? 'true' : 'false',
    class: it.cls || '', onclick: () => onPick(it.value),
  }, it.label)));
}

const activeItem = () => form.items[form.active];
const multiTime = () => !!state.settings.multiTime && !editing;

function renderTod() {
  const cur = multiTime() ? activeItem().tod : form.tod;
  $('todLabel').textContent = multiTime() && form.items.length > 1 ? t('When · item {n}', { n: form.active + 1 }) : t('When');
  radioGroup($('todPills'), BUCKETS.map((b) => ({ value: b.name, label: [t(b.short), el('small', {}, b.hours)] })), cur, (v) => {
    if (multiTime()) activeItem().tod = v; else form.tod = v;
    renderTod();
  });
}

function renderCats() {
  const cur = activeItem().cat;
  const pinned = state.tags.filter((t) => t.pinned);
  const rest = state.tags.filter((t) => !t.pinned);
  // Keep a chosen "More" tag visible even when the list is folded.
  const shown = form.showAllTags ? state.tags : [...pinned, ...rest.filter((t) => t.name === cur)];
  const items = shown.map((t) => ({ value: t.name, label: [tagTile(t.name, 'ico-tint', 18), tagLabel(t.name)], cls: 'chip cat' }));
  radioGroup($('catChips'), items, cur, (v) => {
    activeItem().cat = v;
    $('logError').hidden = true;
    renderCats();
    renderItems(false);
  });
  const fold = icon('chevDown', 14);
  fold.classList.add('fold');
  if (form.showAllTags) fold.classList.add('open');
  if (rest.length) {
    $('catChips').append(el('button', { type: 'button', class: 'chip ghost-chip', onclick: () => { form.showAllTags = !form.showAllTags; renderCats(); } },
      form.showAllTags ? t('Less') : t('More ({n})', { n: rest.length }), fold));
  }
  $('catChips').append(el('button', { type: 'button', class: 'chip ghost-chip', onclick: () => openTagEditor(true) }, icon('plus', 16), t('New tag')));
}

function itemRow(it, i) {
  const active = i === form.active;
  const name = el('input', { class: 'field item-name', type: 'text', placeholder: i === 0 ? t('e.g. 2 eggs + toast') : t('Next item'), maxlength: '120', enterkeyhint: 'next', value: it.name, 'aria-label': t('Item {n} name', { n: i + 1 }) });
  const kcal = el('input', { class: 'field item-kcal', type: 'text', inputmode: 'numeric', pattern: '[0-9]*', placeholder: 'kcal', maxlength: '5', enterkeyhint: 'done', value: it.kcal, 'aria-label': t('Item {n} kcal', { n: i + 1 }) });
  name.addEventListener('focus', () => setActive(i));
  kcal.addEventListener('focus', () => setActive(i));
  name.addEventListener('input', () => { it.name = name.value; renderSuggestions(); });
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); kcal.focus(); } });
  kcal.addEventListener('input', () => {
    kcal.value = kcal.value.replace(/\D/g, '').slice(0, 5); it.kcal = kcal.value;
    const tot = kcal.closest('.item-wrap') && kcal.closest('.item-wrap').querySelector('.qty-total');
    if (tot && (it.qty || 1) > 1) tot.textContent = it.kcal !== '' ? t('{n} kcal total', { n: fmtInt(parseInt(it.kcal, 10) * it.qty) }) : t('kcal is for one');
  });
  kcal.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); kcal.blur(); } });
  const tile = it.cat ? tagTile(it.cat, 'row-ico small', 18) : el('span', { class: 'row-ico small empty-tile' }, icon('tag', 18));
  const kids = [
    el('button', { type: 'button', class: 'item-tag', 'aria-label': t('Item {n} tag: {tag}', { n: i + 1, tag: it.cat ? tagLabel(it.cat) : t('not set') }), onclick: () => setActive(i) }, tile),
    name, kcal,
  ];
  if (form.items.length > 1) {
    kids.push(el('button', { type: 'button', class: 'item-del', 'aria-label': t('Remove item {n}', { n: i + 1 }), onclick: () => removeItem(i) }, icon('close', 16)));
  }
  const row = el('div', { class: 'item' + (active ? ' active' : ''), 'data-i': String(i) }, ...kids);
  return el('div', { class: 'item-wrap' }, row, qtyLine(it, i));
}

// Quantity stays out of the way: a quiet "How many?" link under the item you're on.
// Once used (or above 1) it becomes a small stepper; the kcal field then means "for one".
function qtyLine(it, i) {
  const qty = it.qty || 1;
  if (qty === 1 && !it.showQty) {
    return el('button', { type: 'button', class: 'qty-link', hidden: i !== form.active ? '' : null,
      onclick: () => { it.showQty = true; setActive(i); renderItems(); } }, t('× How many?'));
  }
  const total = it.kcal !== '' ? parseInt(it.kcal, 10) * qty : null;
  const set = (n) => { it.qty = Math.max(1, Math.min(99, n)); renderItems(); };
  return el('div', { class: 'qty-line' },
    el('span', { class: 'qty-label' }, t('How many')),
    el('button', { type: 'button', class: 'qty-btn', 'aria-label': t('One less'), disabled: qty <= 1 ? '' : null, onclick: () => set(qty - 1) }, '−'),
    el('span', { class: 'qty-n tnum', 'aria-live': 'polite' }, String(qty)),
    el('button', { type: 'button', class: 'qty-btn', 'aria-label': t('One more'), onclick: () => set(qty + 1) }, '+'),
    el('span', { class: 'qty-total tnum' }, qty > 1 ? (total != null ? t('{n} kcal total', { n: fmtInt(total) }) : t('kcal is for one')) : ''));
}

function renderItems(focus = false) {
  const list = $('itemList');
  list.replaceChildren(...form.items.map(itemRow));
  const n = form.items.length;
  $('saveEntryBtn').textContent = editing ? (n > 1 ? t('Save + add {n}', { n: n - 1 }) : t('Save')) : n > 1 ? t('Add {n} entries', { n }) : t('Add Entry');
  $('presetToggle').checked = !!activeItem().preset;
  if (focus) list.querySelector(`.item[data-i="${form.active}"] .item-name`).focus();
}

function setActive(i) {
  if (form.active === i) return;
  form.active = i;
  list$().forEach((n) => {
    const on = Number(n.dataset.i) === i;
    n.classList.toggle('active', on);
    const link = n.parentElement.querySelector('.qty-link');
    if (link) link.hidden = !on;
  });
  $('presetToggle').checked = !!activeItem().preset;
  renderCats();
  renderTod();
  renderSuggestions();
}
const list$ = () => [...$('itemList').querySelectorAll('.item')];

function addItem() {
  const prev = activeItem();
  form.items.push({ name: '', kcal: '', qty: 1, cat: null, tod: prev.tod || form.tod, preset: false });
  form.active = form.items.length - 1;
  renderItems(true);
  renderCats(); renderTod(); renderSuggestions();
}
function removeItem(i) {
  form.items.splice(i, 1);
  form.active = Math.min(form.active, form.items.length - 1);
  renderItems();
  renderCats(); renderTod(); renderSuggestions();
}
$('addItemBtn').addEventListener('click', addItem);
$('presetToggle').addEventListener('change', (e) => { activeItem().preset = e.target.checked; });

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
      calories: newer ? Math.round(e.calories / qtyOf(e)) : prev.calories,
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
  const list = suggestions(activeItem().name || '');
  $('suggestions').replaceChildren(...list.map((s) => el('button', {
    type: 'button', class: 'chip' + (s.preset ? ' preset' : ''),
    onclick: () => {
      const it = activeItem();
      it.name = s.name;
      it.kcal = String(s.calories); // suggestions are always "for one";
      if (state.tags.some((t) => t.name === s.category)) it.cat = s.category;
      $('logError').hidden = true;
      renderItems(); renderCats(); renderSuggestions();
    },
  }, s.name, ' ', el('span', { class: 'tnum' }, fmtInt(s.calories)))));
  $('suggestions').scrollLeft = 0;
}

function openLog(entry = null) {
  editing = entry;
  const nowBucket = bucketForHour(new Date().getHours());
  form = {
    tod: entry ? entry.timeOfDay : nowBucket,
    items: [entry
      ? { name: entry.name, kcal: String(Math.round(entry.calories / qtyOf(entry))), qty: qtyOf(entry), cat: entry.category, tod: entry.timeOfDay, preset: state.presets.some((p) => norm(p.name) === norm(entry.name)) }
      : { name: '', kcal: '', qty: 1, cat: null, tod: nowBucket, preset: false }],
    active: 0,
    showAllTags: false,
  };
  $('logTitle').textContent = entry ? t('Edit entry') : t('Log · {day}', { day: daysBetween(selected, logicalToday()) === 0 ? t('Today') : fmtDay(selected, { month: 'short', day: 'numeric' }) });
  $('deleteEntryBtn').hidden = !entry;
  $('logError').hidden = true;
  renderTod(); renderItems(); renderCats(); renderSuggestions(); renderRepeat(); renderFavs();
  openSheet('logSheet');
  $('logForm').scrollTop = 0;
}

// Repeat: the day before, one chip per time of day. One tap copies that meal to this day.
function renderRepeat() {
  const box = $('repeatBox');
  const src = addDays(selected, -1);
  const list = editing ? [] : entriesFor(src);
  box.hidden = !list.length;
  if (!list.length) return;
  $('repeatLabel').textContent = selected === logicalToday() ? t('Repeat from yesterday')
    : t('Repeat from {day}', { day: fmtDay(src, { weekday: 'short', month: 'short', day: 'numeric' }) });
  $('repeatChips').replaceChildren(...BUCKETS.filter((b) => list.some((e) => e.timeOfDay === b.name)).map((b) => {
    const items = list.filter((e) => e.timeOfDay === b.name).sort((x, y) => x.createdAt - y.createdAt);
    const kcal = items.reduce((a, e) => a + e.calories, 0);
    const names = items.map((e) => e.name).join(', ');
    return el('button', { type: 'button', class: 'chip repeat-chip', 'aria-label': `${t(b.name)}: ${names}, ${fmtInt(kcal)} kcal`, onclick: () => repeatMeal(items) },
      icon('repeat', 16), el('span', { class: 'repeat-main' }, el('b', {}, t(b.name)), el('small', {}, names)), el('span', { class: 'tnum' }, fmtInt(kcal)));
  }));
}
function repeatMeal(items) {
  const now = Date.now();
  const copies = items.map((e, i) => {
    const c = { id: uid(), date: selected, timeOfDay: e.timeOfDay, name: e.name, category: e.category, calories: e.calories, createdAt: now + i };
    if (e.qty > 1) c.qty = e.qty;
    return c;
  });
  state.entries.push(...copies);
  save();
  closeSheet(true);
  render();
  const ids = copies.map((c) => c.id);
  renderFeed(ids);
  toast(t(ids.length === 1 ? 'Added 1 item' : 'Added {n} items', { n: ids.length }), t('Undo'), () => {
    state.entries = state.entries.filter((e) => !ids.includes(e.id));
    save(); render();
  });
}

function logError(msg, i) {
  const e = $('logError'); e.textContent = msg; e.hidden = false;
  if (i != null && i !== form.active) setActive(i);
}

$('logForm').addEventListener('submit', (e) => {
  e.preventDefault();
  // Drop completely empty extra rows instead of complaining about them.
  if (form.items.length > 1) {
    form.items = form.items.filter((it, i) => i === 0 || it.name.trim() || it.kcal !== '');
    form.active = Math.min(form.active, form.items.length - 1);
  }
  const many = form.items.length > 1;
  for (let i = 0; i < form.items.length; i++) {
    const it = form.items[i];
    const label = many ? t('Item {n}: ', { n: i + 1 }) : '';
    const say = (m) => { const x = t(m); logError(many ? label + x : cap(x), i); };
    if (!it.name.trim()) return say('add a name.');
    if (it.kcal === '') return say('add calories (0 is fine).');
    if (!it.cat) return say('pick a tag.');
  }
  const ids = [];
  const now = Date.now();
  const day = editing ? editing.date : selected;
  form.items.forEach((it, i) => {
    const name = it.name.trim().replace(/\s+/g, ' ');
    const each = parseInt(it.kcal, 10);
    const qty = Math.max(1, it.qty || 1);
    const calories = each * qty;
    const tod = multiTime() ? it.tod : form.tod;
    if (editing && i === 0) {
      // The edited entry keeps its id; extra rows added while editing become new entries that day.
      Object.assign(editing, { name, calories, category: it.cat, timeOfDay: tod });
      if (qty > 1) editing.qty = qty; else delete editing.qty;
      ids.push(editing.id);
    } else {
      const id = uid();
      ids.push(id);
      const entry = { id, date: day, timeOfDay: tod, name, category: it.cat, calories, createdAt: now + i };
      if (qty > 1) entry.qty = qty;
      state.entries.push(entry);
    }
    const pi = state.presets.findIndex((p) => norm(p.name) === norm(name));
    if (it.preset) {
      const p = { name, category: it.cat, calories: each };
      if (pi >= 0) state.presets[pi] = p; else state.presets.push(p);
    } else if (pi >= 0 && editing && i === 0) {
      state.presets.splice(pi, 1);
    }
  });
  const added = !editing || form.items.length > 1;
  const popTag = form.items[editing ? form.items.length - 1 : 0].cat;
  save();
  closeSheet(true);
  render();
  renderFeed(ids);
  if (added && window.CalBg) CalBg.pop(popTag);
  const row = document.querySelector(`.row[data-id="${ids[0]}"]`);
  if (row) row.scrollIntoView({ block: 'nearest' });
  if (state.entries.length === ids.length) askPersist();
});

$('deleteEntryBtn').addEventListener('click', () => { const id = editing && editing.id; closeSheet(true); if (id) deleteEntry(id); });

/* ---------- Delete with Undo ---------- */

function deleteEntry(id) {
  const i = state.entries.findIndex((e) => e.id === id);
  if (i < 0) return;
  const [removed] = state.entries.splice(i, 1);
  save();
  render();
  toast(t('Deleted “{name}”', { name: removed.name }), t('Undo'), () => {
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
let numDate = null;
function openNum(mode, date = selected) {
  numMode = mode;
  numDate = date;
  const i = $('numInput');
  const day = fmtDay(date, { month: 'short', day: 'numeric' });
  const ftin = mode === 'height' && state.settings.profile.units === 'ftin';
  if (mode === 'target' || mode === 't-eaten') {
    numMode = 't-eaten';
    $('numTitle').textContent = t('Daily target');
    $('numHint').textContent = t('How much you plan to eat in a day (kcal). Clear it to turn the target off.');
    i.inputMode = 'numeric';
    i.placeholder = '2000';
    i.value = state.settings.targets.eaten.manual ? String(state.settings.targets.eaten.manual) : '';
  } else if (mode === 't-burned') {
    $('numTitle').textContent = t('Burn target');
    $('numHint').textContent = t('How much you aim to burn in a day (kcal), as your tracker counts it. Clear it to turn it off.');
    i.inputMode = 'numeric';
    i.placeholder = '3000';
    i.value = state.settings.targets.burned.manual ? String(state.settings.targets.burned.manual) : '';
  } else if (mode === 't-net') {
    $('numTitle').textContent = t('Net target');
    $('numHint').textContent = t('The deficit you aim for each day: how many kcal under what you burn. 550 is about 0.5 kg a week. Clear it to turn it off.');
    i.inputMode = 'numeric';
    i.placeholder = '550';
    i.value = state.settings.targets.net.manual != null ? String(state.settings.targets.net.manual) : '';
  } else if (mode === 't-water') {
    $('numTitle').textContent = t('Water target');
    $('numHint').textContent = t('Glasses of water a day. Clear it to turn it off.');
    i.inputMode = 'numeric';
    i.placeholder = '8';
    i.value = state.settings.targets.water.manual ? String(state.settings.targets.water.manual) : '';
  } else if (mode === 'goal') {
    $('numTitle').textContent = t('Goal weight');
    $('numHint').textContent = t('The weight you’re aiming for (kg). Progress shows a range from 3 kg under it up to it.');
    i.inputMode = 'decimal';
    i.placeholder = '83';
    i.value = fmtNum1(goalHigh());
  } else if (mode === 'age') {
    $('numTitle').textContent = t('Age');
    $('numHint').textContent = t('Your age in years. Clear it to remove it.');
    i.inputMode = 'numeric';
    i.placeholder = '35';
    i.value = state.settings.profile.age != null ? String(state.settings.profile.age) : '';
  } else if (mode === 'height') {
    const cm = state.settings.profile.heightCm;
    $('numTitle').textContent = t('Height');
    $('numHint').textContent = ftin ? t('Your height in feet and inches. Clear it to remove it.') : t('Your height in centimetres, e.g. 178. It shows in metres.');
    i.inputMode = 'numeric';
    i.placeholder = '178';
    i.value = cm != null ? String(Math.round(cm)) : '';
    if (cm != null) { const inch = Math.round(cm / 2.54); $('numFt').value = String(Math.floor(inch / 12)); $('numIn').value = String(inch % 12); } else { $('numFt').value = ''; $('numIn').value = ''; }
  } else if (mode === 'burned') {
    $('numTitle').textContent = t('Burned · {day}', { day });
    $('numHint').textContent = t('The day’s total from your fitness tracker or watch, or your own estimate (kcal).');
    i.inputMode = 'numeric';
    i.placeholder = 'kcal';
    i.value = state.dailyBurned[date] != null ? String(state.dailyBurned[date]) : '';
  } else {
    $('numTitle').textContent = t('Weigh-in · {day}', { day });
    const last = lastWeight(date);
    $('numHint').textContent = (last && last.date !== date
      ? t('Last: {kg} kg on {date}. ', { kg: fmtKg(last.kg), date: fmtDay(last.date, { month: 'short', day: 'numeric' }) }) : '')
      + t('Goal {lo}–{hi} kg. One weigh-in per day, best in the morning.', { lo: goalLow(), hi: goalHigh() });
    i.inputMode = 'decimal';
    i.placeholder = last ? fmtKg(last.kg) : 'kg';
    i.value = state.weights[date] != null ? fmtKg(state.weights[date]) : '';
  }
  $('numError').hidden = true;
  i.hidden = ftin; $('numFtIn').hidden = !ftin;
  openSheet('numSheet', { stack: fromDrawer() || topSheet() === $('settingsSheet') });
  (ftin ? $('numFt') : i).focus();
}
$('targetRow').addEventListener('click', () => openNum('t-eaten'));
$('targetSetting').addEventListener('click', () => openSettings('paneTargets'));
function renderTargetSetting() {
  const v = targetOf('eaten');
  const dyn = state.settings.targets.eaten.mode === 'dynamic';
  $('targetSettingVal').textContent = v ? `${fmtInt(v)} kcal${dyn ? ` · ${t('auto')}` : ''}` : t('Off');
}
// After a number sheet closes: refresh whatever sits under it.
function afterNum() {
  render();
  if (!$('drawer').hidden) renderTargetSetting();
  if (!$('settingsSheet').hidden) renderSettings();
}
$('burnedBtn').addEventListener('click', () => openNum('burned'));
$('weightBtn').addEventListener('click', () => openNum('weight'));
$('nudgeUpdate').addEventListener('click', () => openNum('burned', addDays(logicalToday(), -1)));
$('nudgeDismiss').addEventListener('click', () => { state.settings.burnNudgeDone = addDays(logicalToday(), -1); save(); renderNudge(); });
$('burnNudgeToggle').addEventListener('change', (e) => { state.settings.burnNudge = e.target.checked; save(); renderNudge(); });
$('numForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const err = (m) => { $('numError').textContent = m; $('numError').hidden = false; };
  if (numMode === 'height' && state.settings.profile.units === 'ftin') {
    const fr = $('numFt').value.trim(); const ir = $('numIn').value.trim().replace(',', '.');
    if (fr === '' && ir === '') return clearNum();
    const ft = Number(fr || 0); const inch = Number(ir || 0);
    const cm = Math.round((ft * 12 + inch) * 2.54 * 10) / 10;
    if (!/^\d+$/.test(fr || '0') || !Number.isFinite(inch) || inch < 0 || inch >= 12 || cm < 100 || cm > 250) return err(t('Feet from 3 to 8, inches from 0 to 11, please.'));
    state.settings.profile.heightCm = cm;
    save(); closeSheet(); afterNum();
    return;
  }
  const raw = $('numInput').value.trim().replace(',', '.');
  if (raw === '') return clearNum();
  const n = Number(raw);
  if (numMode === 't-eaten' || numMode === 't-burned') {
    if (!/^\d+$/.test(raw) || n < 500 || n > 10000) return err(t('A whole number from 500 to 10,000, please.'));
    const x = state.settings.targets[numMode.slice(2)];
    x.manual = n; x.mode = 'manual';
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 't-net') {
    if (!/^\d+$/.test(raw) || n > 3000) return err(t('A whole number from 0 to 3,000, please.'));
    Object.assign(state.settings.targets.net, { manual: n, mode: 'manual' });
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 't-water') {
    if (!/^\d+$/.test(raw) || n < 1 || n > 40) return err(t('A whole number from 1 to 40, please.'));
    Object.assign(state.settings.targets.water, { manual: n, mode: 'manual' });
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 'age') {
    if (!/^\d+$/.test(raw) || n < 10 || n > 120) return err(t('A whole number from 10 to 120, please.'));
    state.settings.profile.age = n;
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 'height') {
    if (!Number.isFinite(n) || n < 100 || n > 250) return err(t('Height in cm from 100 to 250, e.g. 178.'));
    state.settings.profile.heightCm = Math.round(n * 10) / 10;
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 'goal') {
    if (!Number.isFinite(n) || n < 30 || n > 300) return err(t('Weight in kg, e.g. 84.6'));
    const g = state.settings.goal;
    g.weight = Math.round(n * 10) / 10;
    const now = currentWeight();
    if (now != null && !slotOk(Math.max(1, daysBetween(logicalToday(), g.by) / 7), now - g.weight)) {
      g.weeks = WEEK_SLOTS.find((w) => slotOk(w, now - g.weight)) || 52; g.by = addDays(logicalToday(), g.weeks * 7);
    }
    refreshDynamic(true, 'net');
    save(); closeSheet(); afterNum();
    return;
  }
  if (numMode === 'burned') {
    if (!/^\d+$/.test(raw) || n > 20000) return err(t('Whole number of kcal, please.'));
    state.dailyBurned[numDate] = n;
    if (numDate === addDays(logicalToday(), -1)) state.settings.burnNudgeDone = numDate;
  } else {
    if (!Number.isFinite(n) || n < 20 || n > 400) return err(t('Weight in kg, e.g. 84.6'));
    state.weights[numDate] = Math.round(n * 10) / 10;
  }
  save(); closeSheet(); render();
});
function clearNum() {
  if (numMode === 'goal') { closeSheet(); return; } // a goal weight can be changed, not removed
  if (numMode === 'age' || numMode === 'height') { state.settings.profile[numMode === 'age' ? 'age' : 'heightCm'] = null; save(); closeSheet(); afterNum(); return; }
  if (numMode.startsWith('t-')) Object.assign(state.settings.targets[numMode.slice(2)], { manual: null, mode: 'off' });
  else if (numMode === 'burned') delete state.dailyBurned[numDate]; else delete state.weights[numDate];
  save(); closeSheet(); afterNum();
}
$('numClear').addEventListener('click', clearNum);

/* ---------- Presets ---------- */

$('openPresets').addEventListener('click', () => { renderPresets(); openSheet('presetSheet', { stack: fromDrawer() }); });
function renderPresets() {
  const ul = $('presetList');
  ul.replaceChildren(...state.presets.map((p, i) => el('li', {},
    el('button', { type: 'button', class: 'pin' + (p.fav ? ' on' : ''), 'aria-pressed': p.fav ? 'true' : 'false',
      'aria-label': t(p.fav ? 'Unstar {name}' : 'Star {name}', { name: p.name }), onclick: () => {
        if (!p.fav && state.presets.filter((x) => x.fav).length >= MAX_FAVS) { toast(t('Up to {n} favourites. Unstar one first.', { n: MAX_FAVS })); return; }
        p.fav = !p.fav; if (!p.fav) delete p.fav; save(); renderPresets();
      } }, icon('star', 20)),
    el('span', { class: 'preset-name' }, p.name, el('br'), el('small', { class: 'muted' }, tagLabel(p.category))),
    el('span', { class: 'tnum' }, fmtInt(p.calories)),
    el('button', { type: 'button', class: 'row-del', 'aria-label': t('Remove preset {name}', { name: p.name }), onclick: () => {
      const [gone] = state.presets.splice(i, 1);
      save(); renderPresets();
      toast(t('Removed preset “{name}”', { name: gone.name }), t('Undo'), () => { state.presets.splice(i, 0, gone); save(); renderPresets(); });
    } }, icon('close', 18)))));
  if (!state.presets.length) ul.append(el('li', { class: 'muted' }, t('No presets.')));
}

// Favourites: up to 5 starred presets, as big buttons at the top of the log sheet. One tap fills the item.
const MAX_FAVS = 5;
function renderFavs() {
  const favs = editing ? [] : state.presets.filter((p) => p.fav).slice(0, MAX_FAVS);
  $('favBox').hidden = !favs.length;
  $('favChips').replaceChildren(...favs.map((p) => el('button', { type: 'button', class: 'fav-btn', onclick: () => {
    const it = activeItem();
    it.name = p.name; it.kcal = String(p.calories);
    if (state.tags.some((x) => x.name === p.category)) it.cat = p.category;
    $('logError').hidden = true;
    renderItems(); renderCats(); renderSuggestions();
  } }, tagTile(p.category, 'row-ico mini', 16), el('span', { class: 'fav-name' }, p.name), el('span', { class: 'tnum muted' }, fmtInt(p.calories)))));
}

/* ---------- Past days: burned + weight for many days at once ---------- */
let pastDays = 14;
function renderPast() {
  const today = logicalToday();
  const list = $('pastList');
  const rows = [];
  for (let i = 0; i < pastDays; i++) {
    const d = addDays(today, -i);
    const b = el('input', { class: 'field past-in', type: 'text', inputmode: 'numeric', placeholder: 'kcal', 'data-d': d, 'data-k': 'b',
      value: state.dailyBurned[d] != null ? String(state.dailyBurned[d]) : '', 'aria-label': `${t('Burned')} ${fmtLong(d)}` });
    const w = el('input', { class: 'field past-in', type: 'text', inputmode: 'decimal', placeholder: 'kg', 'data-d': d, 'data-k': 'w',
      value: state.weights[d] != null ? fmtKg(state.weights[d]) : '', 'aria-label': `${t('Weight')} ${fmtLong(d)}` });
    const label = i === 0 ? t('Today') : i === 1 ? t('Yesterday') : cap(fmtDay(d, { weekday: 'short', month: 'short', day: 'numeric' }));
    rows.push(el('div', { class: 'past-row' }, el('span', { class: 'past-day' }, label), b, w));
  }
  list.replaceChildren(...rows);
  $('pastError').hidden = true;
}
$('openPast').addEventListener('click', () => { pastDays = 14; renderPast(); openSheet('pastSheet', { stack: fromDrawer() }); $('pastForm').scrollTop = 0; });
$('pastMore').addEventListener('click', () => {
  // keep what was typed
  const typed = [...$('pastList').querySelectorAll('input')].map((i) => [i.dataset.d + i.dataset.k, i.value]);
  pastDays += 14; renderPast();
  const m = new Map(typed);
  $('pastList').querySelectorAll('input').forEach((i) => { if (m.has(i.dataset.d + i.dataset.k)) i.value = m.get(i.dataset.d + i.dataset.k); });
});
$('pastForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inputs = [...$('pastList').querySelectorAll('input')];
  let bad = null;
  const burned = {}; const weights = {};
  for (const i of inputs) {
    const raw = i.value.trim().replace(',', '.');
    i.classList.remove('bad');
    if (raw === '') continue;
    const n = Number(raw);
    const okv = i.dataset.k === 'b' ? /^\d+$/.test(raw) && n <= 20000 : Number.isFinite(n) && n >= 20 && n <= 400;
    if (!okv) { i.classList.add('bad'); bad = bad || i; continue; }
    if (i.dataset.k === 'b') burned[i.dataset.d] = n; else weights[i.dataset.d] = Math.round(n * 10) / 10;
  }
  if (bad) { $('pastError').textContent = t('Check the highlighted boxes: whole kcal, weight in kg.'); $('pastError').hidden = false; bad.focus(); return; }
  let changed = 0;
  for (const i of inputs) {
    const d = i.dataset.d;
    if (i.dataset.k === 'b') {
      const v = burned[d];
      if (v !== state.dailyBurned[d]) { changed++; if (v == null) delete state.dailyBurned[d]; else state.dailyBurned[d] = v; }
    } else {
      const v = weights[d];
      if (v !== state.weights[d]) { changed++; if (v == null) delete state.weights[d]; else state.weights[d] = v; }
    }
  }
  save(); closeSheet(); render();
  toast(changed ? t(changed === 1 ? 'Saved 1 change' : 'Saved {n} changes', { n: changed }) : t('Nothing changed'));
});

/* ---------- Tags sheet + new tag editor ---------- */

function renderTags() {
  const ul = $('tagList');
  ul.replaceChildren(...state.tags.map((tg, i) => el('li', {},
    tagTile(tg.name),
    el('span', { class: 'tag-name' }, tagLabel(tg.name), tg.custom ? el('small', {}, t('Custom')) : null),
    el('button', {
      type: 'button', class: 'pin' + (tg.pinned ? ' on' : ''), 'aria-pressed': tg.pinned ? 'true' : 'false',
      'aria-label': t(tg.pinned ? 'Unstar {name}' : 'Star {name}', { name: tagLabel(tg.name) }),
      onclick: () => { tg.pinned = !tg.pinned; save(); renderTags(); },
    }, icon('star', 20)),
    tg.custom ? el('button', {
      type: 'button', class: 'row-del', 'aria-label': t('Delete tag {name}', { name: tg.name }),
      onclick: () => {
        const [gone] = state.tags.splice(i, 1);
        save(); renderTags();
        toast(t('Deleted tag “{name}”', { name: gone.name }), t('Undo'), () => { state.tags.splice(i, 0, gone); save(); renderTags(); });
      },
    }, icon('close', 18)) : el('span', { class: 'row-del-spacer' }),
  )));
}
$('openTags').addEventListener('click', () => { renderTags(); openSheet('tagSheet', { stack: fromDrawer() }); });
$('newTagBtn').addEventListener('click', () => openTagEditor(true));

let tagDraft = null;
let tagFromLog = false;
function openTagEditor(stack) {
  tagFromLog = topSheet() === $('logSheet');
  tagDraft = { name: '', icon: 'utensils', color: TAG_COLORS[state.tags.length % TAG_COLORS.length] };
  $('tagName').value = '';
  $('tagError').hidden = true;
  renderTagEditor();
  openSheet('tagEditSheet', { stack });
}
function renderTagEditor() {
  const tile = $('tagPreviewTile');
  tile.style.setProperty('--tint', tagDraft.color);
  tile.replaceChildren(icon(tagDraft.icon, 24));
  radioGroup($('colorPick'), TAG_COLORS.map((c) => ({ value: c, label: el('span', { class: 'swatch', style: `background:${c}` }), cls: 'swatch-btn' })),
    tagDraft.color, (v) => { tagDraft.color = v; renderTagEditor(); });
  $('colorPick').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-label', t('Colour {n}', { n: i + 1 })));
  radioGroup($('iconPick'), TAG_ICONS.map((n) => ({ value: n, label: icon(n, 22), cls: 'icon-btn-pick' })),
    tagDraft.icon, (v) => { tagDraft.icon = v; renderTagEditor(); });
  $('iconPick').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-label', TAG_ICONS[i]));
  $('iconPick').style.setProperty('--tint', tagDraft.color);
}
$('tagForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('tagName').value.trim().replace(/\s+/g, ' ');
  const err = (m) => { $('tagError').textContent = m; $('tagError').hidden = false; };
  if (!name) return err(t('Give it a name.'));
  if (state.tags.some((t) => norm(t.name) === norm(name))) return err(t('That tag already exists.'));
  state.tags.push({ id: uid(), name, icon: tagDraft.icon, color: tagDraft.color, pinned: true, custom: true });
  save();
  closeSheet();
  if (tagFromLog && form) { activeItem().cat = name; renderCats(); renderItems(); }
  if (topSheet() === $('tagSheet')) renderTags();
  toast(t('Added tag “{name}”', { name }));
});

/* ---------- Progress page ---------- */

let progDays = 7;
const svgNS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}) {
  const n = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

function progressData(days) {
  const end = logicalToday();
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(end, -i);
    const items = entriesFor(date);
    const eaten = items.length ? items.reduce((s, e) => s + e.calories, 0) : null;
    const burned = state.dailyBurned[date] ?? null;
    out.push({ date, eaten, burned, net: eaten != null && burned != null ? eaten - burned : null, weight: state.weights[date] ?? null, water: state.water[date] || null });
  }
  return out;
}

function renderProgress() {
  const data = progressData(progDays);
  $('daySub').textContent = `${fmtDay(data[0].date, { month: 'short', day: 'numeric' })} – ${fmtDay(data[data.length - 1].date, { month: 'short', day: 'numeric' })}`;
  radioGroup($('progRange'), [7, 30, 90].map((d) => ({ value: d, label: t('{n} days', { n: d }) })), progDays, (v) => { progDays = v; renderProgress(); });

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : null);
  const eatenDays = data.filter((d) => d.eaten != null);
  const netDays = data.filter((d) => d.net != null);
  const w = data.filter((d) => d.weight != null);
  const aNet = avg(netDays.map((d) => d.net));
  const wChange = w.length > 1 ? w[w.length - 1].weight - w[0].weight : null;
  const sum = (arr) => arr.reduce((a, x) => a + x, 0);
  const burnDays = data.filter((d) => d.burned != null);
  const tile = (label, value, cls = '', sub = '', key = '') => el('div', { class: 'stat' },
    el('div', { class: 'label' }, key ? el('i', { class: 'key ' + key }) : null, label), el('div', { class: 'stat-val ' + cls }, value), el('div', { class: 'stat-sub' }, sub));
  const days = (n) => t(n === 1 ? '{n} day' : '{n} days', { n });
  const latest = lastWeight(logicalToday());
  const tNet = netDays.length ? sum(netDays.map((d) => d.net)) : null;
  // v9: four tiles (average a day as the big number, the total and the days counted underneath).
  const perDay = (x) => el('small', { class: 'per' }, ` ${t('/day')}`);
  const tile2 = (label, value, cls, subs, key, kind) => el('button', { type: 'button', class: 'stat stat-tap', 'data-stat': kind, onclick: () => openStat(kind) },
    el('span', { class: 'stat-chev', 'aria-hidden': 'true' }, icon('chevRight', 14)),
    el('div', { class: 'label' }, key ? el('i', { class: 'key ' + key }) : null, label),
    el('div', { class: 'stat-val ' + cls }, ...value), ...subs.map((x) => el('div', { class: 'stat-sub' }, x)));
  const wTxt = wChange != null ? `${wChange > 0 ? '+' : wChange < 0 ? '−' : ''}${fmtKg(Math.abs(wChange))} kg` : null;
  $('progStats').replaceChildren(
    tile2(t('Eaten'), eatenDays.length ? [fmtInt(avg(eatenDays.map((d) => d.eaten))), perDay()] : ['–'], eatenDays.length ? '' : 'muted',
      [t('{n} total', { n: fmtInt(sum(eatenDays.map((d) => d.eaten))) }), t('{n} of {d} days logged', { n: eatenDays.length, d: progDays })], 'key-eaten', 'eaten'),
    tile2(t('Burned'), burnDays.length ? [fmtInt(avg(burnDays.map((d) => d.burned))), perDay()] : ['–'], burnDays.length ? '' : 'muted',
      [t('{n} total', { n: fmtInt(sum(burnDays.map((d) => d.burned))) }), t('{x} with burn', { x: days(burnDays.length) })], 'key-burned', 'burned'),
    tile2(t('Net'), aNet != null ? [fmtSigned(aNet), perDay()] : ['–'], aNet != null ? netClass(aNet) : 'muted',
      [tNet != null ? t('{n} total', { n: fmtSigned(tNet) }) : t('needs burned'), t('{x} with both', { x: days(netDays.length) })], '', 'net'),
    tile2(t('Weight'), latest ? [`${fmtKg(latest.kg)} kg`] : ['–'], latest ? '' : 'muted',
      [latest ? t('weighed {date}', { date: fmtDay(latest.date, { month: 'short', day: 'numeric' }) }) : t('no weigh-in yet'),
        wTxt ? el('span', { class: wChange < 0 ? 'good' : wChange > 0 ? 'warn' : '' }, t('{x} in {d}', { x: wTxt, d: days(progDays) })) : t('no change yet')], '', 'weight'),
  );
  renderStreak();
  renderPlanCard();
  renderRangeTarget(data);
  renderGoal();
  renderAlcohol();

  drawEnergy(data);
  drawNet(data);
  drawWeight(data);
  drawWater(data);
  if (window.CalBg) CalBg.sync();
}

/* ---------- Streak ----------
   Days in a row with at least one entry. Today not logged yet doesn't break it until the day ends. */
function streakInfo() {
  const logged = new Set(state.entries.map((e) => e.date));
  const today = logicalToday();
  let d = logged.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (logged.has(d)) { n += 1; d = addDays(d, -1); }
  // best run ever
  const all = [...logged].sort();
  let best = 0; let run = 0; let prev = null;
  for (const x of all) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return { n, best, today: logged.has(today) };
}
const FLAME = '<path d="M12 22c-4.4 0-7.5-3-7.5-7.2 0-3.3 1.9-5.6 3.6-7.6.4.9 1 2.3 2.2 2.9C10.4 6.6 12 3.9 14.6 2c-.3 2.9.9 5 2.4 6.9 1.4 1.8 2.5 3.6 2.5 5.9C19.5 19 16.4 22 12 22z"/><path class="flame-core" d="M12 22c-2 0-3.4-1.4-3.4-3.3 0-1.8 1.3-3 2.4-4.3.3.7.8 1.3 1.5 1.5.1-1.4.8-2.7 1.9-3.6.1 1.4.7 2.4 1.3 3.3.5.8.9 1.6.9 2.7C16.6 20.6 14.4 22 12 22z"/>';
const ASHES = '<path d="M12 15.5c-1.6 0-2.7-1.1-2.7-2.6 0-1.4.9-2.3 1.8-3.3.2.5.5 1 1 1.2.1-1.1.7-2.1 1.5-2.8 0 1.1.5 1.9 1 2.6.4.6.7 1.2.7 2 0 1.6-1.4 2.9-3.3 2.9z"/><path class="ash" d="M3.5 21.5c1.8-2.6 4.8-3.6 8.5-3.6s6.7 1 8.5 3.6z"/><circle class="ash" cx="7" cy="16.5" r=".8"/><circle class="ash" cx="17.4" cy="16" r=".7"/><circle class="ash" cx="14.8" cy="17.3" r=".5"/>';
function renderStreak() {
  const { n, best, today } = streakInfo();
  const lit = n > 0;
  const art = el('span', { class: 'streak-art' + (lit ? ' lit' : ' out'), 'aria-hidden': 'true' });
  art.innerHTML = `<svg viewBox="0 0 24 24" width="52" height="52">${lit ? FLAME : ASHES}</svg>`;
  const title = lit ? t(n === 1 ? '1-day streak' : '{n}-day streak', { n }) : t('No streak');
  const sub = lit
    ? (today ? t('Logged today. See you tomorrow.') : t('Log something today to keep it going.'))
    : t('Log something today to light it.');
  $('streakCard').classList.toggle('out', !lit);
  $('streakCard').replaceChildren(art,
    el('div', { class: 'streak-text' },
      el('div', { class: 'streak-n' }, title),
      el('div', { class: 'streak-sub' }, sub)),
    el('div', { class: 'streak-best' }, el('div', { class: 'label' }, t('Best')), el('div', { class: 'tnum' }, days(best))));
  function days(x) { return t(x === 1 ? '{n} day' : '{n} days', { n: x }); }
}

// Shared frame: x positions per day, a tap/drag readout, recessive gridlines.
function chartFrame(host, data, h, yMin, yMax, ticks, fmtTick) {
  host.replaceChildren();
  const W = Math.max(260, host.clientWidth || 320);
  const padL = 40; const padR = 6; const padT = 8; const padB = 18;
  const s = svg('svg', { viewBox: `0 0 ${W} ${h}`, width: W, height: h, role: 'img' });
  const iw = W - padL - padR; const ih = h - padT - padB;
  const step = iw / data.length;
  const x = (i) => padL + step * i + step / 2;
  const y = (v) => padT + ih - ((v - yMin) / (yMax - yMin || 1)) * ih;
  for (const t of ticks) {
    s.append(svg('line', { x1: padL, x2: W - padR, y1: y(t), y2: y(t), class: 'grid' }));
    const tx = svg('text', { x: padL - 6, y: y(t) + 3.5, class: 'tick', 'text-anchor': 'end' });
    tx.textContent = fmtTick(t);
    s.append(tx);
  }
  // first / last date labels only
  const lab = (i, anchor) => {
    const t = svg('text', { x: x(i), y: h - 4, class: 'tick', 'text-anchor': anchor });
    t.textContent = fmtDay(data[i].date, { month: 'short', day: 'numeric' });
    s.append(t);
  };
  lab(0, 'start'); lab(data.length - 1, 'end');
  const cross = svg('line', { y1: padT, y2: padT + ih, class: 'cross', visibility: 'hidden' });
  s.append(cross);
  host.append(s);
  return { s, W, h, x, y, step, padL, padT, ih, cross };
}

function attachReadout(f, data, out, text) {
  const pick = (ev) => {
    const r = f.s.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * f.W;
    const i = Math.max(0, Math.min(data.length - 1, Math.floor((px - f.padL) / f.step)));
    f.cross.setAttribute('x1', f.x(i)); f.cross.setAttribute('x2', f.x(i));
    f.cross.setAttribute('visibility', 'visible');
    out.textContent = text(data[i]);
  };
  f.s.addEventListener('pointerdown', pick);
  f.s.addEventListener('pointermove', (ev) => { if (ev.buttons || ev.pointerType !== 'mouse') pick(ev); });
}

function niceMax(v) { const m = Math.pow(10, Math.floor(Math.log10(v || 1))); return Math.ceil(v / m) * m; }
const dayLabel = (d) => cap(fmtDay(d.date, { weekday: 'short', month: 'short', day: 'numeric' }));

function drawEnergy(data, host = $('chartEnergy'), out = $('readEnergy')) {
  const max = niceMax(Math.max(1000, ...data.map((d) => Math.max(d.eaten || 0, d.burned || 0))));
  const f = chartFrame(host, data, 150, 0, max, [0, max / 2, max], (t) => (t >= 1000 ? `${t / 1000}k` : t));
  const bw = Math.max(2, Math.min(14, f.step - 2));
  data.forEach((d, i) => {
    if (d.eaten == null) return;
    const top = f.y(d.eaten); const base = f.y(0);
    f.s.append(svg('rect', { x: f.x(i) - bw / 2, y: top, width: bw, height: Math.max(1, base - top), rx: Math.min(3, bw / 2), class: 'bar-eaten' }));
  });
  // Burned as a line (steps through days that have it)
  const pts = data.map((d, i) => (d.burned != null ? `${f.x(i)},${f.y(d.burned)}` : null));
  let seg = [];
  const flush = () => { if (seg.length > 1) f.s.append(svg('polyline', { points: seg.join(' '), class: 'line-burned' })); seg = []; };
  pts.forEach((p) => { if (p) seg.push(p); else flush(); });
  flush();
  data.forEach((d, i) => { if (d.burned != null && progDays <= 30) f.s.append(svg('circle', { cx: f.x(i), cy: f.y(d.burned), r: 3, class: 'dot-burned' })); });
  f.s.append(f.cross);
  out.textContent = t('Tap the chart for a day’s numbers.');
  attachReadout(f, data, out, (d) => t('{day}: eaten {e} · burned {b} kcal', { day: dayLabel(d), e: d.eaten != null ? fmtInt(d.eaten) : '–', b: d.burned != null ? fmtInt(d.burned) : '–' }));
}

function drawNet(data, host = $('chartNet'), out = $('readNet')) {
  const vals = data.map((d) => d.net).filter((v) => v != null);
  const lim = niceMax(Math.max(500, ...vals.map((v) => Math.abs(v))));
  const f = chartFrame(host, data, 130, -lim, lim, [-lim, 0, lim], (t) => (t === 0 ? '0' : `${t > 0 ? '+' : '−'}${Math.abs(t) >= 1000 ? `${Math.abs(t) / 1000}k` : Math.abs(t)}`));
  f.s.querySelectorAll('line.grid')[1].setAttribute('class', 'grid zero');
  const nT = targetOf('net');
  if (nT) f.s.append(svg('line', { x1: f.padL, x2: f.W - 6, y1: f.y(-nT), y2: f.y(-nT), class: 'target-line' }));
  const bw = Math.max(2, Math.min(14, f.step - 2));
  data.forEach((d, i) => {
    if (d.net == null) return;
    const y0 = f.y(0); const y1 = f.y(d.net);
    f.s.append(svg('rect', { x: f.x(i) - bw / 2, y: Math.min(y0, y1), width: bw, height: Math.max(1, Math.abs(y1 - y0)), rx: Math.min(3, bw / 2), class: 'bar-' + netClass(d.net) }));
  });
  f.s.append(f.cross);
  out.textContent = t(vals.length ? 'Below the line is a deficit.' : 'Add Burned on a few days to see your net.');
  attachReadout(f, data, out, (d) => t('{day}: net {n}', { day: dayLabel(d), n: d.net != null ? `${fmtSigned(d.net)} kcal` : t('not available') }));
}

function drawWeight(data, host = $('chartWeight'), out = $('readWeight')) {
  const pts = data.map((d, i) => ({ i, v: d.weight })).filter((p) => p.v != null);
  const all = [...pts.map((p) => p.v), goalLow(), goalHigh()];
  const lo = Math.floor(Math.min(...all) - 1); const hi = Math.ceil(Math.max(...all) + 1);
  const f = chartFrame(host, data, 140, lo, hi, [lo, Math.round((lo + hi) / 2), hi], (t) => `${t}`);
  // Goal band first, under the line
  f.s.insertBefore(svg('rect', { x: f.padL, y: f.y(goalHigh()), width: f.W - f.padL - 6, height: f.y(goalLow()) - f.y(goalHigh()), class: 'goal-band' }), f.s.firstChild);
  if (pts.length > 1) f.s.append(svg('polyline', { points: pts.map((p) => `${f.x(p.i)},${f.y(p.v)}`).join(' '), class: 'line-weight' }));
  // Smoothed trend on top: it moves slowly, so a salty dinner or a hot day doesn't swing it.
  const trend = weightTrend(data[0].date, data[data.length - 1].date);
  const tp = data.map((d, i) => (trend[d.date] != null ? `${f.x(i)},${f.y(trend[d.date])}` : null)).filter(Boolean);
  if (tp.length > 1) f.s.append(svg('polyline', { points: tp.join(' '), class: 'line-trend' }));
  pts.forEach((p) => f.s.append(svg('circle', { cx: f.x(p.i), cy: f.y(p.v), r: 3.5, class: 'dot-weight' })));
  f.s.append(f.cross);
  out.textContent = t(pts.length ? 'The bold line is your trend; dots are weigh-ins.' : 'Weigh in from the Today page to see a trend.');
  attachReadout(f, data, out, (d) => {
    const tr = trend[d.date] != null ? ` · ${t('trend {kg} kg', { kg: fmtKg(trend[d.date]) })}` : '';
    return `${dayLabel(d)}: ${d.weight != null ? `${fmtKg(d.weight)} kg` : t('no weigh-in')}${tr}`;
  });
}
window.addEventListener('resize', () => { if (page === 'progress') renderProgress(); });

// Weight trend: an exponential moving average of all weigh-ins (each new one pulls the trend 20% of
// the way toward it), carried across days without a weigh-in. Starts at the first weigh-in ever.
const TREND_PULL = 0.2;
function weightTrend(from, to) {
  const days = Object.keys(state.weights).sort();
  const out = {};
  if (!days.length) return out;
  let tr = null;
  for (let d = days[0]; d <= to; d = addDays(d, 1)) {
    const w = state.weights[d];
    if (w != null) tr = tr == null ? w : tr + TREND_PULL * (w - tr);
    if (d >= from && tr != null) out[d] = Math.round(tr * 100) / 100;
  }
  return out;
}

/* ---------- Goal date ----------
   From the last 4 weeks' average net (days with both food and burned) and the trend weight:
   about 7,700 kcal per kg. A rough guide, shown as a month and day, never as a promise. */
const KCAL_PER_KG = 7700;
function goalEstimate() {
  const today = logicalToday();
  const tr = weightTrend(today, today)[today];
  const latest = lastWeight(today);
  if (!latest) return { title: t('Weigh in to get an estimate.') };
  const now = tr != null ? tr : latest.kg;
  if (now <= goalHigh()) return { title: t('You’re in your goal range.'), good: true, sub: t('Trend weight {kg} kg.', { kg: fmtKg(now) }) };
  const net = [];
  for (let i = 1; i <= 28; i++) {
    const d = addDays(today, -i);
    const b = state.dailyBurned[d];
    const items = entriesFor(d);
    if (b != null && items.length) net.push(items.reduce((a, e) => a + e.calories, 0) - b);
  }
  const togo = now - goalHigh();
  const sub0 = t('{kg} kg to go', { kg: fmtKg(togo) });
  if (net.length < 5) return { title: t('Not enough data yet'), sub: `${sub0} · ${t('Add burned on at least 5 days to get an estimate.')}` };
  const avg = Math.round(net.reduce((a, x) => a + x, 0) / net.length);
  if (avg > -50) return { title: t('No steady deficit lately'), sub: `${sub0} · ${t('Last 4 weeks average net {n} kcal/day.', { n: fmtSigned(avg) })}` };
  const days = Math.ceil(togo / (-avg / KCAL_PER_KG));
  if (days > 730) return { title: t('More than 2 years away'), sub: `${sub0} · ${t('at {n} kcal/day', { n: fmtSigned(avg) })}` };
  const when = addDays(today, days);
  const opts = { month: 'short', day: 'numeric' };
  if (when.slice(0, 4) !== today.slice(0, 4)) opts.year = 'numeric';
  return { title: t('Around {date}', { date: fmtDay(when, opts) }), good: true,
    sub: `${sub0} · ${t('at your last 4 weeks’ average of {n} kcal/day', { n: fmtSigned(avg) })}` };
}
// Target over the chosen range: eaten vs daily target × logged days. Days with nothing logged
// don't count, or a forgotten day would look like 2,000 kcal of room you never had.
function renderRangeTarget(data) {
  const card = $('targetCard');
  const goal = targetOf('eaten');
  const bT = targetOf('burned'); const wT = targetOf('water'); const nT = targetOf('net');
  card.hidden = !goal && !bT && !wT && nT == null;
  if (card.hidden) return;
  const hits = [];
  if (nT != null) {
    const nd = data.filter((d) => d.net != null);
    hits.push(el('div', { class: 'hit-row' }, el('span', { class: 'label' }, el('i', { class: 'key key-good' }), t('Net target {n}', { n: nT ? `−${fmtInt(nT)}` : '0' })),
      el('span', { class: 'tnum' }, nd.length ? t('hit on {n} of {d} days', { n: nd.filter((d) => netHit(d.net, nT)).length, d: nd.length }) : t('needs burned'))));
  }
  if (bT) {
    const bd = data.filter((d) => d.burned != null);
    hits.push(el('div', { class: 'hit-row' }, el('span', { class: 'label' }, el('i', { class: 'key key-burned' }), t('Burn target {n}', { n: fmtInt(bT) })),
      el('span', { class: 'tnum' }, bd.length ? t('hit on {n} of {d} days', { n: bd.filter((d) => d.burned >= bT).length, d: bd.length }) : t('no burned yet'))));
  }
  if (wT) {
    const wd = data.filter((d) => d.water);
    hits.push(el('div', { class: 'hit-row' }, el('span', { class: 'label' }, el('i', { class: 'key key-water' }), t('Water target {n}', { n: wT })),
      el('span', { class: 'tnum' }, wd.length ? t('hit on {n} of {d} days', { n: wd.filter((d) => d.water >= wT).length, d: wd.length }) : t('no water yet'))));
  }
  if (!goal) { card.replaceChildren(el('div', { class: 'label' }, t('Targets')), ...hits); return; }
  const logged = data.filter((d) => d.eaten != null);
  const eaten = logged.reduce((a, d) => a + d.eaten, 0);
  const total = goal * logged.length;
  const pct = total ? Math.round((eaten / total) * 100) : 0;
  const over = eaten > total;
  const fill = el('div', { class: 'meter-fill ' + (over ? 'warn' : 'eaten'), style: `width:${Math.min(100, pct)}%` });
  card.replaceChildren(
    el('div', { class: 'target-head' },
      el('div', { class: 'label' }, el('i', { class: 'key key-eaten' }), (progDays === 7 ? t('Weekly goal') : t('{n}-day goal', { n: progDays }))),
      el('div', { class: 'target-pct tnum' + (over ? ' warn' : '') }, logged.length ? `${pct}%` : '–')),
    el('div', { class: 'meter big' }, fill),
    el('div', { class: 'stat-sub tnum' }, logged.length
      ? `${t('{e} of {total} kcal', { e: fmtInt(eaten), total: fmtInt(total) })} · ${t(over ? '{n} over' : '{n} under', { n: fmtInt(Math.abs(total - eaten)) })}`
      : t('No days logged in this range.')),
    el('div', { class: 'stat-sub' }, t('{d} logged days × {g} kcal. Days with nothing logged don’t count.', { d: logged.length, g: fmtInt(goal) })),
    ...hits);
}

function renderGoal() {
  const g = goalEstimate();
  $('goalCard').replaceChildren(
    el('span', { class: 'info-ico', style: '--tint:#34C46A' }, icon('star', 20)),
    el('div', { class: 'info-text' },
      el('div', { class: 'label' }, t('Goal {hi} kg', { hi: goalHigh() })),
      el('div', { class: 'info-main' + (g.good ? '' : ' muted-main') }, g.title),
      g.sub ? el('div', { class: 'stat-sub' }, g.sub) : null));
}

// Water: glasses per day over the range, with the total and the average on days with water logged.
function drawWater(data) {
  const host = $('chartWater');
  const days = data.filter((d) => d.water);
  const total = days.reduce((a, d) => a + d.water, 0);
  const avgW = days.length ? Math.round((total / days.length) * 10) / 10 : null;
  const glasses = (n) => t(n === 1 ? '1 glass' : '{n} glasses', { n: fmtNum1(n) });
  $('waterSummary').textContent = days.length ? `${glasses(total)} · ${t('{a} a day', { a: fmtNum1(avgW) })}` : '';
  const max = Math.ceil(Math.max(8, ...days.map((d) => d.water)) / 2) * 2;
  const f = chartFrame(host, data, 120, 0, max, [0, max / 2, max], (v) => String(v));
  const bw = Math.max(2, Math.min(14, f.step - 2));
  days.forEach((d) => {
    const i = data.indexOf(d);
    const top = f.y(d.water); const base = f.y(0);
    f.s.append(svg('rect', { x: f.x(i) - bw / 2, y: top, width: bw, height: Math.max(1, base - top), rx: Math.min(3, bw / 2), class: 'bar-water' }));
  });
  f.s.append(f.cross);
  $('readWater').textContent = days.length
    ? t('Average on the {n} of {d} days with water logged.', { n: days.length, d: data.length })
    : t('Tap +1 glass on Today to track water.');
  attachReadout(f, data, $('readWater'), (d) => `${dayLabel(d)}: ${d.water ? glasses(d.water) : t('none')}`);
}
// 2.5 -> "2.5", 3 -> "3" (numbers stay en-US, like fmtInt)
function fmtNum1(n) { return n.toLocaleString('en-US', { maximumFractionDigits: 1 }); }

/* ---------- Alcohol ----------
   Built-in drink tags that are alcohol (plus the old pre-v5c one). Custom tags are not counted. */
const ALCOHOL_TAGS = new Set(['Wine', 'Beer', 'Cocktails & spirits', 'Alcoholic Beverage']);
function alcoholIn(from, to) {
  const list = state.entries.filter((e) => e.date >= from && e.date <= to && ALCOHOL_TAGS.has(e.category));
  return { drinks: list.reduce((a, e) => a + qtyOf(e), 0), kcal: list.reduce((a, e) => a + e.calories, 0) };
}
function renderAlcohol() {
  const today = logicalToday();
  const week = alcoholIn(addDays(today, -6), today);
  const prev = alcoholIn(addDays(today, -13), addDays(today, -7));
  const range = alcoholIn(addDays(today, -(progDays - 1)), today);
  const perWeek = Math.round((range.drinks * 7 / progDays) * 10) / 10;
  const dr = (n) => t(n === 1 ? '1 drink' : '{n} drinks', { n });
  $('alcoholCard').replaceChildren(
    el('span', { class: 'info-ico', style: '--tint:#C25B7A' }, icon('wine', 20)),
    el('div', { class: 'info-text' },
      el('div', { class: 'label' }, t('Alcohol · last 7 days')),
      el('div', { class: 'info-main' + (week.drinks ? '' : ' muted-main') }, week.drinks ? `${dr(week.drinks)} · ${fmtInt(week.kcal)} kcal` : t('None')),
      el('div', { class: 'stat-sub' }, `${t('Week before: {x}', { x: prev.drinks ? `${dr(prev.drinks)} · ${fmtInt(prev.kcal)} kcal` : t('none') })} · ${t('{n} per week over {d} days', { n: String(perWeek), d: progDays })}`)));
}

/* ---------- Weekly check-in (Mondays) ----------
   Monday to Wednesday, Today shows last week (Mon–Sun) once, until sent or dismissed. */
function lastWeekRange() {
  const today = logicalToday();
  const dow = (dateOf(today).getDay() + 6) % 7; // Monday = 0
  const monday = addDays(today, -dow);
  return { monday, dow, from: addDays(monday, -7), to: addDays(monday, -1) };
}
function renderCheckin() {
  const card = $('checkin');
  const { monday, dow, from, to } = lastWeekRange();
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const logged = days.filter((d) => entriesFor(d).length);
  const show = dow <= 2 && logged.length > 0 && state.settings.checkinDone !== monday
    && page === 'today' && selected === logicalToday();
  card.hidden = !show;
  if (!show) return;
  $('checkinRange').textContent = `${fmtDay(from, { month: 'short', day: 'numeric' })} – ${fmtDay(to, { month: 'short', day: 'numeric' })}`;
  const nets = days.filter((d) => state.dailyBurned[d] != null && entriesFor(d).length)
    .map((d) => entriesFor(d).reduce((a, e) => a + e.calories, 0) - state.dailyBurned[d]);
  const avgNet = nets.length ? Math.round(nets.reduce((a, x) => a + x, 0) / nets.length) : null;
  const ws = days.filter((d) => state.weights[d] != null);
  const before = lastWeight(addDays(from, -1));
  const startW = before ? before.kg : ws.length ? state.weights[ws[0]] : null;
  const endW = ws.length ? state.weights[ws[ws.length - 1]] : null;
  const wch = startW != null && endW != null && (before || ws.length > 1) ? endW - startW : null;
  const alc = alcoholIn(from, to);
  const fig = (label, value, cls = '') => el('div', { class: 'cfig' }, el('div', { class: 'label' }, label), el('div', { class: 'cfig-val tnum ' + cls }, value));
  $('checkinStats').replaceChildren(
    fig(t('Logged'), `${logged.length}/7`),
    fig(t('Avg net'), avgNet != null ? fmtSigned(avgNet) : '–', avgNet != null ? netClass(avgNet) : 'muted'),
    fig(t('Weight'), wch != null ? `${wch > 0 ? '+' : wch < 0 ? '−' : ''}${fmtKg(Math.abs(wch))} kg` : '–', wch != null ? (wch < 0 ? 'good' : wch > 0 ? 'warn' : '') : 'muted'),
    fig(t('Alcohol'), String(alc.drinks)));
}
function checkinText() {
  const { from, to } = lastWeekRange();
  const { n } = streakInfo();
  return `WEEKLY CHECK-IN (Mon–Sun). Current logging streak: ${n} day${n === 1 ? '' : 's'}.\n`
    + `Please review my week: what went well, what to change, and one goal for this week.\n\n`
    + buildTxt(daysBetween(from, to) + 1, to);
}
$('checkinDismiss').addEventListener('click', () => { state.settings.checkinDone = lastWeekRange().monday; save(); renderCheckin(); });
$('checkinSend').addEventListener('click', async () => {
  const text = checkinText();
  const done = () => { state.settings.checkinDone = lastWeekRange().monday; markExported(); renderCheckin(); };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); done(); return; } catch (err) { if (err && err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); done(); toast(t('Copied. Paste it into Gemini.')); } catch (_) { toast(t('Copy blocked. Use .txt file instead.')); }
});

/* ---------- Search past entries ---------- */
function renderSearch() {
  const q = norm($('searchInput').value || '');
  const ul = $('searchList');
  if (!q) { $('searchInfo').textContent = t('Type a food or drink to see every time you logged it.'); ul.replaceChildren(); return; }
  const hits = state.entries.filter((e) => norm(e.name).includes(q) || norm(tagLabel(e.category)).includes(q) || norm(e.category).includes(q))
    .sort((a, b) => (b.date.localeCompare(a.date)) || b.createdAt - a.createdAt);
  if (!hits.length) { $('searchInfo').textContent = t('Nothing found.'); ul.replaceChildren(); return; }
  const avg = Math.round(hits.reduce((a, e) => a + e.calories / qtyOf(e), 0) / hits.length);
  $('searchInfo').textContent = t(hits.length === 1 ? 'Logged once · {a} kcal' : '{n} times · {a} kcal each on average', { n: hits.length, a: fmtInt(avg) });
  const thisYear = logicalToday().slice(0, 4);
  ul.replaceChildren(...hits.slice(0, 200).map((e) => {
    const opts = { weekday: 'short', month: 'short', day: 'numeric' };
    if (e.date.slice(0, 4) !== thisYear) opts.year = 'numeric';
    return el('li', {}, el('button', { type: 'button', class: 'search-row', onclick: () => {
      closeSheet(true);
      if (page !== 'today') goPage('today');
      selected = e.date; render(); renderFeed([e.id]);
      const row = document.querySelector(`.row[data-id="${e.id}"]`);
      if (row) row.scrollIntoView({ block: 'center' });
    } },
      tagTile(e.category, 'row-ico small', 18),
      el('span', { class: 'row-text' },
        el('span', { class: 'row-name' }, e.name, qtyOf(e) > 1 ? el('span', { class: 'qty-badge tnum' }, `× ${qtyOf(e)}`) : null),
        el('span', { class: 'row-cat' }, `${cap(fmtDay(e.date, opts))} · ${t(e.timeOfDay)}`)),
      el('span', { class: 'row-kcal' }, fmtInt(e.calories))));
  }));
}
$('openSearch').addEventListener('click', () => {
  $('searchInput').value = '';
  renderSearch();
  openSheet('searchSheet', { stack: fromDrawer() });
  setTimeout(() => $('searchInput').focus(), 50);
});
$('searchInput').addEventListener('input', renderSearch);
$('searchInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });

/* ---------- Appearance ---------- */

function resolvedTheme() {
  const pref = state.settings.theme || 'system';
  if (pref !== 'system') return pref;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
function applyTheme() {
  const t = resolvedTheme();
  document.documentElement.setAttribute('data-theme', t);
  $('themeColor').setAttribute('content', t === 'dark' ? '#000000' : '#F6F4F0');
  $('statusBarStyle').setAttribute('content', t === 'dark' ? 'black' : 'default');
  if (page === 'progress') renderProgress();
}
function renderBgSeg() {
  radioGroup($('bgSeg'), [['moving', 'Moving'], ['still', 'Still'], ['off', 'Off']].map(([v, l]) => ({ value: v, label: t(l) })),
    state.settings.bg, (v) => { state.settings.bg = v; save(); renderBgSeg(); if (window.CalBg) CalBg.apply(); });
  // v10b: the style, under the mode (hidden while the background is off).
  radioGroup($('bgStyleSeg'), [['waves', 'Waves'], ['mist', 'Mist'], ['sand', 'Sand']].map(([v, l]) => ({ value: v, label: t(l) })),
    state.settings.bgStyle, (v) => { state.settings.bgStyle = v; state.settings.bgStylePicked = true; save(); renderBgSeg(); if (window.CalBg) CalBg.apply(); });
  $('bgStyleSeg').hidden = state.settings.bg === 'off';
}
function renderThemeSeg() {
  radioGroup($('themeSeg'), [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => ({ value: v, label: t(l) })),
    state.settings.theme || 'system', (v) => {
      const before = resolvedTheme();
      state.settings.theme = v; save(); applyTheme(); renderThemeSeg();
      if (isStandalone() && before !== resolvedTheme()) toast(t('Reopen CalPal to update the status bar too.'));
    });
}
// Language: the whole page is rebuilt in the new language, so a reload is the simplest and safest switch.
function renderLangSeg() {
  radioGroup($('langSeg'), LANGS.map((l) => ({ value: l.code, label: l.label })), state.settings.lang || 'en', (v) => {
    if (v === (state.settings.lang || 'en')) return;
    state.settings.lang = v; save();
    location.reload();
  });
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if ((state.settings.theme || 'system') === 'system') applyTheme(); });

/* ---------- iOS short-viewport fix ----------
   iOS 26 home-screen apps with a see-through status bar get a page that is short by the
   status-bar height and parked at the top, leaving a strip at the bottom (WebKit bug 301994).
   Main fix: the status bar is opaque now (see index.html), which avoids the bug once iOS has
   re-read it. Fallback, only while the bug is still showing: measure how far fixed layers
   stop short of the screen and stretch the app down by exactly that much. */

function isStandalone() { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; }
function viewportInfo() {
  const cs = getComputedStyle($('safeProbe'));
  const top = Math.round(parseFloat(cs.paddingTop) || 0);
  const bottom = Math.round(parseFloat(cs.paddingBottom) || 0);
  const portrait = window.innerHeight > window.innerWidth;
  const scr = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
  // A fixed top:0/bottom:0 box shows where fixed layers really end; innerHeight can disagree.
  const fixedH = Math.round($('vpProbe').getBoundingClientRect().height) || window.innerHeight;
  const view = Math.min(window.innerHeight, fixedH);
  const gap = scr - view;
  // The bug's signature: see-through status bar (safe top > 0) and the page short by that same amount.
  const short = isStandalone() && portrait && top > 0 && gap > 0 && Math.abs(gap - top) <= 4;
  return { screen: scr, view, top, bottom, gap, short };
}
function fixViewport() {
  const vp = viewportInfo();
  const root = document.documentElement;
  root.classList.toggle('short-vp', vp.short);
  root.style.setProperty('--vp-gap', vp.short ? vp.gap + 'px' : '0px');
  root.classList.toggle('standalone', isStandalone());
}
window.addEventListener('resize', fixViewport);
window.addEventListener('pageshow', fixViewport);
document.addEventListener('visibilitychange', () => { if (!document.hidden) fixViewport(); });
setTimeout(fixViewport, 500);
window.addEventListener('orientationchange', fixViewport);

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
  const [, mm, dd] = stamp.split('-');
  const mon = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][Number(mm) - 1];
  const ok = await deliverFile(`CalPal_${mon}_${dd}.json`, JSON.stringify(state, null, 1), 'application/json');
  if (!ok) state.meta.lastBackupAt = prev;
  save(); render();
  if (ok) toast(t('Backup saved'));
  if (topSheet() === $('drawer')) storageInfo();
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
    $('restoreText').textContent = t('Replace everything on this phone with {n} entries{span}? Your current {m} entries will be gone.', { n: data.entries.length, span, m: state.entries.length });
    hideToast(); // a toast must never sit over the confirm buttons
    $('restoreConfirm').hidden = false;
  } catch (err) {
    toast(t('Can’t restore: {msg}', { msg: err.message }));
  }
});
$('restoreCancel').addEventListener('click', () => { pendingRestore = null; $('restoreConfirm').hidden = true; });
$('restoreGo').addEventListener('click', () => {
  if (!pendingRestore) return;
  // Safety copy first: if the backup was the wrong one, Undo (or the copy kept in storage) brings this back.
  const before = JSON.stringify(state);
  try { localStorage.setItem(`${STORE_KEY}-before-restore`, before); } catch (_) { /* full: Undo below still works this session */ }
  state = pendingRestore;
  state.meta.lastBackupAt = Date.now(); // it just came from a backup file
  pendingRestore = null;
  save();
  closeSheet(true);
  selected = logicalToday();
  render();
  toast(t('Restored {n} entries', { n: state.entries.length }), t('Undo'), () => {
    state = migrate(JSON.parse(before));
    save(); selected = logicalToday(); render();
    toast(t('Back to your data from before the restore.'));
  });
});

/* ---------- Export ---------- */

let rangeDays = 7;
function rangeDates(days, end = logicalToday()) {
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

function buildDays(days, end) {
  return rangeDates(days, end).filter(hasData).map((date) => {
    const items = entriesFor(date).sort((a, b) =>
      BUCKETS.findIndex((x) => x.name === a.timeOfDay) - BUCKETS.findIndex((x) => x.name === b.timeOfDay) || a.createdAt - b.createdAt);
    const eaten = items.reduce((s, e) => s + e.calories, 0);
    const burned = state.dailyBurned[date];
    return { date, items, eaten, burned, net: burned != null ? eaten - burned : null, weight: state.weights[date], water: state.water[date] || 0 };
  });
}

function buildTxt(days, end) {
  const list = buildDays(days, end);
  const dates = rangeDates(days, end);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const title = first === last ? fmtLongEn(last) : `${fmtLongEn(first)} – ${fmtLongEn(last)}`;
  const lines = [`CALORIE & ENERGY LOG (${title})`, `Goal weight: ${goalLow()}–${goalHigh()} kg. Days run midnight to midnight (Late Night = 12–4 AM, the start of the day).`];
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
        ? `Weight: ${fmtKg(a.weight)} kg (${fmtDayEn(a.date, { month: 'short', day: 'numeric' })}) → ${fmtKg(b.weight)} kg (${fmtDayEn(b.date, { month: 'short', day: 'numeric' })}), change ${b.weight - a.weight >= 0 ? '+' : ''}${fmtKg(b.weight - a.weight)} kg`
        : `Weight: ${fmtKg(a.weight)} kg (${fmtDayEn(a.date, { month: 'short', day: 'numeric' })})`);
    }
  }
  for (const d of list) {
    lines.push('');
    if (dates.length > 1) lines.push(`== ${fmtDayEn(d.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} ==`);
    const s = [`Eaten ${fmtInt(d.eaten)} kcal`];
    s.push(d.burned != null ? `Burned ${fmtInt(d.burned)} kcal` : 'Burned: not entered');
    if (d.net != null) s.push(`Net: ${fmtSignedAscii(d.net)} kcal`);
    if (d.weight != null) s.push(`Weight ${fmtKg(d.weight)} kg`);
    if (d.water) s.push(`Water ${d.water} glass${d.water === 1 ? '' : 'es'}`);
    lines.push(`Summary: ${s.join(' | ')}`);
    for (const e of d.items) lines.push(`- [${e.timeOfDay}] ${nameWithQty(e)} | ${e.category} | ${fmtInt(e.calories)} kcal`);
  }
  return lines.join('\n') + '\n';
}

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function buildCsv(days) {
  // WaterGlasses (v8) is added at the end so the older columns keep their places.
  const rows = [['Date', 'TimeOfDay', 'ItemName', 'Category', 'CaloriesEaten', 'DailyBurnedTotal', 'WeightKg', 'WaterGlasses']];
  for (const d of buildDays(days)) {
    const w = d.weight != null ? fmtKg(d.weight) : '';
    const wg = d.water || '';
    if (!d.items.length) rows.push([d.date, '', '', '', '', d.burned ?? '', w, wg]);
    for (const e of d.items) rows.push([d.date, e.timeOfDay, nameWithQty(e), e.category, e.calories, d.burned ?? '', w, wg]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

let showMore = false;
function renderExport() {
  const pickRange = (v) => { rangeDays = v; renderExport(); };
  const isMore = RANGES.some((r) => r.more && r.days === rangeDays);
  const rl = (r) => (r.days === 0 ? t('All time') : r.days === 1 ? t('Today') : /\d+d$/.test(r.label) ? r.label : t('{n} days', { n: r.days }));
  const main = RANGES.filter((r) => !r.more).map((r) => ({ value: r.days, label: rl(r) }));
  const fold = icon('chevDown', 14);
  fold.classList.add('fold');
  if (showMore || isMore) fold.classList.add('open');
  main.push({ value: 'more', label: [isMore ? (rangeDays === 0 ? t('All') : `${rangeDays}d`) : t('More'), fold] });
  radioGroup($('rangeChips'), main, isMore ? 'more' : rangeDays, (v) => {
    if (v === 'more') { showMore = !showMore; renderExport(); } else { showMore = false; pickRange(v); }
  });
  $('rangeMore').hidden = !(showMore || isMore);
  radioGroup($('rangeMore'), RANGES.filter((r) => r.more).map((r) => ({ value: r.days, label: rl(r), cls: 'chip' })), rangeDays, pickRange);
  const list = buildDays(rangeDays);
  const n = list.reduce((s, d) => s + d.items.length, 0);
  $('exportInfo').textContent = list.length ? t(list.length > 1 ? '{n} days with data · {m} entries' : '{n} day with data · {m} entries', { n: list.length, m: n }) : t('No data in this range.');
  $('exportPreview').textContent = buildTxt(rangeDays);
}
function openExport() { showMore = false; renderExport(); openSheet('exportSheet', { stack: fromDrawer() }); $('exportPreview').scrollTop = 0; }
$('openExport').addEventListener('click', openExport);
$('streakBtn').addEventListener('click', () => { if (page !== 'progress') goPage('progress'); $('progressPage').scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); });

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
    toast(t('Copied. Paste it into Gemini.'));
  } catch (_) {
    toast(t('Copy blocked. Use .txt file instead.'));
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

/* ---------- Dates: picker + rollover at midnight ---------- */

$('datePicker').addEventListener('change', (e) => selectDate(e.target.value));
$('logBtn').addEventListener('click', () => openLog());

// Night: from 9 PM to 6 AM the coloured bars and dots are a little dimmer (dark theme only),
// easier on the eyes in bed. Checked with the same timer as the date.
const isNight = () => { const h = new Date().getHours(); return h >= 21 || h < 6; };
function applyNight() { document.documentElement.classList.toggle('night', isNight()); }
applyNight();
function checkRollover() {
  applyNight();
  const t = logicalToday();
  if (t !== shownToday) {
    if (selected === shownToday) selected = t; // follow "today" across midnight
    shownToday = t;
    refreshDynamic(); // a new day may bring a monthly dynamic-target update
    render();
  }
}
// Switch right at 00:00 while the app is open, and check again whenever it comes back to the screen
// (iOS pauses timers in the background, so the timer alone is not enough).
let midnightT = null;
function armMidnight() {
  clearTimeout(midnightT);
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  midnightT = setTimeout(() => { checkRollover(); armMidnight(); }, Math.min(next - now, 3600000));
}
armMidnight();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkRollover(); armMidnight(); swUpdate(); } });
window.addEventListener('pageshow', (e) => {
  // Coming back from the About page (Safari's back-forward cache): re-read storage, in case
  // "Delete all my data" ran there, so the old copy in memory is never saved back.
  if (e.persisted) { state = load(); closeSheet(true); render(); }
  checkRollover(); armMidnight();
});
window.addEventListener('focus', checkRollover);
setInterval(checkRollover, 30000);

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

/* ---------- v9: targets (eaten, burned, water), goal, plan ----------
   Each target is Off, Manual (a number you type) or Dynamic: worked out from your own last days
   (up to 90; fewer if you're new), refreshed by itself once a month or with the refresh button.
   The plan behind it: burn what you usually burn, eat that minus the deficit your pace needs
   (pace kg a week × 7,700 kcal ÷ 7). Eating never goes under 1,200; then the burn goes up instead.
   All local, all from your numbers. A rough guide, not medical advice. */
const TARGET_KEYS = ['eaten', 'burned', 'water', 'net'];
const PLAN_MILESTONES = [7, 30, 90, 180, 365];
const EAT_FLOOR = 1200;
const DYN_MAX_DAYS = 90;
const DYN_EVERY_MS = 30 * 86400000;
const round50 = (n) => Math.round(n / 50) * 50;

// Net target text: a deficit of 550 shows as "−550 kcal", a deficit of 0 as "0 kcal (maintenance)".
function netTargetText(v) { return v ? `−${fmtInt(v)} kcal` : t('0 kcal (maintenance)'); }
const netHit = (net, def) => net <= -def;
function targetOf(k) {
  const x = state.settings.targets[k];
  return x.mode === 'manual' ? x.manual : x.mode === 'dynamic' ? x.dyn : null;
}

// Averages over the last `days` complete days (today is still going), each from the days that have it.
function recentAverages(days) {
  const today = logicalToday();
  const eat = []; const burn = []; const water = [];
  const byDate = new Map();
  for (const e of state.entries) byDate.set(e.date, (byDate.get(e.date) || 0) + e.calories);
  for (let i = 1; i <= days; i++) {
    const d = addDays(today, -i);
    if (byDate.has(d)) eat.push(byDate.get(d));
    if (state.dailyBurned[d] != null) burn.push(state.dailyBurned[d]);
    if (state.water[d]) water.push(state.water[d]);
  }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return { days, eat: avg(eat), burn: avg(burn), water: avg(water), nEat: eat.length, nBurn: burn.length, nWater: water.length };
}

// Days from the first thing you ever logged up to yesterday.
function dataSpan() {
  let first = null;
  const see = (d) => { if (!first || d < first) first = d; };
  state.entries.forEach((e) => see(e.date));
  Object.keys(state.dailyBurned).forEach(see);
  Object.keys(state.water).forEach(see);
  return first ? Math.max(0, daysBetween(first, logicalToday())) : 0;
}
const loggedDays = () => new Set(state.entries.map((e) => e.date)).size;

function currentWeight() {
  const today = logicalToday();
  const tr = weightTrend(today, today)[today];
  const last = lastWeight(today);
  return tr != null ? tr : last ? last.kg : null;
}

// v10: the pace comes from the goal date: what's left to lose over the weeks left, never more
// than 1 kg a week. Before the first weigh-in it's 0.5 kg a week.
function weeksLeft() { return Math.max(1, daysBetween(logicalToday(), state.settings.goal.by) / 7); }
function goalPace() {
  const now = currentWeight();
  if (now == null) return FALLBACK_PACE;
  const toLose = now - state.settings.goal.weight;
  if (toLose <= 0) return 0;
  return Math.min(MAX_PACE, toLose / weeksLeft());
}
const fmtPace = (p) => (Math.round(p * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
const slotOk = (w, toLose) => toLose == null || toLose <= 0 || toLose / w <= MAX_PACE + 1e-9;

function planFrom(av) {
  if (av.burn == null && av.eat == null) return null;
  const { weight } = state.settings.goal;
  const pace = goalPace();
  const now = currentWeight();
  const toLose = now != null ? Math.round((now - weight) * 10) / 10 : null;
  const deficit = toLose != null && toLose <= 0 ? 0 : round50((pace * KCAL_PER_KG) / 7);
  let burn = av.burn != null ? round50(av.burn) : null;
  let eat = round50((burn != null ? burn : av.eat) - deficit);
  let raised = false;
  if (eat < EAT_FLOOR) { eat = EAT_FLOOR; if (burn != null) { burn = round50(EAT_FLOOR + deficit); raised = true; } }
  return { eat, burn, deficit, toLose, raised, av, pace };
}

// v9d: the Net target is a daily deficit. Dynamic = what your goal date needs (pace × 7,700 / 7, to
// the nearest 50), or 0 (stay at maintenance) once you're at your goal weight.
function netDeficitFromGoal() {
  return round50((goalPace() * KCAL_PER_KG) / 7);
}
function dynamicValue(k, span) {
  if (k === 'net') return netDeficitFromGoal();
  if (span < 1) return null;
  const av = recentAverages(span);
  if (k === 'water') return av.nWater >= 3 ? Math.max(1, Math.ceil(av.water)) : null;
  if ((k === 'burned' ? av.nBurn : Math.max(av.nEat, av.nBurn)) < 3) return null;
  const p = planFrom(av);
  if (!p) return null;
  return k === 'eaten' ? p.eat : p.burn;
}

// Recalculate dynamic targets: when asked (refresh button), or by themselves once a month.
function refreshDynamic(force = false, only = null) {
  const span = Math.min(DYN_MAX_DAYS, dataSpan());
  let changed = false;
  for (const k of TARGET_KEYS) {
    if (only && k !== only) continue;
    const x = state.settings.targets[k];
    if (x.mode !== 'dynamic') continue;
    if (!force && x.dyn != null && x.dynAt && Date.now() - x.dynAt < DYN_EVERY_MS) continue;
    const v = dynamicValue(k, span);
    if (v == null && !force) continue;
    x.dyn = v; x.dynAt = v == null ? 0 : Date.now(); x.dynDays = span; changed = true;
  }
  if (changed) save();
  return span;
}

/* ---------- Plan card (Today at each milestone, and always on Progress) ---------- */
function planView(windowDays, label, actions) {
  const p = planFrom(recentAverages(windowDays));
  if (!p || (p.av.nEat < 3 && p.av.nBurn < 3)) return null;
  const { weight } = state.settings.goal;
  const did = p.av.burn != null && p.av.eat != null
    ? t('Last {n} days: you ate {e} and burned {b} a day on average.', { n: windowDays, e: fmtInt(p.av.eat), b: fmtInt(p.av.burn) })
    : p.av.eat != null ? t('Last {n} days: you ate {e} a day on average.', { n: windowDays, e: fmtInt(p.av.eat) })
      : t('Last {n} days: you burned {b} a day on average.', { n: windowDays, b: fmtInt(p.av.burn) });
  const why = p.toLose == null ? t('Weigh in to aim this at your goal weight.')
    : p.toLose <= 0 ? t('You’re at your goal weight: eat about what you burn.')
      : t('To lose {p} kg a week toward {g} kg: about {d} kcal a day under what you burn.', { p: fmtPace(p.pace), g: fmtNum1(weight), d: fmtInt(p.deficit) });
  return [
    el('div', { class: 'plan-head' }, el('span', { class: 'info-ico', style: '--tint:#3D8FD6' }, icon('target', 20)),
      el('div', { class: 'info-text' }, el('div', { class: 'label' }, label),
        el('div', { class: 'info-main' }, p.burn != null ? t('Eat up to {e} · burn {b}', { e: fmtInt(p.eat), b: fmtInt(p.burn) }) : t('Eat up to {e} a day', { e: fmtInt(p.eat) })))),
    el('div', { class: 'stat-sub' }, did),
    el('div', { class: 'stat-sub' }, why),
    p.raised ? el('div', { class: 'stat-sub' }, t('Eating stays at {f} or more, so the plan asks you to burn more instead.', { f: fmtInt(EAT_FLOOR) })) : null,
    el('div', { class: 'stat-sub muted-note' }, t('A rough guide from your own numbers, not medical advice.')),
    actions(p),
  ].filter(Boolean);
}
function usePlan(p, milestone) {
  const T = state.settings.targets;
  Object.assign(T.eaten, { mode: 'manual', manual: p.eat });
  if (p.burn != null) Object.assign(T.burned, { mode: 'manual', manual: p.burn });
  if (milestone) state.settings.planSeen = milestone;
  save(); render();
  toast(p.burn != null ? t('Targets set: eat up to {e}, burn {b}.', { e: fmtInt(p.eat), b: fmtInt(p.burn) }) : t('Target set: eat up to {e}.', { e: fmtInt(p.eat) }));
}
const planInUse = (p) => targetOf('eaten') === p.eat && (p.burn == null || targetOf('burned') === p.burn);
function milestoneNow() {
  const n = loggedDays();
  return PLAN_MILESTONES.filter((m) => n >= m).pop() || 0;
}
function renderPlanToday() {
  const card = $('planToday');
  const m = milestoneNow();
  const show = m > (state.settings.planSeen || 0) && page === 'today' && selected === logicalToday();
  const view = show ? planView(Math.min(m, DYN_MAX_DAYS), t('Your plan · after {n} days', { n: m }), (p) => el('div', { class: 'plan-actions' },
    el('button', { type: 'button', class: 'ghost', onclick: () => { state.settings.planSeen = m; save(); renderPlanToday(); } }, t('Not now')),
    el('button', { type: 'button', class: 'primary small-btn', onclick: () => usePlan(p, m) }, t('Use as targets')))) : null;
  card.hidden = !view;
  if (view) card.replaceChildren(...view);
}
function renderPlanCard() {
  const card = $('planCard');
  const view = loggedDays() >= PLAN_MILESTONES[0] ? planView(progDays, t('Plan from the last {n} days', { n: progDays }), (p) => (planInUse(p)
    ? el('div', { class: 'stat-sub good' }, t('These are your targets now.'))
    : el('button', { type: 'button', class: 'ghost small-btn', onclick: () => usePlan(p) }, t('Use as targets')))) : null;
  card.hidden = !view;
  if (view) card.replaceChildren(...view);
}

/* ---------- Streak flame (top right) ---------- */
function renderStreakBtn() {
  const { n, today } = streakInfo();
  $('streakNum').textContent = String(n);
  const b = $('streakBtn');
  b.classList.toggle('lit', today && n > 0);
  b.classList.toggle('alive', !today && n > 0);
  b.setAttribute('aria-label', t('{n}-day streak. Open Progress.', { n }));
}

/* ---------- Menu: "Your data" card + footer ---------- */
function renderDataCard() {
  const at = state.meta.lastBackupAt || 0;
  const line = $('backupLine');
  if (!at) { line.textContent = t('No backup yet.'); line.className = 'backup-line warn'; return; }
  const ago = daysBetween(isoOf(new Date(at)), logicalToday());
  const when = new Date(at).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' });
  line.textContent = `${t('Last backup: {date}', { date: when })} · ${ago === 0 ? t('today') : ago === 1 ? t('yesterday') : t('{n} days ago', { n: ago })}`;
  line.className = 'backup-line' + (ago > BACKUP_DAYS ? ' warn' : '');
}
async function drawerFoot(persisted, version) {
  const foot = $('drawerFoot');
  const v = version ? version.replace('kcal-', '') : '';
  const base = `CalPal ${v} · ${t('{n} entries', { n: fmtInt(state.entries.length) })} · ${t('stored on this phone')}`.replace('CalPal  ·', 'CalPal ·');
  foot.replaceChildren(el('span', {}, base));
  if (!isStandalone() && persisted !== true) foot.append(el('span', { class: 'warn' }, t('Add to Home Screen so your phone keeps your data.')));
}

/* ---------- Settings window: categories, then one page at a time ---------- */
let setPane = null;
function openSettings(pane = null) {
  renderSettings();
  showPane(pane, false);
  openSheet('settingsSheet', { stack: fromDrawer() });
}
function showPane(id, animate = true) {
  setPane = id;
  document.querySelectorAll('#settingsSheet .set-pane').forEach((x) => { x.hidden = x.id !== (id || 'setHome'); });
  const cur = $(id || 'setHome');
  if (animate && !reduceMotion()) { cur.classList.remove('enter-right', 'enter-left'); void cur.offsetWidth; cur.classList.add(id ? 'enter-right' : 'enter-left'); }
  $('setBack').hidden = !id;
  $('setTitle').textContent = id ? t(cur.dataset.title.replace(/&amp;/g, '&')) : t('Settings');
  $('settingsSheet').querySelector('.set-body').scrollTop = 0;
}
$('setBack').addEventListener('click', () => showPane(null));
$('openSettings').addEventListener('click', () => openSettings());
document.querySelectorAll('#setHome .set-row').forEach((b) => b.addEventListener('click', () => showPane(b.dataset.pane)));
function renderSettings() {
  $('multiTimeToggle').checked = !!state.settings.multiTime;
  $('burnNudgeToggle').checked = state.settings.burnNudge !== false;
  renderLangSeg();
  renderThemeSeg();
  renderBgSeg();
  const th = state.settings.theme || 'system';
  $('setAppearanceVal').textContent = t(th === 'system' ? 'System' : th === 'light' ? 'Light' : 'Dark');
  renderTargetsPane();
  renderProfilePane();
  storageInfo();
}

/* ---------- v10: profile (age, height) for Insights ---------- */
function fmtHeight(cm, units = state.settings.profile.units) {
  if (cm == null) return null;
  if (units === 'ftin') {
    let inch = Math.round(cm / 2.54); const ft = Math.floor(inch / 12); inch -= ft * 12;
    return `${ft}′ ${inch}″`;
  }
  return `${(cm / 100).toFixed(2)} m`;
}
function profileSummary() {
  const p = state.settings.profile;
  const bits = [p.age != null ? t('{n} years', { n: p.age }) : null, fmtHeight(p.heightCm)].filter(Boolean);
  return bits.length ? bits.join(' · ') : t('Age, height');
}
function renderProfilePane() {
  const p = state.settings.profile;
  $('setProfileVal').textContent = profileSummary();
  const row = (label, value, onClick) => el('button', { type: 'button', class: 'menu-row', onclick: onClick },
    el('span', { class: 'menu-name' }, label), el('span', { class: 'menu-val tnum' + (value ? '' : ' muted') }, value || t('Not set')), icon('chevRight', 16));
  const card = el('div', { class: 'set-card' },
    row(t('Age'), p.age != null ? t('{n} years', { n: p.age }) : null, () => openNum('age')),
    row(t('Height'), fmtHeight(p.heightCm), () => openNum('height')),
    el('div', { class: 'set-sub' }, t('Show height in')),
    el('div', { class: 'segmented small', id: 'unitSeg', role: 'radiogroup', 'aria-label': t('Show height in') }));
  radioGroup(card.querySelector('#unitSeg'), [{ value: 'cm', label: t('Metres') }, { value: 'ftin', label: t('Feet and inches') }], p.units, (v) => {
    p.units = v; save(); renderProfilePane();
  });
  $('profileBox').replaceChildren(card,
    el('p', { class: 'set-note' }, t('Optional. Insights on Progress use these to tailor what the ranges mean for you. They stay on this phone.')));
}

// v10: "Reach it in": a slotted slider (2 to 52 weeks, uneven steps). Slots that would mean losing
// more than 1 kg a week are greyed out and the thumb won't stop on them.
function weeksPicker() {
  const goal = state.settings.goal;
  const now = currentWeight();
  const toLose = now != null ? now - goal.weight : null;
  const ok = WEEK_SLOTS.map((w) => slotOk(w, toLose));
  const first = Math.max(0, ok.indexOf(true));
  // The goal moved further away than the date allows (a new goal weight, or weight went up):
  // move the date to the first slot that works, and say so.
  const tooSoon = toLose != null && toLose > 0 && daysBetween(logicalToday(), goal.by) > 0 && !slotOk(Math.max(1, daysBetween(logicalToday(), goal.by) / 7), toLose);
  if (tooSoon) { goal.weeks = WEEK_SLOTS[first]; goal.by = addDays(logicalToday(), goal.weeks * 7); refreshDynamic(true, 'net'); save(); }
  const idx = Math.max(first, WEEK_SLOTS.indexOf(goal.weeks));
  const val = el('span', { class: 'menu-val tnum', id: 'weeksVal' });
  const note = el('div', { class: 'set-sub', id: 'weeksNote' });
  const range = el('input', { type: 'range', id: 'weeksRange', class: 'weeks-range', min: '0', max: String(WEEK_SLOTS.length - 1), step: '1', 'aria-label': t('Reach it in') });
  range.value = String(idx);
  range.style.setProperty('--blocked', `${(first / (WEEK_SLOTS.length - 1)) * 100}%`);
  const ticks = el('div', { class: 'weeks-ticks', 'aria-hidden': 'true' },
    ...WEEK_SLOTS.map((w, i) => el('span', { class: ok[i] ? '' : 'off' }, String(w))));
  const show = (i, live) => {
    const w = WEEK_SLOTS[i];
    const by = live ? addDays(logicalToday(), w * 7) : goal.by;
    const left = Math.round(daysBetween(logicalToday(), by) / 7);
    val.textContent = t('{n} weeks · by {date}', { n: live ? w : Math.max(0, left), date: fmtDay(by, { month: 'short', day: 'numeric', year: dateOf(by).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) });
    range.setAttribute('aria-valuetext', val.textContent);
    ticks.querySelectorAll('span').forEach((x, j) => x.classList.toggle('on', j === i));
    if (toLose == null) note.textContent = t('Weigh in and this works out your pace. Until then it plans 0.5 kg a week.');
    else if (toLose <= 0) note.textContent = t('You’re at your goal weight: eat about what you burn.');
    else {
      const p = live ? Math.min(MAX_PACE, toLose / w) : goalPace();
      note.textContent = t('About {p} kg a week: roughly {d} kcal a day under what you burn.', { p: fmtPace(p), d: fmtInt(round50((p * KCAL_PER_KG) / 7)) });
    }
    if (!live && daysBetween(logicalToday(), goal.by) <= 0 && toLose > 0) note.textContent = t('Your date has passed. Slide to pick a new one.');
    else if (!live && tooSoon) note.append(' ', t('Your old date needed over 1 kg a week, so it moved to the first one that doesn’t.'));
  };
  range.addEventListener('input', () => {
    if (+range.value < first) range.value = String(first);
    show(+range.value, true);
  });
  range.addEventListener('change', () => {
    const i = Math.max(first, +range.value);
    goal.weeks = WEEK_SLOTS[i]; goal.by = addDays(logicalToday(), goal.weeks * 7);
    refreshDynamic(true, 'net'); save(); render(); show(i, false);
    if (first > 0 && +range.value === first) note.append(' ', t('Sooner would mean over 1 kg a week.'));
  });
  show(idx, false);
  return el('div', { class: 'weeks' },
    el('div', { class: 'weeks-head' }, el('span', { class: 'menu-name' }, t('Reach it in')), val),
    range, ticks, note);
}

function renderTargetsPane() {
  const box = $('targetsBox');
  const { goal } = state.settings;
  const row = (label, value, onClick, cls = '') => el('button', { type: 'button', class: 'menu-row ' + cls, onclick: onClick },
    el('span', { class: 'menu-name' }, label), el('span', { class: 'menu-val tnum' }, value), icon('chevRight', 16));
  const goalBlock = el('div', { class: 'set-card' },
    el('div', { class: 'set-label' }, t('Goal')),
    row(t('Goal weight'), `${fmtNum1(goal.weight)} kg`, () => openNum('goal')),
    weeksPicker());
  const names = { eaten: t('Eat up to'), burned: t('Burn at least'), water: t('Water'), net: t('Net: a deficit of') };
  const unit = (k, v) => (k === 'water' ? t(v === 1 ? '1 glass' : '{n} glasses', { n: v }) : k === 'net' ? netTargetText(v) : `${fmtInt(v)} kcal`);
  const blocks = TARGET_KEYS.map((k) => {
    const x = state.settings.targets[k];
    const card = el('div', { class: 'set-card' },
      el('div', { class: 'set-label' }, names[k]),
      el('div', { class: 'segmented three small', role: 'radiogroup', 'aria-label': names[k] }));
    radioGroup(card.querySelector('.segmented'), [['off', 'Off'], ['manual', 'Manual'], ['dynamic', 'Dynamic']].map(([v, l]) => ({ value: v, label: t(l) })), x.mode, (v) => {
      if (v === 'manual' && (x.manual == null || (k !== 'net' && !x.manual))) { openNum('t-' + k); return; }
      x.mode = v;
      if (v === 'dynamic') refreshDynamic(true, k);
      save(); renderTargetsPane(); render();
    });
    if (x.mode === 'manual') card.append(row(t('Target'), unit(k, x.manual), () => openNum('t-' + k)));
    if (x.mode === 'dynamic') {
      const val = x.dyn != null ? unit(k, x.dyn) : t('Not enough data yet');
      const note = k === 'net'
        ? (x.dyn ? t('From your goal date: {p} kg a week toward {g} kg', { p: fmtPace(goalPace()), g: fmtNum1(state.settings.goal.weight) }) : t('You’re at your goal weight: stay at maintenance.'))
        : x.dyn != null
        ? t('From your last {n} days · updated {date}', { n: x.dynDays, date: new Date(x.dynAt).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric' }) })
        : t('Needs at least 3 days with this logged.');
      card.append(el('div', { class: 'dyn-row' },
        el('div', { class: 'dyn-text' }, el('div', { class: 'dyn-val tnum' + (x.dyn == null ? ' muted' : '') }, val), el('div', { class: 'set-sub' }, note)),
        el('button', { type: 'button', class: 'refresh-btn', 'aria-label': t('Refresh from your recent days'), onclick: (ev) => {
          const b = ev.currentTarget; b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
          const span = refreshDynamic(true, k); renderTargetsPane(); render();
          toast(k === 'net' ? t('Updated from your goal and date.') : state.settings.targets[k].dyn != null ? t('Updated from your last {n} days.', { n: span }) : t('Not enough data yet'));
        } }, icon('repeat', 20))));
    }
    return card;
  });
  box.replaceChildren(goalBlock, ...blocks,
    el('p', { class: 'set-note' }, t('Dynamic looks at your last 90 days at most (fewer if you’re new) and updates itself once a month. Tap the arrows to update now. Eat up to is what you usually burn minus what your goal date needs; it never goes under 1,200. A rough guide, not medical advice.')));
}

/* ---------- v9b: tap a Progress tile for its own page ----------
   One page each for Eaten, Burned, Net and Weight, for the range picked on Progress (the range can
   change here too). About a screen: a big number, a few figures, one breakdown and the chart. */
let statKind = null;
function openStat(kind) {
  statKind = kind;
  openSheet('statSheet');
  renderStat();
  $('statSheet').querySelector('.set-body').scrollTop = 0;
}
function renderStat() {
  const k = statKind;
  if (!k) return;
  const data = progressData(progDays);
  $('statTitle').textContent = { eaten: t('Eaten'), burned: t('Burned'), net: t('Net'), weight: t('Weight') }[k];
  const range = el('div', { class: 'segmented three small', role: 'radiogroup', 'aria-label': t('Range') });
  radioGroup(range, [7, 30, 90].map((d) => ({ value: d, label: t('{n} days', { n: d }) })), progDays, (v) => {
    progDays = v; renderStat(); if (page === 'progress') renderProgress();
  });
  const dates = `${fmtDay(data[0].date, { month: 'short', day: 'numeric' })} – ${fmtDay(data[data.length - 1].date, { month: 'short', day: 'numeric' })}`;
  const view = STAT_VIEWS[k](data);
  $('statBody').replaceChildren(el('div', { class: 'dd-range' }, range, el('div', { class: 'dd-dates tnum' }, dates)), ...view.nodes);
  if (view.draw) view.draw();
}

const ddSum = (a) => a.reduce((s, x) => s + x, 0);
const ddAvg = (a) => (a.length ? Math.round(ddSum(a) / a.length) : null);
const ddDays = (n) => t(n === 1 ? '{n} day' : '{n} days', { n });
const ddShortDay = (d) => cap(fmtDay(d.date, { weekday: 'short', month: 'short', day: 'numeric' }));
function ddHero(value, unit, sub, cls = '') {
  return el('div', { class: 'dd-hero' },
    el('div', { class: 'dd-hero-val tnum ' + cls }, value, unit ? el('small', { class: 'per' }, ` ${unit}`) : null),
    el('div', { class: 'dd-hero-sub' }, sub));
}
function ddFigs(list) {
  return el('div', { class: 'stats dd-figs' }, list.filter(Boolean).map(([label, val, sub, cls]) => el('div', { class: 'stat' },
    el('div', { class: 'label' }, label), el('div', { class: 'stat-val tnum ' + (cls || '') }, val), el('div', { class: 'stat-sub' }, sub || ''))));
}
function ddBars(title, rows) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return el('section', { class: 'card dd-card' }, el('h3', { class: 'dd-h' }, title),
    el('div', { class: 'bar-list' }, rows.map((r) => el('div', { class: 'bl-row' },
      el('div', { class: 'bl-top' }, el('span', { class: 'bl-name' }, r.label), el('span', { class: 'bl-val tnum' }, r.text)),
      el('div', { class: 'bl-track' }, el('i', { style: `width:${Math.max(2, Math.round((r.v / max) * 100))}%;background:${r.color}` }))))));
}
function ddChart(title, legend) {
  const host = el('div', { class: 'chart' });
  const out = el('p', { class: 'readout tnum' });
  const card = el('section', { class: 'chart-card card' },
    el('div', { class: 'chart-head' }, el('h2', {}, title),
      legend ? el('div', { class: 'legend' }, ...legend.flatMap(([key, label]) => [el('span', { class: 'key ' + key }), label])) : null),
    host, out);
  return { card, host, out };
}
const ddEmpty = (text) => el('div', { class: 'card dd-empty' }, text);

const STAT_VIEWS = {
  eaten(data) {
    const days = data.filter((d) => d.eaten != null);
    if (!days.length) return { nodes: [ddEmpty(t('Nothing logged in these days yet.'))] };
    const from = data[0].date; const to = data[data.length - 1].date;
    const items = state.entries.filter((e) => e.date >= from && e.date <= to);
    const total = ddSum(days.map((d) => d.eaten));
    const hi = days.reduce((a, b) => (b.eaten > a.eaten ? b : a));
    const lo = days.reduce((a, b) => (b.eaten < a.eaten ? b : a));
    const tgt = targetOf('eaten');
    const under = tgt ? days.filter((d) => d.eaten <= tgt).length : null;
    const tod = BUCKETS.map((b, i) => ({ b, i, s: ddSum(items.filter((e) => e.timeOfDay === b.name).map((e) => e.calories)) })).filter((r) => r.s > 0)
      .map((r) => ({ label: t(r.b.name), v: r.s, color: TOD_COLORS[r.i], text: `${fmtInt(Math.round(r.s / days.length))} ${t('/day')} · ${Math.round((r.s / total) * 100)}%` }));
    const byName = new Map();
    items.forEach((e) => { const key = norm(e.name); const x = byName.get(key) || { name: e.name.trim(), n: 0, kcal: 0 }; x.n += qtyOf(e); x.kcal += e.calories; byName.set(key, x); });
    const top = [...byName.values()].sort((a, b) => b.kcal - a.kcal).slice(0, 5)
      .map((x) => ({ label: x.n > 1 ? `${x.name} × ${x.n}` : x.name, v: x.kcal, color: 'var(--eaten)', text: `${fmtInt(x.kcal)} kcal` }));
    const ch = ddChart(t('Eaten vs burned'), [['key-eaten', t('Eaten')], ['key-burned', t('Burned')]]);
    return {
      nodes: [
        ddHero(fmtInt(ddAvg(days.map((d) => d.eaten))), t('/day'), t('Average on the {n} days you logged.', { n: days.length })),
        ddFigs([
          [t('Total'), fmtInt(total), t('{n} of {d} days logged', { n: days.length, d: data.length })],
          tgt ? [t('Within target'), `${under}/${days.length}`, t('days at or under {n}', { n: fmtInt(tgt) }), under === days.length ? 'good' : ''] : [t('Items logged'), fmtInt(items.length), t('{n} a day', { n: (items.length / days.length).toFixed(1) })],
          [t('Highest day'), fmtInt(hi.eaten), ddShortDay(hi)],
          [t('Lowest day'), fmtInt(lo.eaten), ddShortDay(lo)],
        ]),
        ddBars(t('By time of day'), tod),
        ddBars(t('Top items'), top),
        ch.card,
      ],
      draw: () => drawEnergy(data, ch.host, ch.out),
    };
  },
  burned(data) {
    const days = data.filter((d) => d.burned != null);
    if (!days.length) return { nodes: [ddEmpty(t('Add Burned on Today to see this.'))] };
    const hi = days.reduce((a, b) => (b.burned > a.burned ? b : a));
    const lo = days.reduce((a, b) => (b.burned < a.burned ? b : a));
    const tgt = targetOf('burned');
    const hit = tgt ? days.filter((d) => d.burned >= tgt).length : null;
    // Average by weekday, Monday first.
    const wd = [1, 2, 3, 4, 5, 6, 0].map((w) => {
      const ds = days.filter((d) => new Date(d.date + 'T12:00:00Z').getUTCDay() === w);
      const sample = ds[0] || null;
      return sample ? { label: cap(fmtDay(sample.date, { weekday: 'long' })), v: ddAvg(ds.map((d) => d.burned)), color: 'var(--burned)', text: fmtInt(ddAvg(ds.map((d) => d.burned))) } : null;
    }).filter(Boolean);
    const ch = ddChart(t('Eaten vs burned'), [['key-eaten', t('Eaten')], ['key-burned', t('Burned')]]);
    return {
      nodes: [
        ddHero(fmtInt(ddAvg(days.map((d) => d.burned))), t('/day'), t('Average on the {n} days with burned.', { n: days.length })),
        ddFigs([
          [t('Total'), fmtInt(ddSum(days.map((d) => d.burned))), t('{x} with burn', { x: ddDays(days.length) })],
          tgt ? [t('Target hit'), `${hit}/${days.length}`, t('days at {n} or more', { n: fmtInt(tgt) }), hit === days.length ? 'good' : ''] : [t('Days missing'), String(data.length - days.length), t('no burned added')],
          [t('Highest day'), fmtInt(hi.burned), ddShortDay(hi)],
          [t('Lowest day'), fmtInt(lo.burned), ddShortDay(lo)],
        ]),
        ddBars(t('By weekday (average)'), wd),
        ch.card,
      ],
      draw: () => drawEnergy(data, ch.host, ch.out),
    };
  },
  net(data) {
    const days = data.filter((d) => d.net != null);
    if (!days.length) return { nodes: [ddEmpty(t('Add Burned on a few days to see your net.'))] };
    const total = ddSum(days.map((d) => d.net));
    const best = days.reduce((a, b) => (b.net < a.net ? b : a));
    const worst = days.reduce((a, b) => (b.net > a.net ? b : a));
    let run = 0; let longest = 0;
    data.forEach((d) => { run = d.net != null && netClass(d.net) === 'good' ? run + 1 : 0; longest = Math.max(longest, run); });
    const count = (c) => days.filter((d) => netClass(d.net) === c).length;
    const kg = total / KCAL_PER_KG;
    const ch = ddChart(t('Net per day'), [['key-good', t('Deficit')], ['key-warn', t('Near maint.')], ['key-over', t('Surplus')]]);
    const a = ddAvg(days.map((d) => d.net));
    return {
      nodes: [
        ddHero(fmtSigned(a), t('/day'), t('Average on the {n} days with both.', { n: days.length }), netClass(a)),
        ddFigs([
          [t('Total'), fmtSigned(total), t('roughly {kg} kg', { kg: `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${fmtKg(Math.abs(kg))}` }), netClass(total / days.length)],
          [t('Longest deficit run'), ddDays(longest), t('days in a row in green')],
          [t('Best day'), fmtSigned(best.net), ddShortDay(best), netClass(best.net)],
          [t('Hardest day'), fmtSigned(worst.net), ddShortDay(worst), netClass(worst.net)],
          ...(targetOf('net') != null ? (() => {
            const nT = targetOf('net'); const hit = days.filter((d) => netHit(d.net, nT)).length; const gap = a + nT;
            return [[t('Target hit'), `${hit}/${days.length}`, t('days at {n} or lower', { n: nT ? `−${fmtInt(nT)}` : '0' }), hit === days.length ? 'good' : ''],
              [t('Vs target'), gap <= 0 ? t('On target') : `+${fmtInt(gap)}`, gap <= 0 ? t('on average') : t('kcal a day short of it'), gap <= 0 ? 'good' : 'warn']];
          })() : []),
        ]),
        ddBars(t('Your days'), [
          { label: t('Deficit'), v: count('good'), color: 'var(--good)', text: ddDays(count('good')) },
          { label: t('Near maint.'), v: count('warn'), color: 'var(--warn)', text: ddDays(count('warn')) },
          { label: t('Surplus'), v: count('over'), color: 'var(--stop)', text: ddDays(count('over')) },
        ]),
        ch.card,
      ],
      draw: () => drawNet(data, ch.host, ch.out),
    };
  },
  weight(data) {
    const latest = lastWeight(logicalToday());
    if (!latest) return { nodes: [ddEmpty(t('Weigh in from the Today page to see a trend.'))] };
    const w = data.filter((d) => d.weight != null);
    const kgTxt = (v) => `${fmtKg(v)} kg`;
    const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmtKg(Math.abs(v))} kg`;
    const change = w.length > 1 ? w[w.length - 1].weight - w[0].weight : null;
    const lo = w.length ? w.reduce((a, b) => (b.weight < a.weight ? b : a)) : null;
    const hi = w.length ? w.reduce((a, b) => (b.weight > a.weight ? b : a)) : null;
    const trend = weightTrend(data[0].date, data[data.length - 1].date);
    const trendNow = trend[data[data.length - 1].date];
    const toGo = Math.round((latest.kg - goalHigh()) * 10) / 10;
    const ch = ddChart(t('Weight'), null);
    return {
      nodes: [
        ddHero(fmtKg(latest.kg), 'kg', t('weighed {date}', { date: fmtDay(latest.date, { month: 'short', day: 'numeric' }) })),
        ddFigs([
          [t('Change'), change != null ? signed(change) : '–', change != null ? t('since {date}', { date: fmtDay(w[0].date, { month: 'short', day: 'numeric' }) }) : t('needs 2 weigh-ins'), change != null ? (change < 0 ? 'good' : change > 0 ? 'warn' : '') : 'muted'],
          [t('To goal'), toGo > 0 ? `${fmtKg(toGo)} kg` : t('At goal'), t('goal {n} kg', { n: fmtNum1(goalHigh()) }), toGo > 0 ? '' : 'good'],
          [t('Lowest'), lo ? kgTxt(lo.weight) : '–', lo ? ddShortDay(lo) : ''],
          [t('Highest'), hi ? kgTxt(hi.weight) : '–', hi ? ddShortDay(hi) : ''],
          [t('Trend'), trendNow != null ? kgTxt(Math.round(trendNow * 10) / 10) : '–', t('smoothed, ignores water swings')],
          [t('Weigh-ins'), String(w.length), t('in the last {x}', { x: ddDays(data.length) })],
        ]),
        ch.card,
      ],
      draw: () => drawWeight(data, ch.host, ch.out),
    };
  },
};
window.addEventListener('resize', () => { if (statKind && topSheet() === $('statSheet')) renderStat(); });

/* ---------- v10: Insights (one per Progress tile page) ----------
   A short pre-written read of what the number means, and a ladder of ranges with your rung marked,
   for the range picked on the page. All worked out here from your own numbers; nothing is sent
   anywhere. Age and height (Profile) tailor the ranges. A rough guide, not medical advice. */
let insightKind = null;
// Resting burn (Mifflin-St Jeor). The app doesn't ask for sex, so it's a range: the lower figure
// is the female formula, the higher the male one, and the middle is used for the ladders.
function restingBurn() {
  const p = state.settings.profile; const kg = currentWeight();
  if (p.age == null || p.heightCm == null || kg == null) return null;
  const base = 10 * kg + 6.25 * p.heightCm - 5 * p.age;
  return { lo: round50(base - 161), hi: round50(base + 5), mid: base - 78 };
}
const kgWeek = (kcalDay) => (Math.abs(kcalDay) * 7) / KCAL_PER_KG;
const fmtWk = (kg) => (Math.round(kg * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
// Ladder rungs from cut points: n cuts make n+1 rungs, lowest first.
function rungsFrom(cuts, names, tones, fmt) {
  return names.map((name, i) => ({
    name, tone: tones[i],
    range: i === 0 ? t('under {n}', { n: fmt(cuts[0]) }) : i === cuts.length ? t('{n} or more', { n: fmt(cuts[i - 1]) }) : t('{a} to {b}', { a: fmt(cuts[i - 1]), b: fmt(cuts[i]) }),
  }));
}
const rungAt = (cuts, v) => { let i = 0; while (i < cuts.length && v >= cuts[i]) i++; return i; };
function ladderView(rungs, at) {
  return el('ol', { class: 'ladder' }, rungs.map((r, i) => el('li', { class: 'rung' + (i === at ? ' at' : ''), style: `--tone:${r.tone}` },
    el('i', { 'aria-hidden': 'true' }),
    el('span', { class: 'rung-name' }, r.name),
    el('span', { class: 'rung-range tnum' }, r.range),
    i === at ? el('span', { class: 'rung-you' }, t('You')) : null)));
}

const INSIGHTS = {
  eaten(data) {
    const days = data.filter((d) => d.eaten != null);
    const burnDays = data.filter((d) => d.burned != null);
    const out = { intro: t('Eaten is everything you logged, averaged over the days you logged. Days with nothing logged don’t count, so a missed day doesn’t look like a fast.') };
    if (!days.length) return { ...out, you: t('Nothing logged in these days yet.') };
    const e = ddAvg(days.map((d) => d.eaten));
    const rb = restingBurn();
    const maint = burnDays.length >= 3 ? ddAvg(burnDays.map((d) => d.burned)) : rb ? round50(rb.mid * 1.4) : null;
    if (maint == null) return { ...out, you: t('You ate about {e} kcal a day on {n} logged days.', { e: fmtInt(e), n: days.length }), ask: t('Add burned on 3 or more days, or your age and height in Profile, to see where this sits.') };
    const cuts = [0.75, 0.9, 1.1, 1.25].map((x) => round50(maint * x));
    const names = [t('Far under'), t('Under'), t('About even'), t('Over'), t('Far over')];
    const at = rungAt(cuts, e);
    const basis = burnDays.length >= 3 ? t('what you burn on an average day ({m} kcal)', { m: fmtInt(maint) }) : t('what a lightly active day likely burns for you ({m} kcal)', { m: fmtInt(maint) });
    const notes = [];
    if (rb && e < rb.lo) notes.push(t('That’s less than your body uses at rest (about {lo}–{hi} kcal). If you logged everything, it’s very low to keep up for long.', { lo: fmtInt(rb.lo), hi: fmtInt(rb.hi) }));
    if (at <= 1) notes.push(t('Under is where weight comes off. Far under is fast, and harder to stick with.'));
    else if (at >= 3) notes.push(t('Over means weight tends to go up, unless some burned days are missing.'));
    return { ...out,
      you: t('You ate about {e} kcal a day on {n} logged days. Next to {basis}, that’s {rung}.', { e: fmtInt(e), n: days.length, basis, rung: names[at].toLowerCase() }),
      rungs: rungsFrom(cuts, names, ['var(--warn)', 'var(--good)', 'var(--muted)', 'var(--stop)', 'var(--stop)'], fmtInt), at, notes,
      unit: t('kcal a day') };
  },
  burned(data) {
    const days = data.filter((d) => d.burned != null);
    const out = { intro: t('Burned is your whole day: what your body uses at rest, plus digesting food, plus everything you move. Watches and trackers can read high, so treat it as a rough figure.') };
    if (!days.length) return { ...out, you: t('Add Burned on Today to see this.') };
    const b = ddAvg(days.map((d) => d.burned));
    const rb = restingBurn();
    if (!rb) return { ...out, you: t('You burned about {b} kcal a day on {n} days.', { b: fmtInt(b), n: days.length }), ask: t('Add your age and height in Profile, and a weigh-in, to see how active your days are.') };
    const x = [1.4, 1.6, 1.8, 2.0];
    const cuts = x.map((v) => round50(rb.mid * v));
    const names = [t('Mostly sitting'), t('Lightly active'), t('Active'), t('Very active'), t('Hard training')];
    const at = rungAt(cuts, b);
    return { ...out,
      you: t('You burned about {b} kcal a day. At rest your body uses about {lo}–{hi}, so your days run at about {x} times that: {rung}.', { b: fmtInt(b), lo: fmtInt(rb.lo), hi: fmtInt(rb.hi), x: (b / rb.mid).toFixed(1), rung: names[at].toLowerCase() }),
      rungs: rungsFrom(cuts, names, ['var(--muted)', 'var(--burned)', 'var(--burned)', 'var(--burned)', 'var(--burned)'], fmtInt), at,
      notes: [t('The ranges are for your age, height and weight. Moving more lifts the whole day, not just the workout.')],
      unit: t('kcal a day') };
  },
  net(data) {
    const days = data.filter((d) => d.net != null);
    const out = { intro: t('Net is eaten minus burned. Below zero is a deficit: you used more than you ate. About 7,700 kcal is 1 kg of body weight, so −550 a day is roughly 0.5 kg a week.') };
    if (!days.length) return { ...out, you: t('Add Burned on a few days to see your net.') };
    const n = ddAvg(days.map((d) => d.net));
    const cuts = [-1000, -750, -500, -200, 0];
    const names = [t('Very fast loss'), t('Fast loss'), t('Steady loss'), t('Gentle loss'), t('Near maintenance'), t('Surplus')];
    const fmt = (v) => fmtSigned(v);
    const rungs = rungsFrom(cuts, names, ['var(--warn)', 'var(--good)', 'var(--good)', 'var(--good)', 'var(--warn)', 'var(--stop)'], fmt);
    // Show each rung's kg a week next to its kcal.
    const wk = [[1000, null], [750, 1000], [500, 750], [200, 500], [0, 200], [null, null]];
    rungs.forEach((r, i) => {
      const [a, b] = wk[i];
      if (i === 5) r.sub = t('weight goes up');
      else if (b == null) r.sub = t('over {kg} kg a week', { kg: fmtWk(kgWeek(a)) });
      else r.sub = t('{a}–{b} kg a week', { a: fmtWk(kgWeek(a)), b: fmtWk(kgWeek(b)) });
    });
    const at = n === 0 ? 4 : rungAt(cuts, n); // 0 itself counts as near maintenance, like the tiles
    const notes = [];
    const now = currentWeight();
    if (now != null) notes.push(t('Many guides suggest losing no more than about 1% of your weight a week: about {kg} kg for you.', { kg: fmtWk(now / 100) }));
    return { ...out,
      you: n < 0 ? t('Your average was {n} kcal a day on {d} days with both: about {kg} kg a week down. That’s {rung}.', { n: fmtSigned(n), d: days.length, kg: fmtWk(kgWeek(n)), rung: names[at].toLowerCase() })
        : t('Your average was {n} kcal a day on {d} days with both: about {kg} kg a week up. That’s {rung}.', { n: fmtSigned(n), d: days.length, kg: fmtWk(kgWeek(n)), rung: names[at].toLowerCase() }),
      rungs, at, notes, unit: t('kcal a day') };
  },
  weight(data) {
    const out = { intro: t('BMI is your weight divided by your height squared. It’s a quick screen that can’t tell muscle from fat, so read it next to your trend, not on its own.') };
    const now = currentWeight();
    if (now == null) return { ...out, you: t('Weigh in from the Today page to see a trend.') };
    const trend = weightTrend(data[0].date, data[data.length - 1].date);
    const tds = Object.keys(trend).filter((d) => d >= data[0].date).sort();
    const notes = [];
    if (tds.length > 1) {
      const per = ((trend[tds[tds.length - 1]] - trend[tds[0]]) / Math.max(1, daysBetween(tds[0], tds[tds.length - 1]))) * 7;
      notes.push(Math.abs(per) < 0.05 ? t('Over these days your trend held steady.')
        : t(per < 0 ? 'Over these days your trend went down about {kg} kg a week.' : 'Over these days your trend went up about {kg} kg a week.', { kg: fmtWk(Math.abs(per)) }));
    }
    const h = state.settings.profile.heightCm;
    if (h == null) return { ...out, you: t('Your trend weight is {kg} kg.', { kg: fmtKg(now) }), notes, ask: t('Add your height in Profile to see where your weight sits for your height.') };
    const m2 = (h / 100) ** 2;
    const bmi = now / m2;
    const cutsB = [18.5, 25, 30, 35];
    const cuts = cutsB.map((b) => Math.round(b * m2 * 10) / 10);
    const names = [t('Under the usual range'), t('Usual range'), t('Over the usual range'), t('Obesity, class 1'), t('Obesity, class 2 or more')];
    const rungs = rungsFrom(cuts, names, ['var(--warn)', 'var(--good)', 'var(--warn)', 'var(--stop)', 'var(--stop)'], (v) => `${fmtKg(v)} kg`);
    rungs.forEach((r, i) => { r.sub = i === 0 ? t('BMI under {n}', { n: '18.5' }) : i === 4 ? t('BMI {n} or more', { n: '35' }) : t('BMI {a} to {b}', { a: cutsB[i - 1], b: cutsB[i] }); });
    const at = rungAt(cutsB, bmi);
    const g = state.settings.goal.weight;
    return { ...out,
      you: t('At {kg} kg (your trend) and {h}, your BMI is about {b}: {rung}. Your goal of {g} kg is a BMI of about {gb}.', { kg: fmtKg(now), h: fmtHeight(h), b: bmi.toFixed(1), rung: names[at].toLowerCase(), g: fmtNum1(g), gb: (g / m2).toFixed(1) }),
      rungs, at, notes, unit: t('for your height') };
  },
};
function openInsight() {
  insightKind = statKind;
  renderInsight();
  openSheet('insightSheet', { stack: true });
  $('insightBody').scrollTop = 0;
}
function renderInsight() {
  const k = insightKind;
  if (!k) return;
  const data = progressData(progDays);
  const v = INSIGHTS[k](data);
  const name = { eaten: t('Eaten'), burned: t('Burned'), net: t('Net'), weight: t('Weight') }[k];
  $('insightTitle').textContent = t('{x} insights', { x: name });
  const nodes = [
    el('div', { class: 'dd-dates tnum' }, t('Last {n} days', { n: progDays })),
    el('p', { class: 'ins-p' }, v.intro),
    el('p', { class: 'ins-p ins-you' }, v.you),
  ];
  if (v.rungs) {
    v.rungs.forEach((r) => { if (r.sub) r.range = [r.range, el('small', {}, r.sub)]; });
    nodes.push(el('section', { class: 'card dd-card' }, el('h3', { class: 'dd-h' }, t('Where you sit'), el('small', {}, ` · ${v.unit}`)), ladderView(v.rungs, v.at)));
  }
  (v.notes || []).forEach((n) => nodes.push(el('p', { class: 'ins-p' }, n)));
  if (v.ask) {
    nodes.push(el('button', { type: 'button', class: 'menu-row ins-ask', onclick: () => {
      renderSettings(); showPane('paneProfile', false); openSheet('settingsSheet', { stack: true });
    } }, el('span', { class: 'tool-ico', style: '--tint:#E0A458' }, icon('person', 18)), el('span', { class: 'menu-name' }, v.ask), icon('chevRight', 16)));
  }
  nodes.push(el('p', { class: 'ins-p muted-note' }, t('A rough guide from your own numbers, not medical advice.')));
  $('insightBody').replaceChildren(...nodes);
}
$('statInsights').addEventListener('click', openInsight);


/* v9b: on Progress the flame turns into a calendar with today's date; tap it to go back to Today. */
$('todayBtn').addEventListener('click', () => goPage('today'));

/* v9d: what the background aura shows. On Today: the selected day's eaten against its burned (or,
   before burned is in, your recent average burned). On Progress: the range's averages. */
function auraInfo() {
  let eaten; let ref;
  if (page === 'progress') {
    const d = progressData(progDays).filter((x) => x.net != null);
    if (!d.length) return null;
    eaten = d.reduce((a, x) => a + x.eaten, 0) / d.length;
    ref = d.reduce((a, x) => a + x.burned, 0) / d.length;
  } else {
    eaten = eatenOn(selected);
    ref = state.dailyBurned[selected] ?? recentAverages(14).burn;
  }
  if (!ref) return null;
  return { level: Math.min(1.15, eaten / ref), cls: netClass(eaten - ref) };
}

/* ---------- Go ---------- */

translateStatic();
paintIcons();
fixViewport();
applyTheme();
if (state.entries.length) askPersist();
refreshDynamic();
render();
$('tourBtn').addEventListener('click', () => { closeSheet(true); if (page !== 'today') goPage('today'); setTimeout(() => window.startTour && startTour(), 380); });
// Home-screen shortcut (long press on the icon, where the phone supports it): ./?action=log
if (new URLSearchParams(location.search).get('action') === 'log') {
  history.replaceState(null, '', location.pathname);
  openLog();
}
