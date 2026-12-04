# Cal Pal

A minimalist, account-free calorie logger for the iPhone home screen. Log a meal or drink in a few taps, enter the day's burned calories from Google Health / Fitbit, and export clean `.txt` / `.csv` summaries to paste into Gemini for coaching. Everything is stored in the browser on your phone (localStorage). No accounts, no server.

Live: https://bpedrozan-69.github.io/CalPal/

## How it works

- The day runs **4 AM to 4 AM**. Anything you log as "Late Night" (midnight to 4 AM) counts toward the previous date. All dates are local, never UTC.
- Net = Eaten − Burned. Green: a deficit of at least 200 kcal. Amber: within 200 kcal of maintenance, or a surplus.
- Optional daily weigh-in (kg) in the balance card. Days without one show your last weigh-in with its date. Included in exports.
- Suggestions learn from your history (frequent and recent items) plus your saved presets.
- Share button (top right): send a date range to Gemini as text, or save .txt / .csv.
- Menu (☰): Share, Back up (JSON), Restore, Presets. A reminder appears if you haven't exported or backed up for 7 days.

- Tap a row to edit it. Swipe a row left to delete it (Undo appears).

## Design rules (keep these)

Dark-first, on purpose: you log at night and in bed. Do not switch it back to a white theme.

- Background true black `#000000`, cards `#111315`, hairlines `#24282C`, text `#F2F4F5`, secondary `#8A9199`.
- Colour carries meaning, nothing else: **green `#34C46A` = deficit** (net number, bar, day dots), **amber `#F2A93B` = near maintenance or surplus**, **red `#FF5A52` = delete / close**.
- Buttons and selected chips are off-white `#F2F4F5` with dark text, never green.
- Category icons are hand-drawn SVGs (one stroke weight) with a faint per-category tint. No emoji.
- Bottom sheets: grab handle, title, red × with no circle, one main button at the bottom.
- Tabular numbers for every kcal and kg figure.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `app.js` | All app logic (storage, logging, export, backup) |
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

One localStorage key, `calpal`, holding a JSON object with a `schema` number. When the shape changes, add a step to `MIGRATIONS` in `app.js`; old data and old backups are upgraded on load. The `exercise` field is reserved for a future exercise log and has no UI yet.
