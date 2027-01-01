/**
 * Daily Pulse → Google Sheet sync backend
 * --------------------------------------------------------------
 * SETUP (one time, ~5 minutes):
 *  1. Open your Google Sheet (or make a new one).
 *  2. Extensions ▸ Apps Script.
 *  3. Delete anything there, paste THIS whole file, click Save.
 *  4. Click Deploy ▸ New deployment ▸ type "Web app".
 *       - Execute as: Me
 *       - Who has access: Anyone
 *     Click Deploy, authorize, and COPY the Web App URL.
 *  5. In the app: More ▸ Google Sheet sync ▸ paste the URL ▸ Save link.
 * That's it — every saved day appends/updates a row in the "Log" tab.
 */

var SHEET_NAME = 'Log';

// Raised whenever the app needs a newer copy of this script. Every pull reports it, and an app
// that expects a higher number says so in Settings ▸ Backup & restore, since otherwise nobody
// can tell that the copy pasted into their sheet is an old one.
var SCRIPT_VERSION = 2;

// Column order written to the sheet. Add keys here to capture more fields.
var COLUMNS = [
  'date', 'updatedAt', 'mood', 'energy', 'sleepHours', 'deepWorkHours',
  'tasksDone', 'tasksPlanned',
  // habits (flattened)
  'workout', 'faceWorkout', 'meditation', 'english', 'reading',
  'projectAI', 'projectSpace', 'healthyFood', 'posted', 'consumed', 'hairCare', 'skinCare',
  // reflection
  'wentWell', 'improve', 'journal',
  // workout summary (from the Gym tab)
  'workoutsDone', 'workoutDetail',
  // deep log — mind & wellbeing
  'focus', 'productivity', 'clarity', 'motivation',
  'stress', 'anxiety', 'happiness', 'meditationMin', 'gratitude',
  // deep log — health
  'sleepQuality', 'water', 'caffeine', 'weight', 'meals',
  // deep log — work
  'efficiency', 'workSatisfaction', 'workHours', 'meetings', 'goalsAchieved',
  // deep log — learning
  'retention', 'codeLines', 'papers', 'topics', 'newConcepts', 'crossDomain',
  // deep log — finance
  'financialStress', 'income', 'expenses', 'savings',
  // deep log — digital
  'screenTime', 'socialMedia',
  // deep log — growth
  'lifeSatisfaction', 'purposeClarity', 'keyInsight', 'breakthrough', 'priorities',
  // time tracker summary (per-activity totals for the day)
  'timeSummary',
  // weekly
  'weekWins', 'weekFocus',
  // grooming / care routines (tick lists)
  'hairRoutine', 'skinRoutine',
  // tasks open on this date (carried until completed)
  'tasks'
];

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.type === 'reminders') return saveReminders_(data.items || []);
    if (data.type === 'notes') return saveList_('Notes', ['text', 'color', 'created'], data.items || []);
    if (data.type === 'timelog') return saveTimelog_(data.items || []);
    if (data.type === 'events') return saveList_('Events', ['date', 'time', 'label', 'alarm'], data.items || []);
    if (data.type === 'docs') return saveList_('Articles', ['title', 'updated', 'text'], data.items || []);
    if (data.type === 'state') return saveState_(e.postData.contents);
    var sheet = getSheet_();
    flatten_(data);
    var row = COLUMNS.map(function (k) { return data[k] !== undefined && data[k] !== null ? text_(data[k]) : ''; });

    // Upsert by date (column 1). Guard against an empty sheet (header only).
    var lastRow = sheet.getLastRow();
    var found = -1;
    if (lastRow > 1) {
      var dates = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < dates.length; i++) {
        if (ymd_(dates[i][0]) === String(data.date)) { found = i + 2; break; }
      }
    }
    if (found > 0) sheet.getRange(found, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  // Multi-device pull: returns the full app state. Uses JSONP (?callback=) to dodge CORS.
  if (e && e.parameter && e.parameter.type === 'pull') {
    var raw = readState_();              // the exact JSON string the app last pushed (or '{}')
    if (e.parameter.callback) {
      // The version rides as a second argument, so the state itself is never parsed here. A
      // script from before versions passes one argument, which is how the app tells it is old.
      return ContentService.createTextOutput(e.parameter.callback + '(' + raw + ',' + JSON.stringify({ script: SCRIPT_VERSION }) + ')')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(raw).setMimeType(ContentService.MimeType.JSON);
  }
  return json_({ ok: true, msg: 'Daily Pulse sync is live.', script: SCRIPT_VERSION });
}

// Full-state snapshot for device sync, stored chunked in a hidden "_State" tab.
// Each piece is cut where the next one starts safely. Sheets reads a cell value starting with
// = + or - as a formula (#ERROR!) and drops a leading ', so a piece starting with one came back
// changed and every pull after it got broken JSON. The JSON is full of "-" (every date), so with
// a few pieces that was likely, not rare. Pieces are still plain text joined in order, so
// readState_ and anything already stored are unchanged.
function saveState_(jsonStr) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('_State') || ss.insertSheet('_State');
  sh.clear();
  var rows = [], i = 0;
  while (i < jsonStr.length) {
    var j = cut_(jsonStr, i);
    rows.push([jsonStr.substring(i, j)]);
    i = j;
  }
  if (rows.length) sh.getRange(1, 1, rows.length, 1).setValues(rows);
  try { sh.hideSheet(); } catch (_) {}
  return json_({ ok: true, bytes: jsonStr.length });
}
// Where the piece starting at i ends: about 45000 characters on, never past the 50000 a cell
// holds, and only where neither side of the cut is something Sheets would change.
function cut_(s, i) {
  var n = s.length, j;
  // Never between the two halves of an emoji either: each half alone is not a character, and
  // the halves come back as two replacement marks.
  var safe = function (k) { return k >= n || (!/[=+\-@'\s\uDC00-\uDFFF]/.test(s.charAt(k)) && !/\s/.test(s.charAt(k - 1))); };
  for (j = Math.min(i + 45000, n); j <= Math.min(i + 49000, n); j++) if (safe(j)) return j;
  for (j = i + 44999; j > i; j--) if (safe(j)) return j;
  return Math.min(i + 45000, n);
}
function readState_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('_State');
  if (!sh || sh.getLastRow() === 0) return '{}';
  var vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  return vals.map(function (r) { return r[0]; }).join('') || '{}';
}

// Reminders → a dedicated "Reminders" tab (rewritten each time)
function saveReminders_(items) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Reminders') || ss.insertSheet('Reminders');
  sh.clear();
  sh.appendRow(['time', 'label', 'enabled']);
  sh.setFrozenRows(1);
  items.forEach(function (r) { sh.appendRow([r.time || '', text_(r.label || ''), r.enabled ? 'Yes' : 'No']); });
  return json_({ ok: true, count: items.length });
}

// Time tracker → a "Time Log" tab, one row per activity block (rewritten each time).
// Blocks that cross midnight arrive already split per day by the app.
function saveTimelog_(items) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Time Log') || ss.insertSheet('Time Log');
  sh.clear();
  var header = ['date', 'activity', 'start', 'end', 'duration', 'hours'];
  sh.getRange(1, 1, 1, header.length).setValues([header]);
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('@');   // keep dates as plain text
  var rows = items.map(function (s) {
    return [s.date || '', text_(s.activity || ''), s.start || '', s.end || '', s.duration || '', s.hours || ''];
  });
  if (rows.length) sh.getRange(2, 1, rows.length, header.length).setValues(rows);
  return json_({ ok: true, count: rows.length });
}

