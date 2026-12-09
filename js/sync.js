// ============================================================
// sync.js: copies your data to YOUR Google Sheet.
// The Sheet runs a small script (google-sheet/Code.gs) that receives
// the data and writes one tab per kind of record. Every sync sends the
// whole history, so the Sheet is always a complete, correct copy, even
// after you edit or delete something in the app.
// Works offline: changes wait on the phone and go up when you're online.
// ============================================================
import { X, DAYS, MUS } from './plan.js';

const PENDING = 'hero_sync_pending';  // "there are changes the Sheet hasn't got yet"
const LAST = 'hero_sync_last';        // time of the last successful sync
const ERR = 'hero_sync_error';

const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: k => { try { localStorage.removeItem(k); } catch (e) {} },
};

export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// ---------- turn the app's data into spreadsheet rows ----------
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const monOf = s => addD(s, -((pd(s).getDay() + 6) % 7));
const hhmm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const e1 = (kg, r) => kg > 0 && r > 0 ? Math.round(kg * (1 + Math.min(r, 12) / 30) * 10) / 10 : '';
const num = v => (v === '' || v == null || isNaN(+v)) ? '' : +v;

export function buildTabs(S) {
  const start = S.settings.start;
  const weekOf = d => Math.max(1, Math.floor((pd(d) - pd(start)) / (7 * 864e5)) + 1);
  const name = id => (X[id] ? X[id][0] : id);
  const mainMuscle = id => { const m = X[id] ? Object.keys(X[id][2])[0] : ''; return MUS[m] ? MUS[m][0] : m; };
  const dayName = d => (DAYS[d] ? DAYS[d].t : String(d));

  const sets = [], workouts = [], runs = [], bw = [], paused = [];
  const weeks = {};
  const wk = d => (weeks[monOf(d)] ||= { gym: 0, paused: 0, sets: 0, vol: 0, km: 0, bw: [], mus: {} });

  for (const d of Object.keys(S.sessions).sort()) {
    const s = S.sessions[d]; let n = 0, vol = 0, exDone = 0;
    (s.ex || []).forEach((e, i) => {
      let any = false;
      e.sets.forEach((x, j) => {
        if (!x.d) return;
        any = true; n++;
        const kg = num(x.kg), r = num(x.r), v = kg && r ? kg * r : 0; vol += v;
        sets.push([d, weekOf(d), dayName(s.day), i + 1, name(e.id), mainMuscle(e.id), j + 1, kg, r, e1(kg, r), v || '', e.note || '']);
        if (X[e.id]) for (const [m, w] of Object.entries(X[e.id][2])) wk(d).mus[m] = (wk(d).mus[m] || 0) + w;
      });
      if (any) exDone++;
    });
    if (!n) continue;
    const mins = s.start && s.end ? Math.round((s.end - s.start) / 60000) : '';
    workouts.push([d, weekOf(d), dayName(s.day), s.start ? hhmm(s.start) : '', s.end ? hhmm(s.end) : '', mins, exDone, n, Math.round(vol)]);
    const w = wk(d); w.gym++; w.sets += n; w.vol += vol;
  }
  for (const d of Object.keys(S.runs).sort()) {
    const r = S.runs[d], km = num(r.km), mn = num(r.min);
    const pace = km && mn ? mn / km : '';
    runs.push([d, weekOf(d), r.type || '', km, mn, pace ? Math.floor(pace) + ':' + pad(Math.round((pace % 1) * 60)) : '', pace ? Math.round(pace * 100) / 100 : '', num(r.rpe)]);
    if (km) wk(d).km += km;
  }
  const wds = Object.keys(S.weights).sort();
  wds.forEach((d, i) => {
    const recent = wds.filter(x => x <= d && x > addD(d, -7)).map(x => +S.weights[x]);
    bw.push([d, +S.weights[d], Math.round(recent.reduce((a, b) => a + b, 0) / recent.length * 10) / 10]);
    wk(d).bw.push(+S.weights[d]);
  });
  for (const d of Object.keys(S.skips || {}).sort()) { paused.push([d, S.skips[d].r || '']); wk(d).paused++; }

  const musKeys = Object.keys(MUS);
  const weekly = Object.keys(weeks).sort().map(m => {
    const w = weeks[m];
    return [m, weekOf(m), w.gym, w.paused, w.sets, Math.round(w.vol), Math.round(w.km * 10) / 10,
      w.bw.length ? Math.round(w.bw.reduce((a, b) => a + b, 0) / w.bw.length * 10) / 10 : '',
      ...musKeys.map(k => Math.round((w.mus[k] || 0) * 10) / 10)];
  });

  return {
    Sets: { header: ['Date', 'Week', 'Workout', 'Order', 'Exercise', 'Main muscle', 'Set', 'kg', 'Reps / sec', 'Est. 1RM kg', 'Volume kg', 'Note'], rows: sets },
    Workouts: { header: ['Date', 'Week', 'Workout', 'Start', 'End', 'Minutes', 'Exercises', 'Sets', 'Volume kg'], rows: workouts },
    Runs: { header: ['Date', 'Week', 'Type', 'km', 'Minutes', 'Pace /km', 'Pace (min, decimal)', 'Effort 1-10'], rows: runs },
    Bodyweight: { header: ['Date', 'kg', '7-day average'], rows: bw },
    Weekly: { header: ['Week starting', 'Week', 'Gym days', 'Paused days', 'Sets', 'Volume kg', 'Run km', 'Avg bodyweight', ...musKeys.map(k => MUS[k][0] + ' sets')], rows: weekly },
    Paused: { header: ['Date', 'Reason'], rows: paused },
  };
}

