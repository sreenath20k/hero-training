# Hero Training

My personal workout and running tracker: a 5-day rotating split (Push → Pull → Legs A → Upper → Legs B) with pyramid sets, rest timer, form videos, weekend running plan, 75 kg weight goal, pause days and progress charts.

The same files run as:
- an **Android app** (built with Android Studio + Capacitor, in `android/`), the main way to use it
- a **website** at **https://sreenath20k.github.io/hero-training/** (handy on the laptop)

Your history is copied to **your own Google Sheet** for analysis and safe keeping (see `google-sheet/SETUP.md`).

---

## Files

| File | What it is | Edit it to… |
|---|---|---|
| `js/plan.js` | The training program as data: exercises, split, sets, reps, rest, running plan, muscle targets | change exercises, sets/reps, add a day |
| `js/app.js` | Screens, logic, buttons | change how a screen looks or behaves |
| `js/storage.js` | Saving on the phone, backup files, data migrations | change how data is stored |
| `js/sync.js` | Sends your data to the Google Sheet; decides the Sheet's columns | add/change Sheet columns |
| `google-sheet/Code.gs` | The script that lives inside your Google Sheet | change how the Sheet is written |
| `android/` | The Android Studio project (Capacitor). You rarely touch it | app id, version number |
| `css/style.css` | All styling. Colours are at the top in `:root` | restyle / retheme |
| `index.html` | Page skeleton (header, tab bar) | add a tab |
| `sw.js` | Offline support. **Bump `VERSION` after every change** | – |
| `manifest.webmanifest` | App name, icon, colours on the phone | rename the app |
| `icons/`, `fonts/` | Bundled so it works offline | – |

---

## Android app: first-time setup (once)

You need: **Android Studio** (latest), **Node.js 24 or newer** (https://nodejs.org, LTS installer), your phone with **USB debugging** on.

1. Get the latest code: VS Code → Source Control → **Sync Changes** (or `git pull` in the terminal).
2. In the VS Code terminal (PowerShell), inside the `hero-training` folder, run once:
   ```powershell
   npm install
   ```
   Expected: `added … packages`. It creates `node_modules/`, which Android Studio needs.
3. Android Studio → **Open** → select the **`hero-training\android`** folder (not the top folder).
4. Wait for **Gradle sync** to finish (bottom bar; first time can take 5–10 min, it downloads a lot).
5. Plug in your phone, pick it in the device dropdown at the top, press ▶ **Run**.
   The app installs as **Hero Training** with the orange emblem icon.
6. In the app: **Setup → Google Sheet** and connect it (`google-sheet/SETUP.md`).

### Changing the Android app later
1. Edit the files at the top of the project (`js/`, `css/`, `index.html`…). **Not** the copies inside `android/`.
2. In Android Studio press ▶ **Run**. Before every build the web files are copied into the app automatically (task `copyHeroWebFiles` in `android/app/build.gradle`).
3. When you add a new Capacitor plugin: `npm install <plugin>` then `npx cap sync android`.
4. Bump `versionCode` (+1) and `versionName` in `android/app/build.gradle` when you install a new version on the phone.

Your data stays on the phone when you reinstall/update the app with ▶ Run. **Uninstalling** the app deletes its data. Restore it from **Setup → Restore from Google Sheet**.

### Building an APK file (to install without a cable)
Android Studio → **Build → Generate App Bundles or APKs → Generate APKs**. Then click **locate** in the popup. The file is `android\app\build\outputs\apk\debug\app-debug.apk`. Send it to your phone and open it (allow "install unknown apps").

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

## Ship a change to the website version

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

- **Google Sheet:** the permanent copy, synced automatically (`google-sheet/SETUP.md`).
- **Android app:** also writes `Documents/HeroTraining/hero-training-latest.json` plus one file per day in `daily/`.
- On the phone itself the data lives in the app's own storage.
- **Setup → Download backup** saves a `.json` file to Downloads. Do this every week or two, and copy it to Google Drive.
- **Setup → Restore from file** loads a backup (new phone, reset, or moving data to the laptop).
- ⚠️ Website version: clearing Chrome's site data deletes it. Android app: uninstalling deletes it. Either way, restore from the Google Sheet.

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