// Generic: rewrite a tab from a list of objects (used by Notes).
function saveList_(sheetName, cols, items) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
  sh.clear();
  sh.appendRow(cols);
  sh.setFrozenRows(1);
  items.forEach(function (it) { sh.appendRow(cols.map(function (c) { return it[c] !== undefined && it[c] !== null ? text_(it[c]) : ''; })); });
  return json_({ ok: true, count: items.length });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) { sheet = ss.insertSheet(SHEET_NAME); }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS);
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('@'); // keep dates as plain text
  }
  return sheet;
}

// Normalize a date cell (string or auto-parsed Date) back to YYYY-MM-DD
function ymd_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return v.getFullYear() + '-' + ('0' + (v.getMonth() + 1)).slice(-2) + '-' + ('0' + v.getDate()).slice(-2);
  }
  return String(v);
}

// Flatten nested objects (habits, topics) onto the top level
function flatten_(data) {
  // habits -> one Yes/'' column per habit key
  if (data.habits && typeof data.habits === 'object') {
    Object.keys(data.habits).forEach(function (k) { data[k] = data.habits[k] ? 'Yes' : ''; });
    delete data.habits;
  }
  // any remaining tick-group object (topics, hairRoutine, skinRoutine, …) -> comma list of ticked items
  Object.keys(data).forEach(function (k) {
    var v = data[k];
    if (v && typeof v === 'object' && !(v instanceof Array)) {
      data[k] = Object.keys(v).filter(function (x) { return v[x]; }).join(', ');
    }
  });
}

// Text you typed, kept as text. Sheets reads a value starting with = + or - as a formula, so a
// journal or note written as "- ran 5k" showed as #ERROR! in the sheet. A leading apostrophe
// marks it as text and is not shown in the cell.
function text_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
