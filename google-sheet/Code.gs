/**
 * Hero Training → Google Sheet
 * ---------------------------------------------------------------
 * Paste this whole file into your Sheet: Extensions → Apps Script.
 * Then Deploy → New deployment → Web app (Execute as: Me, Access: Anyone).
 * Full steps: google-sheet/SETUP.md in the project.
 *
 * The app sends your ENTIRE history on every sync; this script rewrites
 * the data tabs with it. So never type into the data tabs: your own
 * notes, formulas and charts go in other tabs (e.g. "Dashboard").
 */

// 1) CHANGE THIS to any password you like, and type the same one in the app's Setup.
const SECRET = 'change-me';

const DATA_TABS = ['Weekly', 'Workouts', 'Sets', 'Runs', 'Bodyweight', 'Paused'];
const BACKUP_TAB = '_backup';
const CHUNK = 40000; // a cell holds max 50,000 characters

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'Bad data' }); }
  if (body.secret !== SECRET) return out({ ok: false, error: 'Wrong secret. It must match SECRET in Code.gs' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const counts = {};
    DATA_TABS.forEach(name => {
      const t = body.tabs && body.tabs[name];
      if (!t) return;
      writeTab(ss, name, t.header, t.rows);
      counts[name] = t.rows.length;
    });
    if (body.backup) saveBackup(ss, body.backup);
    writeInfo(ss, body.app, counts);
    return out({ ok: true, rows: counts });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// The app's "Restore from Google Sheet" button calls this.
function doGet(e) {
  const p = e.parameter || {};
  if (p.secret !== SECRET) return out({ ok: false, error: 'Wrong secret' });
  if (p.action === 'backup') {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BACKUP_TAB);
    if (!sh || sh.getLastRow() < 1) return out({ ok: false, error: 'No backup in the Sheet yet. Sync from the app first.' });
    const parts = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]);
    return out({ ok: true, backup: parts.join('') });
  }
  return out({ ok: true, message: 'Hero Training sync is running.' });
}

function writeTab(ss, name, header, rows) {
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  const width = header.length, height = rows.length + 1;
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  if (sh.getMaxRows() < height) sh.insertRowsAfter(sh.getMaxRows(), height - sh.getMaxRows());
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearContent(); // keeps charts & formatting
  const values = [header].concat(rows.map(r => header.map((_, i) => (r[i] === undefined || r[i] === null) ? '' : r[i])));
  sh.getRange(1, 1, values.length, width).setValues(values);
  sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#ffd21f');
  sh.setFrozenRows(1);
}

function saveBackup(ss, text) {
  const sh = ss.getSheetByName(BACKUP_TAB) || ss.insertSheet(BACKUP_TAB);
  const parts = [];
  for (let i = 0; i < text.length; i += CHUNK) parts.push([text.slice(i, i + CHUNK)]);
  sh.clearContents();
  if (sh.getMaxRows() < parts.length) sh.insertRowsAfter(sh.getMaxRows(), parts.length - sh.getMaxRows());
  if (parts.length) sh.getRange(1, 1, parts.length, 1).setValues(parts);
  if (!sh.isSheetHidden()) sh.hideSheet();
}

function writeInfo(ss, app, counts) {
  const sh = ss.getSheetByName('Info') || ss.insertSheet('Info', 0);
  sh.clearContents();
  const rows = [['Hero Training', ''], ['Last sync', new Date()], ['App version', app || '']]
    .concat(Object.keys(counts).map(k => [k + ' rows', counts[k]]))
    .concat([['', ''], ['Note', 'Data tabs are rewritten on every sync. Put your own analysis in other tabs.']]);
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1).setFontWeight('bold').setFontSize(14);
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------
// Optional: a "Hero Training" menu in the Sheet with a ready-made dashboard.
// ---------------------------------------------------------------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Hero Training')
    .addItem('Build / rebuild dashboard', 'buildDashboard')
    .addToUi();
}

function buildDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const need = ['Weekly', 'Bodyweight'];
  for (const n of need) if (!ss.getSheetByName(n)) { SpreadsheetApp.getUi().alert('Sync from the app once first, so the "' + n + '" tab exists.'); return; }
  const old = ss.getSheetByName('Dashboard');
  if (old) ss.deleteSheet(old);
  const dash = ss.insertSheet('Dashboard', 0);
  const weekly = ss.getSheetByName('Weekly'), bw = ss.getSheetByName('Bodyweight'), wo = ss.getSheetByName('Workouts');

  const charts = [
    { title: 'Bodyweight (kg)', type: Charts.ChartType.LINE, ranges: [bw.getRange('A1:A'), bw.getRange('B1:C')] },
    { title: 'Sets per week', type: Charts.ChartType.COLUMN, ranges: [weekly.getRange('A1:A'), weekly.getRange('E1:E')] },
    { title: 'Volume lifted per week (kg)', type: Charts.ChartType.COLUMN, ranges: [weekly.getRange('A1:A'), weekly.getRange('F1:F')] },
    { title: 'Gym days per week', type: Charts.ChartType.COLUMN, ranges: [weekly.getRange('A1:A'), weekly.getRange('C1:C')] },
    { title: 'Running km per week', type: Charts.ChartType.COLUMN, ranges: [weekly.getRange('A1:A'), weekly.getRange('G1:G')] },
  ];
  if (wo) charts.push({ title: 'Workout length (minutes)', type: Charts.ChartType.LINE, ranges: [wo.getRange('A1:A'), wo.getRange('F1:F')] });

  charts.forEach((c, i) => {
    let b = dash.newChart().setChartType(c.type).setOption('title', c.title).setOption('legend', { position: 'bottom' })
      .setNumHeaders(1).setPosition(1 + Math.floor(i / 2) * 20, 1 + (i % 2) * 8, 0, 0).setOption('width', 560).setOption('height', 360);
    c.ranges.forEach(r => { b = b.addRange(r); });
    dash.insertChart(b.build());
  });
  SpreadsheetApp.getUi().alert('Dashboard built. It updates by itself after every sync.');
}