// ---------- talking to the Sheet ----------
const configured = S => !!(S.settings.sheetUrl && /^https:\/\/script\.google(usercontent)?\.com\//.test(S.settings.sheetUrl));

export function status(S) {
  if (!configured(S)) return { text: 'Not connected yet: paste your web app link and secret above, then tap Sync now.', ok: false };
  const last = +ls.get(LAST) || 0, pend = ls.get(PENDING) === '1', err = ls.get(ERR);
  const ago = last ? Math.round((Date.now() - last) / 60000) : null;
  const when = last ? (ago < 1 ? 'just now' : ago < 60 ? ago + ' min ago' : new Date(last).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) : 'never';
  if (err === 'offline' && pend) return { text: 'Offline: changes are saved on the phone and will upload when you\'re back online.', ok: false };
  if (err && pend) return { text: 'Last sync failed: ' + err + '. Check the link and secret, then tap Sync now.', ok: false };
  return { text: (pend ? 'Changes waiting to upload. ' : 'All changes in your Google Sheet. ') + 'Last sync: ' + when + '.', ok: !pend };
}

let timer = null, busy = false, onChange = () => {};
export function onStatusChange(fn) { onChange = fn; }

export function markChanged(S, delay = 5000) {
  ls.set(PENDING, '1');
  if (!configured(S)) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow(S).catch(() => {}), delay);
}

export async function syncNow(S, appVersion = '') {
  if (!configured(S)) throw new Error('Add your Google Sheet link in Setup first');
  if (busy) return;
  if (navigator.onLine === false) { ls.set(ERR, 'offline'); onChange(); throw new Error('You are offline'); }
  busy = true;
  try {
    const body = JSON.stringify({ secret: S.settings.sheetSecret || '', action: 'sync', app: appVersion, tabs: buildTabs(S), backup: JSON.stringify(S) });
    // text/plain avoids a CORS pre-flight, which Apps Script can't answer
    const res = await fetch(S.settings.sheetUrl, { method: 'POST', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
    const out = await res.json().catch(() => ({ ok: false, error: 'Unexpected reply. Is the script deployed as a web app with access "Anyone"?' }));
    if (!out.ok) throw new Error(out.error || 'Sheet refused the data');
    ls.set(LAST, String(Date.now())); ls.del(PENDING); ls.del(ERR);
    return out;
  } catch (e) {
    ls.set(ERR, e.message || 'network error');
    throw e;
  } finally { busy = false; onChange(); }
}

export async function fetchBackup(S) {
  if (!configured(S)) throw new Error('Add your Google Sheet link in Setup first');
  const url = S.settings.sheetUrl + (S.settings.sheetUrl.includes('?') ? '&' : '?') + 'action=backup&secret=' + encodeURIComponent(S.settings.sheetSecret || '');
  const res = await fetch(url, { redirect: 'follow' });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error || 'No backup in the Sheet yet');
  return JSON.parse(out.backup);
}

// Retry automatically when the phone comes back online or the app is reopened.
export function autoRetry(getS) {
  const tryNow = () => { const S = getS(); if (ls.get(PENDING) === '1' && configured(S)) syncNow(S).catch(() => {}); };
  addEventListener('online', tryNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tryNow(); });
  setTimeout(tryNow, 3000);
}
