// ============================================================
// storage.js: everything about saving and loading your data.
// The screens never touch localStorage directly, so you can redesign
// the UI (or later swap this file for Firebase/Supabase) without
// losing a single logged set.
// ============================================================

const KEY = 'hero_training';   // where the data lives in the phone's browser storage
export const SCHEMA = 1;        // bump this when the data shape changes, and add a step in migrate()

// Fill in anything missing (new settings, new equipment) with defaults.
export function normalize(d, DEF_SET, EQ_DEF) {
  return {
    schema: SCHEMA,
    settings: { ...DEF_SET, ...(d.settings || {}), eq: { ...EQ_DEF, ...((d.settings || {}).eq || {}) } },
    sessions: d.sessions || {},
    runs: d.runs || {},
    weights: d.weights || {},
    skips: d.skips || {},
  };
}

// Convert old data to the current shape. Add one "if" block per schema bump, e.g.
//   if (d.schema < 2) { ...change fields...; d.schema = 2; }
export function migrate(d) {
  d = { ...d };
  if (!d.schema) d.schema = 1;   // data from the Claude version has no schema number
  return d;
}

export function loadState(DEF_SET, EQ_DEF) {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(migrate(JSON.parse(raw)), DEF_SET, EQ_DEF);
  } catch (e) { console.warn('Could not read saved data', e); }
  return normalize({}, DEF_SET, EQ_DEF);
}

export function saveState(S) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, schema: SCHEMA })); }
  catch (e) { console.warn('Could not save', e); }
}

// Downloads a .json file with everything. Restore it from Setup.
export function downloadBackup(S) {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const name = `hero-training-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  const blob = new Blob([JSON.stringify({ ...S, schema: SCHEMA }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Android app only: backup files in the phone's Documents folder ----------
// Uses Capacitor's Filesystem plugin, which exists only inside the Android app.
const FS = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
export const hasFiles = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && FS());

export async function writeDocFile(name, text) {
  const fs = FS(); if (!fs) throw new Error('Files are only available in the Android app');
  await fs.writeFile({ path: 'HeroTraining/' + name, data: text, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
  return 'Documents/HeroTraining/' + name;
}

// Called after every save (debounced): keeps "latest" up to date plus one file per day.
let fileTimer = null;
export function autoFileBackup(S) {
  if (!hasFiles()) return;
  clearTimeout(fileTimer);
  fileTimer = setTimeout(async () => {
    const text = JSON.stringify({ ...S, schema: SCHEMA });
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    try {
      await writeDocFile('hero-training-latest.json', text);
      await writeDocFile(`daily/hero-training-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`, text);
    } catch (e) { console.warn('File backup failed', e); }
  }, 3000);
}
