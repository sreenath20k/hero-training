# Connect the app to your Google Sheet (10 minutes, once)

Your whole history (every set, workout, run, weigh-in and paused day) gets copied to a Google Sheet that you own. The app keeps working offline; changes upload when you're online.

## 1. Create the Sheet
1. Go to **https://sheets.new** (signed in to your Google account).
2. Rename it (top left) to **Hero Training**.

## 2. Add the script
1. In the Sheet: **Extensions → Apps Script**. A code editor opens in a new tab.
2. Delete everything in `Code.gs`.
3. Open `google-sheet/Code.gs` from this project (VS Code or GitHub), copy **all** of it and paste it in.
4. On the line `const SECRET = 'change-me';` replace `change-me` with your own password, e.g. `hero-2026-sk`. Keep the quotes.
5. Click the 💾 **Save** icon.

## 3. Publish it as a web app
1. Top right: **Deploy → New deployment**.
2. Click the ⚙️ next to "Select type" → **Web app**.
3. Fill in:
   - Description: `Hero Training sync`
   - Execute as: **Me**
   - Who has access: **Anyone**. The app has no Google login, so it needs this; your SECRET is what keeps strangers out.
4. Click **Deploy** → **Authorize access** → choose your account.
   Google shows *"Google hasn't verified this app"*. That's expected, because it's your own script. Click **Advanced → Go to Hero Training (unsafe) → Allow**.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.

**Check it works:** paste that URL into your browser with `?secret=YOUR-SECRET` added at the end. You should see `{"ok":true,"message":"Hero Training sync is running."}`.

## 4. Connect the app
1. In the app: **Setup → Google Sheet**.
2. Paste the URL into **Web app link** and type your secret into **Secret**.
3. Tap **Sync now**. The status line should say `Synced: … weekly, … workouts, … sets …`.
4. Back in the Sheet, you now have tabs: **Info, Weekly, Workouts, Sets, Runs, Bodyweight, Paused**.

From now on it syncs by itself a few seconds after every change, and again when the app opens or comes back online.

## 5. Dashboard with charts (optional, recommended)
1. Reload the Sheet. A new menu **Hero Training** appears next to Help.
2. **Hero Training → Build / rebuild dashboard** (authorize again if asked).
3. A **Dashboard** tab appears with charts: bodyweight, sets per week, volume per week, gym days, running km and workout length. They update after every sync.

## Rules for the Sheet
- **Don't type in the data tabs** (Weekly, Workouts, Sets, Runs, Bodyweight, Paused). They're rewritten on every sync. Do your own analysis in new tabs that refer to them, e.g. `=AVERAGE(Bodyweight!B:B)`.
- The hidden `_backup` tab holds a full copy of the app's data. **Setup → Restore from Google Sheet** on a new phone brings everything back.

## If you change Code.gs later
**Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy.** The URL stays the same, so there's nothing to change in the app.

## Troubleshooting
| Status line says | Fix |
|---|---|
| `Wrong secret` | The app's secret must match `SECRET` in Code.gs exactly. |
| `Unexpected reply…` | The deployment isn't "Anyone", or you copied the editor URL instead of the `/exec` web app URL. |
| `Offline…` | Nothing to do; it uploads when you're back online. |
