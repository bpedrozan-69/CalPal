# CalPal

A minimalist, account-free calorie logger for the phone's home screen (iPhone or Android). Log a meal or drink in a few taps, enter the day's burned calories from any fitness tracker or watch (or your own estimate), and export clean `.txt` / `.csv` summaries to paste into Gemini for coaching. Everything is stored in the browser on your phone (localStorage). No accounts, no server.

Live: https://bpedrozan-69.github.io/CalPal/

## How it works

- The day runs **midnight to midnight** (since v7c; before that it was 4 AM to 4 AM), matching most fitness trackers, whose burned total resets at 00:00. "Late Night" (12–4 AM) is the first part of the new day. At 00:00 the new date appears on its own, even with the app open. All dates are local, never UTC.
- Net = Eaten − Burned. Green: a deficit of at least 200 kcal. Amber: within 200 kcal of maintenance, or a surplus.
- Optional daily weigh-in (kg) in the balance card. Days without one show your last weigh-in with its date. Included in exports.
- Suggestions learn from your history (frequent and recent items) plus your saved presets.
- **Log several items at once**: tap "Add another item" in the log sheet. Each row has its own name, kcal and tag; they share one time of day and save as separate entries. Turn on "Own time for each item" in the menu to set a time on each row. "Add another item" also works while editing an entry: the extra rows are saved as new entries on the same day and time.
- **How many**: tap "× How many?" under an item to log 3 glasses of the same wine. The kcal field is then "for one"; the entry stores the total plus the count, shows "× 3" in the feed, and exports as "Glass of white wine × 3".
- **Tags** (called Types before v5): 27 built in. Starred (shown first): Meal, Chicken, Meat, Eggs & dairy, Fruit & veg, Sweet snacks, Fast food, Coffee & tea, Water, Wine. Under "More": Fish & seafood, Bread & grains, Pasta & noodles, Soup, Salty snacks, Healthy snacks, Dessert, Burgers, Pizza, Drinks, Soda, Juice & smoothies, Milk, Beer, Cocktails & spirits, Shake & supplement, Sauce & extras. Meal and Fast food are the food catch-alls; Drinks is the drink catch-all. Star any tag in ☰ → Tags. Make your own (name, one of 51 drawn icons, a colour) from "New tag" in the log sheet or the Tags page.
- **Menu (☰)** opens a side drawer (layout in v9 below). Tools opened from the drawer return to it when closed; picking a page glides the drawer away while the page fades in underneath. A reminder appears if you haven't **backed up** for 30 days (exports don't count: they can't be restored). Backups are named like `CalPal_dec_05.json`.
- **Morning burn reminder**: a tracker's burned total for a day is only final once the day is over. From midnight to 2 PM, Today shows "Yesterday you burned … Update it?" if yesterday has anything logged. Update opens yesterday's burned; × hides it for the day. Turn it off in ☰ → Settings → Reminders.
- **Languages**: English, Español, Français, Português, हिन्दी (Hindi), 中文 (Mandarin, Simplified) (☰ → Settings → General; the app reloads in the new language). Screen text, dates and built-in tag names are translated; your own item names and custom tags stay as typed. Exports (.txt / .csv / Share text) always stay in English, because the Gemini coach reads them. Translations live in `i18n.js`, keyed by the English text; a missing key just shows English. Right-to-left languages (Arabic, Hebrew) are not supported: the layout would need mirroring.
- **Progress** page: a streak card on top (days in a row with something logged: a flame while it's alive, grey ashes once broken, plus your best run; today not logged yet doesn't break it until the day ends). Then last 7, 30 or 90 days (v9: four tiles, Eaten, Burned, Net with the average per day big and the total under it, and Weight with its change; then Goals and Charts sections): total and average eaten, total and average burned, total and average net, current weight, weight change; charts for eaten vs burned, net per day, and weight against the goal band (80–83 kg by default). Tap or drag a chart to read a day.
- **Daily target** (☰ → Daily target, off by default; since v9 it is the "Eat up to" target): a second bar under the balance shows "440 of 2,000 · 1,560 left", amber once you're over. Tap the bar to change it. On Progress, a goal card for the chosen range ("Weekly goal" on 7 days, "30-day goal", "90-day goal"): eaten vs target × logged days (days with nothing logged don't count, so a forgotten day isn't counted as room), with the % and how far under or over.
- **Repeat from yesterday**: the log sheet offers the day before's meals, one chip per time of day. One tap copies that meal to the day you're on (Undo appears).
- **Weekly check-in**: Monday to Wednesday, Today shows last week (Mon–Sun): days logged, average net, weight change, alcohol. "Send to Gemini" shares (or copies) last week's log with a short request for a review; it then hides until next Monday. × hides it too.
- **Goal date** (Progress): from your trend weight and the last 4 weeks' average net (days with both food and burned, at least 5), at about 7,700 kcal per kg, an estimate of when you reach your goal weight (83 kg by default). A rough guide only.
- **Weight trend** (Progress): a smoothed line (each weigh-in pulls it 20% of the way), so water swings don't mislead. Dots are the real weigh-ins.
- **Alcohol** (Progress): drinks (counting "× 3") and kcal in the last 7 days, the week before, and a per-week average over the chosen range. Counts the Wine, Beer and Cocktails & spirits tags (and the old Alcoholic Beverage); custom tags aren't counted.
- **Search** (menu → Search past entries): every time you logged something, newest first, with the average kcal. Searches names and tags. Tap a result to jump to that day.
- **Home-screen shortcut**: the manifest offers "Log food or drink" on a long press of the icon (`./?action=log` opens the log sheet). Android Chrome supports this; iPhone home-screen apps currently ignore manifest shortcuts.
- Share button (top right): send a date range to Gemini as text, or save .txt / .csv.
- **First launch** (v8b): a "Before you start" sheet with the privacy & terms text, then the tour. Since v10, Got it starts greyed out with "Scroll to the end to continue" under it, and turns on (for good) once the text has been scrolled to the bottom; × and Escape still close it. Never both at once: the tour starts only after the sheet has fully closed. Got it, × or Escape close the sheet and set localStorage `privacy-seen`; finishing or skipping the tour sets `tour-done`. If privacy was seen but the tour wasn't, the tour starts on its own. After both, nothing pops up again. Opening from the home-screen shortcut (`?action=log`) skips both.
- **Tour** (v8, `tour.js`; seven cards in v9): short cards with a spotlight on the real button (Log and swipes, Burned, Net, the date strip and its dots, the streak flame, the menu and Settings), ending with "Add to Home Screen so your phone keeps your data" (steps for iPhone and Android since v10). Since v10 it also opens the log sheet and walks through When, What and how much (suggestion chips, Add another item), Tags and Presets/Favourites, then closes it again before Burned (eleven cards). Back, Next, Skip; tapping the dimmed area means Next. Replay it from ☰ → Settings → Help & privacy.
- **About & privacy** (`about.html`, ☰ → Privacy & terms): no account, server, analytics or cookies; GitHub Pages hosting; what exports mean; how data can be lost; a "Delete all my data" button with a confirm step (it also clears both first-launch flags); not medical advice. The text lives once, in `privacy.js`, and both the page and the first-launch sheet show it. English only. Nothing on it loads from other websites. "Show the first-launch pop-ups again" at the bottom clears the two flags (data is kept) and goes back to the app.
- **Water** (v8): tap +1 glass on Today (− to undo). No millilitres, never counted in kcal. Shows in the text export ("Water 3 glasses") and as the last CSV column, `WaterGlasses`. On Progress (v8b), a Water chart shows glasses per day for 7, 30 or 90 days, the total, and the average on days with water logged.
- **Favourites** (v8): star up to 5 presets (☰ → Presets); they sit as big buttons at the top of the log sheet. One tap fills the item.
- **Past days** (v8, ☰ → Past days): burned and weight for the last 14 days in one list ("Show 14 more days" for older ones). Empty a box to clear that day's value.
- **Restore safety copy** (v8): before Restore replaces your data, the old copy is kept (`calpal-before-restore`) and the toast offers Undo.
- **Night colours** (v8): from 9 PM to 6 AM, in the dark theme, bars and dots are a little dimmer. Today's chip in the date strip has a thicker outline and a faint glow.
- Tap a row to edit it. **Swipes** (v9, like WhatsApp): swipe left and a red Delete button with a bin icon locks open; only a tap on it deletes (Undo appears). Swipe right and a Preset button locks open; a tap saves the item as a preset (kcal for one, Undo appears). One row open at a time; tapping anywhere else, or scrolling, closes it.
- **Streak flame** (v9): top right of the header, with the day count. Bright when today is logged, dimmer while the streak is alive but today isn't logged yet. Tap it to open Progress. Share moved to ☰ → Tools.
- **Menu and Settings** (v9): ☰ holds everyday things: Today, Progress, Tools (Share, Search, Past days, Presets, Tags), Your data (last backup, Back up, Restore), Daily target, and Settings. Settings opens a window with categories (General: language, own time per item; Appearance; Targets & goal; Reminders; Help & privacy: tour, privacy & terms; About this phone's data), each opening a page with a back arrow.
- **Targets** (v9, Settings → Targets & goal): eaten ("Eat up to"), burned ("Burn at least") and water, each Off, Manual or Dynamic. Dynamic uses your complete days in the last 90 at most (fewer if you're new), needs 3 days with that thing logged, updates itself once every 30 days, and the circle-arrows button updates it now. Eaten dynamic = average burned minus what your goal date needs, never under 1,200 kcal. Water dynamic = average glasses, rounded up. The burned target shows under Burned on Today; the water target shows as "3 of 8 glasses"; Progress shows on how many days each was hit.
- **Net target** (v9d, Settings → Targets & goal → "Net: a deficit of"): Off, Manual (a deficit in kcal, 0–3,000; 0 means stay at maintenance) or Dynamic (from goal weight and goal date, see below: pace × 7,700 / 7 to the nearest 50, so 0.5 kg a week = 550; 0 once you're at your goal weight; changes right away when you change the goal or the date). Today shows "target −550" under Net (green when the day's net is at or below it); Progress shows on how many days it was hit and draws a dashed line on the Net chart; the Net page adds Target hit and Vs target. Stored as `settings.targets.net`.
- **Goal weight and goal date** (v9, date since v10): goal weight (default 83 kg) and "Reach it in", a slotted slider of 2, 4, 6, 8, 12, 16, 20, 26, 39 or 52 weeks that sets a date (`goal.by`). Pace = what's left to lose (trend weight minus goal) over the weeks left, at most 1 kg a week; slots that would need more are greyed out and the thumb won't stop on them. Before the first weigh-in the pace is 0.5 kg a week. Once the date passes, the pace stays at what's left over one week (capped at 1 kg) and the slider asks for a new date. Until v10 this was a pace switch (0.25, 0.5, 0.75 or 1 kg a week); an old pace becomes the slot nearest to the time it would have taken. Progress' weight band runs from 3 kg under the goal up to it, and the export's "Goal weight" line follows it (80–83 kg at the default).
- **Plan** (v9): all local, no AI. After 7, 30, 90, 180 and 365 days with something logged, Today shows a plan card once: your average eaten and burned, and a suggested "Eat up to … · burn …" toward your goal (deficit = pace × 7,700 / 7 kcal a day, to the nearest 50). "Use as targets" sets them; "Not now" hides it until the next milestone. Progress always shows the plan for the chosen range. A rough guide, not medical advice.
- **Progress tiles** (v9b): tap Eaten, Burned, Net or Weight for its own page, for the chosen range (7, 30 or 90 days, changeable there too). Eaten: average, total, highest and lowest day, days within the eat target, by time of day, top items, chart. Burned: average, total, highest and lowest, days the burn target was hit, average by weekday, chart. Net: average, total (and roughly what it means in kg at 7,700 kcal a kg), longest deficit run, best and hardest day, days in green / amber / red, chart. Weight: now, change, distance to goal, lowest, highest, trend, weigh-ins, chart. The charts also stay lower on Progress.
- **Insights** (v10): each tile page has an Insights button (bulb + word) next to the close. It opens a short pre-written read for that number over the page's range, and a ladder of ranges with your rung marked. All worked out on the phone, no AI. Eaten: average eaten against your average burned (3+ days), or against a lightly active day from your profile (resting burn × 1.4); rungs at 75, 90, 110 and 125%. Burned: average burned over resting burn (Mifflin-St Jeor; no sex is asked, so the lower female and higher male figures are shown as a range and the middle is used): under 1.4 mostly sitting, 1.4–1.6 lightly active, 1.6–1.8 active, 1.8–2.0 very active, 2.0+ hard training. Net: average net per day with kg a week: under −1,000 very fast, −1,000 to −750 fast, −750 to −500 steady, −500 to −200 gentle, −200 to 0 near maintenance (same as the amber), above 0 surplus; plus the 1%-of-your-weight-a-week guide. Weight: BMI ladder in kg for your height (18.5, 25, 30, 35) and the trend's change per week. Missing age or height: the read says what it needs, with a row that opens Profile. A rough guide, not medical advice.
- **Profile** (v10, Settings → Profile): age and height, both optional, only used by Insights. Height is typed in cm and shown in metres (1.78 m), or typed and shown in feet and inches (5′ 10″); stored in cm either way. Saved as `settings.profile` = `{ age, heightCm, units: 'cm'|'ftin' }`.
- **Frosted glass** (v10): the totals card and the sheets are 82% see-through surface with an 18 px blur (saturate 1.3) and a 1 px top highlight; list rows sit on a 70% surface without blur. One switch, `--glass-blur`, is 0 with Reduce Transparency or Reduce Motion. The header and the dock keep their solid look and fades on purpose. Since v10c Progress has it too: the streak card, the number tiles, and the plan, target and goal cards. The charts, the menu, and a tile's own page and its Insights stay solid.
- **Header button** (v9b): the streak flame on Today; on Progress it becomes a small calendar with today's date, and tapping it goes back to Today. Since v9c both are the same pill (the calendar copies the flame's width) and the calendar's ring is red, like its top.
- **Background** (v9c; styles in v10b, `background.js`, Settings → Appearance → Background: Moving, Still or Off, saved as `settings.bg`; and a style, Waves, Mist or Sand, saved as `settings.bgStyle`; Sand is the default since v10c, and `settings.bgStylePicked` marks a style you chose yourself): one canvas fixed behind the app with one level on it, like a glass filling up. The level rises as eaten approaches burned (the selected day; before burned is in, your 14-day average burned; on Progress, the range's averages) and the colour follows Net: green deficit, amber near maintenance, red surplus. Values ease to new ones in about a second; logging something gives a short pulse. Everything fades to black a band above the bottom bar (11.25% of the screen since v10b, was 15%). The floating tag symbols of v9c–v10 are gone (v10b). Battery: at most 20 frames a second, 1× pixels on phones, nothing drawn while the app is in the background. Still draws one frame (and animates only while the level settles); Reduce Motion on the phone turns Moving into Still; Off removes it. No tilt sensor, no sound.
  - **Waves** (v9d; the default until v10c): four see-through sine waves stacked at the level (the method from Ben's Fret app: each wave has amp, len, spd and al; every 10 px a point at `base + sin(x/W·2π·len + t·spd + i·1.7)·amp`; filled with a gradient from its colour to transparent). Strength 5–12%. The pulse makes them briefly taller.
  - **Mist** (v10b, Ben's code): for each of the same four layers, two radial-gradient clouds (radius 34% of the larger screen side) wandering on slow sines around the level (`x = W·(0.5 + 0.42·sin(t·spd·0.18 + i·2.1 + j·3.3))`, `y = level + 40 + j·60 + sin(t·spd·0.3 + i + j)·amp`), alternating the two shades. The pulse makes them bigger and brighter.
  - **Sand** (v10b; the default since v10c): an hourglass. A thin stream of sand falls from near the top onto a soft mound whose top sits at the level (highest under the stream), with faint grains in the sand and a few rolling down the slope after landing. The stream never stops in Moving; the mound only rises when the level does (when you log). The pulse makes it pour faster for a moment. Still shows a frozen stream.
- **Net colours** (v9): green = a deficit of 200 kcal or more, amber = near maintenance (less than 200 under, or even), red = surplus (ate more than you burned). Same on the Net number and bar, the day dots and the Net chart.

## Design rules (keep these)

Dark by default, on purpose: you log at night and in bed. Light mode exists as an option in Appearance; it is not the default.

- Neutrals are warm, never blue-grey.
- Dark: background true black `#000000`, cards `#141312`, hairlines `#2B2825`, text `#F4F1EC`, secondary `#9B958C`, buttons warm off-white `#EFE8DC` with dark ink.
- Light: background `#F6F4F0`, cards `#FFFEFC`, buttons near-black `#1C1916` with light text.
- Colour carries meaning, nothing else: **green = deficit** (net number, bar, day dots), **amber = near maintenance** (less than 200 kcal under), **red = surplus** (ate more than you burned) and **delete / close**. Charts: eaten blue, burned orange.
- Buttons and selected chips are neutral (off-white in dark, near-black in light), never green.
- Tag icons are hand-drawn SVGs (one stroke weight) with a faint tint of the tag's colour. No emoji.
- Colour lives in small places: tag tiles, the drawer tiles, a dot for each time of day on the feed headings, and the eaten (blue) / burned (orange) keys that match the Progress charts. Backgrounds stay black.
- Logo (v10c, "G5", on trial): the guinea pig on teal (`#3E7B78`), from `logo-options/pet-G5.png`. The maskable icon is the same art at 84%, bottom-centred on the teal. The backup is "R5d" (v10): a cream-white rabbit in profile on terracotta (`#B5664A`) with a cream heart; swap back by resizing `pet-R5d.png` into the four icon files. The v6 plate is retired.
- Dock: solid, with a faint 26 px fade above it so a long list slips under softly; the fade goes away when there's nothing more below (end of the list, or a short day). The header gets the same 26 px fade underneath once the page is scrolled.
- Switching Today / Progress (from the drawer): the drawer glides out (0.34 s, eases to a stop) and the page fades in underneath; never two slides at once. Sheets drop down in 0.28 s. A solid band sits at the very top edge (iOS 26 blurs the top of home-screen apps unless the element there is fixed, full width and one solid colour).
- Bottom sheets: grab handle, title, red × (29 px) with no circle, one main button at the bottom.
- Date chips: weekday on top, number, dot. Same positions on every chip, selected or not. No month or year.
- Tabular numbers for every kcal and kg figure.
- No decorative or animated backgrounds.

## iPhone home-screen quirk (iOS 26)

iOS 26 has a bug where a home-screen web app with a see-through status bar (`black-translucent`) gets a page that is short by the status-bar height, leaving a strip at the bottom ([WebKit bug 301994](https://bugs.webkit.org/show_bug.cgi?id=301994)). Since v4b the status bar is opaque (`black` in dark, `default` in light), which avoids the bug. iOS only reads that setting when the app launches, and sometimes only when it is added to the Home Screen. As a fallback, while the bug is still showing (see-through bar and the page short by exactly the status-bar height) the app stretches itself and its sheets down by the missing amount. The last line of the menu shows "Screen · view · safe top/bottom · solid/see-through bar" for checking. Remove the fallback once Apple fixes the bug.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `app.js` | All app logic (storage, logging, tags, progress charts, streak, export, backup) |
| `tour.js` | First-run tour (no library); loaded after `app.js` |
| `background.js` | The living background: Waves, Mist or Sand (no library); loaded last |
| `privacy.js` | The privacy & terms text (one copy), used by `about.html` and the first-launch sheet |
| `about.html` | About & privacy page, with Delete all my data |
| `i18n.js` | Spanish, French, Portuguese, Hindi and Mandarin text, the language list and `t()`; loaded before `app.js` |
| `styles.css` | Styles |
| `manifest.json` | Home-screen app settings |
| `sw.js` | Service worker: offline cache. **Bump `VERSION` (kcal-v1 → kcal-v2…) whenever any file changes.** |
| `icons/` | App icons, made from the CalPal logo |
| `LICENSE` | MIT |

### Replacing the icons

Same filenames, PNG, square, no transparency:

- `icons/apple-touch-icon.png`: 180×180 (iPhone home screen)
- `icons/icon-192.png`: 192×192
- `icons/icon-512.png`: 512×512
- `icons/icon-maskable-512.png`: 512×512, with the logo inside the middle 80% (Android crops the edges)

Then bump `VERSION` in `sw.js`. iOS caches home-screen icons hard: remove and re-add the app to see a new one.

## Run it locally (Mac)

```
cd ~/PycharmProjects/CalPal && python3 -m http.server 8000
```

Open http://localhost:8000. Service workers work on localhost. Stop the server with Ctrl+C.

## Deploy

GitHub Pages serves the `main` branch root. Every push to `main` is live in about a minute. All paths are relative, so it works under `/CalPal/`.

## Apply a patch

Drag `calpal-vN.patch` from Finder into the CalPal folder (the repo root), then in PyCharm's terminal (already in the folder):

```
git apply --check calpal-vN.patch && git apply calpal-vN.patch && rm calpal-vN.patch
git add -A && git commit -m "vN: short keywords" && git push
```

`--check` changes nothing; it only proves the patch fits. If it fails, nothing was applied. `*.patch` files are in `.gitignore`, so a forgotten patch never gets committed.

## Data

One localStorage key, `calpal`, holding a JSON object with a `schema` number. When the shape changes, add a step to `MIGRATIONS` in `app.js`; old data and old backups are upgraded on load. Schema 2 (v4) added `types` (built-in and custom) and `settings` (theme, own time per item). Schema 3 (v5) renamed `types` to `tags`. Schema 4 (v5c) replaced the built-in tags with the fuller set; entries on the four split tags (Snack, Protein, Drink, Alcoholic Beverage) moved to the new tag when the item name made it obvious (rules in `SPLIT_TAGS`), and an old tag still in use was kept as a custom tag. Schema 5 (v6) added the Drinks tag (leftover "Drink" entries move to it) and the settings `burnNudge` and `lang`. Schema 6 (v7c) switched days to midnight-to-midnight: Late Night entries, which used to be filed under the evening before, moved forward one date (never past today). v7 added the settings `target` (kcal or null) and `checkinDone` (the Monday of the last check-in sent or dismissed); no schema change. v8 added `water` (glasses per date, no schema change) and an optional `fav` flag on presets. v9 replaced `settings.target` with `settings.targets` = `{ eaten, burned, water }`, each `{ mode: 'off'|'manual'|'dynamic', manual, dyn, dynAt, dynDays }` (an old target becomes eaten → manual), and added `settings.goal` = `{ weight, pace }` and `settings.planSeen` (the last plan milestone shown); no schema change. v10 made the goal `{ weight, weeks, by }` (weeks = the slot picked, by = the goal date, ISO) and added `settings.profile` = `{ age, heightCm, units }`; no schema change, `migrate()` fills both in. CSV columns: Date, TimeOfDay, ItemName, Category, CaloriesEaten, DailyBurnedTotal, WeightKg, WaterGlasses (WaterGlasses is last so the older columns keep their places). Other keys: `privacy-seen`, `tour-done`, `calpal-before-restore`. Entries keep their `category` field (the Category column in exports, which the Gemini coach reads) and may have `qty` (count; `calories` is always the total).

**Where the data lives:** in the home-screen app's own storage on the phone. Updates (patches) never touch it. Removing CalPal from the Home Screen deletes it, and Safari and the home-screen app don't share it. Back up before removing or re-adding the app; a fresh, empty app shows "Restore from a backup" on the Today page. The `exercise` field is reserved for a future exercise log and has no UI yet.
