# Cal Pal

A minimalist, account-free calorie logger for the iPhone home screen. Log a meal or drink in a few taps, enter the day's burned calories from Google Health / Fitbit, and export clean `.txt` / `.csv` summaries to paste into Gemini for coaching. Everything is stored in the browser on your phone (localStorage). No accounts, no server.

Live: https://bpedrozan-69.github.io/CalPal/

## How it works

- The day runs **4 AM to 4 AM**. Anything you log as "Late Night" (midnight to 4 AM) counts toward the previous date. All dates are local, never UTC.
- Net = Eaten − Burned. Green: a deficit of at least 200 kcal. Amber: within 200 kcal of maintenance, or a surplus.
- Optional daily weigh-in (kg) in the balance card. Days without one show your last weigh-in with its date. Included in exports.
- Suggestions learn from your history (frequent and recent items) plus your saved presets.
- **Log several items at once**: tap "Add another item" in the log sheet. Each row has its own name, kcal and type; they share one time of day and save as separate entries. Turn on "Own time for each item" in the menu to set a time on each row.
- **Types**: 12 built in. Starred types show first in the log sheet, the rest sit under "More". Make your own type (name, one of 50 drawn icons, a colour) from "New type" in the log sheet or from Types in the menu.
- **Menu (☰)** opens a side drawer: pages first (Today, Progress), then tools (Share, Back up, Restore, Presets, Types), Appearance (System / Light / Dark) and storage info. A reminder appears if you haven't exported or backed up for 7 days.
- **Progress** page: last 7, 30 or 90 days. Average eaten, average net, weight change; charts for eaten vs burned, net per day, and weight against the 80–83 kg goal band. Tap or drag a chart to read a day.
- Share button (top right): send a date range to Gemini as text, or save .txt / .csv.
- Tap a row to edit it. Swipe a row left to delete it (Undo appears).

## Design rules (keep these)

Dark by default, on purpose: you log at night and in bed. Light mode exists as an option in Appearance; it is not the default.

- Dark: background true black `#000000`, cards `#111315`, hairlines `#24282C`, text `#F2F4F5`, secondary `#8A9199`.
- Light: background `#F5F6F7`, cards white, buttons near-black `#0E1113` with white text.
- Colour carries meaning, nothing else: **green = deficit** (net number, bar, day dots), **amber = near maintenance or surplus**, **red = delete / close**. Charts: eaten blue, burned orange.
- Buttons and selected chips are neutral (off-white in dark, near-black in light), never green.
- Type icons are hand-drawn SVGs (one stroke weight) with a faint tint of the type's colour. No emoji.
- Colour lives in small places: type tiles, the drawer tiles, a dot for each time of day on the feed headings, and the eaten (blue) / burned (orange) keys that match the Progress charts. Backgrounds stay black.
- Logo: a plate split like a healthy meal (half greens, a quarter protein, a quarter grains) with hard edges, + and − in black, on black. Regenerate all four icon files together.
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
| `app.js` | All app logic (storage, logging, types, progress charts, export, backup) |
| `styles.css` | Styles |
| `manifest.json` | Home-screen app settings |
| `sw.js` | Service worker: offline cache. **Bump `VERSION` (kcal-v1 → kcal-v2…) whenever any file changes.** |
| `icons/` | App icons, made from the Cal Pal logo |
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

One localStorage key, `calpal`, holding a JSON object with a `schema` number. When the shape changes, add a step to `MIGRATIONS` in `app.js`; old data and old backups are upgraded on load. Schema 2 (v4) added `types` (built-in and custom) and `settings` (theme, own time per item). The `exercise` field is reserved for a future exercise log and has no UI yet.
