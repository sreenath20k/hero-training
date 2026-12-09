# Hero Training

My personal workout and running tracker: a 5-day rotating split (Push → Pull → Legs A → Upper → Legs B) with pyramid sets, rest timer, form videos, weekend running plan, 75 kg weight goal, pause days and progress charts.

It is an installable **offline web app (PWA)**: plain HTML, CSS and JavaScript. There is **no build step**: edit a file, push to GitHub, and the phone updates.

Live app: **https://sreenath20k.github.io/hero-training/**

---

## Files

| File | What it is | Edit it to… |
|---|---|---|
| `js/plan.js` | The training program as data: exercises, split, sets, reps, rest, running plan, muscle targets | change exercises, sets/reps, add a day |
| `js/app.js` | Screens, logic, buttons | change how a screen looks or behaves |
| `js/storage.js` | Saving, loading, backups, data migrations | change how data is stored |
| `css/style.css` | All styling. Colours are at the top in `:root` | restyle / retheme |
| `index.html` | Page skeleton (header, tab bar) | add a tab |
| `sw.js` | Offline support. **Bump `VERSION` after every change** | – |
| `manifest.webmanifest` | App name, icon, colours on the phone | rename the app |
| `icons/`, `fonts/` | Bundled so it works offline | – |

---

## Run it on your laptop (VS Code)

1. Open the folder in VS Code (**File → Open Folder → hero-training**).
2. Install the recommended extension **Live Server** (VS Code will prompt you).
3. Right-click `index.html` → **Open with Live Server**. It opens at `http://127.0.0.1:5500`.
   *(No Live Server? In the VS Code terminal (PowerShell) run `python -m http.server 5500` and open `http://localhost:5500`.)*
4. Edit, save, and the browser reloads. Use Chrome DevTools → device toolbar (Ctrl+Shift+M) to see the phone layout.

> Opening `index.html` by double-clicking won't work; it must be served (step 3) because it uses JS modules and a service worker.

Data on the laptop is separate from the phone (each browser keeps its own).

---

## Ship a change to your phone

1. Make the change and test it locally.
2. In `sw.js`, bump `VERSION` (e.g. `v1.0.0` → `v1.0.1`). In `js/app.js`, bump `APP_VERSION` to match.
3. Commit and push. In VS Code: **Source Control** panel → message → **Commit** → **Sync Changes**.
   Or in the terminal:
   ```powershell
   git add .
   git commit -m "Describe the change"
   git push
   ```
4. Wait ~1 minute for GitHub Pages to publish (repo → **Actions** tab shows it).
5. On the phone, open the app while online. A yellow **"New version ready → Update"** appears. Tap it.

---

## Install on Android (works offline)

1. On the phone, open **Chrome** and go to the live app URL above.
2. Tap **⋮** (top right) → **Add to Home screen** → **Install** (on some phones it says **Install app**).
3. Open it from the home-screen icon. It runs full screen like a normal app.
4. It now works with no internet. Open it once while online after each update.

---

## Your data and backups

- Everything is stored **on the phone only**, inside Chrome's storage for this app.
- **Setup → Download backup** saves a `.json` file to Downloads. Do this every week or two, and copy it to Google Drive.
- **Setup → Restore from file** loads a backup (new phone, reset, or moving data to the laptop).
- ⚠️ Clearing Chrome's site data or uninstalling Chrome deletes it. Uninstalling just the home-screen app usually keeps it, but don't rely on that. Keep backups.

### Moving data from the Claude version
1. Open the old app on claude.ai → **Setup → Copy backup**.
2. Open the new app → **Setup** → paste into the box → **Restore pasted backup**.

---

## Common changes

**Change an exercise / sets / reps**: in `js/plan.js`, find the day in `DAYS`. Each slot is
`[[exercise ids], sets, lowReps, highReps, restSeconds, unit]`. The first exercise id your gym has equipment for is used.

**Add a new exercise**: add a line to `X` in `js/plan.js`:
```js
myid:['Name',['db'],{chest:1},2.5,'Form cue'],
```
then use `'myid'` in a slot. **Never rename an id you've already logged**; add a new one instead, or your history for it disappears from charts.

**Recolour the app**: change the variables at the top of `css/style.css` (`--red` is the main accent, `--blue` is runs, `--yel` is highlights). `light-dark(a,b)` = light-mode colour, dark-mode colour.

**Change the data shape** (e.g. add a field to every session): bump `SCHEMA` in `js/storage.js` and add a step in `migrate()` that converts old data, so old logs still load.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Phone doesn't show the update | You forgot to bump `VERSION` in `sw.js`. Bump it, push, reopen the app online. |
| Blank screen after an edit | JavaScript error. On the laptop press F12 → Console to see the line. |
| No "Install" option in Chrome | Make sure you're on the `https://…github.io` URL, not a local file. |
| GitHub Pages 404 | Repo → Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`. |
