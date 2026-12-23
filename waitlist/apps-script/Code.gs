/**
 * MAZAL waitlist webhook. Bound to the "MAZAL Waitlist (DO NOT DELETE)" Google Sheet.
 *
 * Setup (once):
 * 1. Open the sheet, Extensions > Apps Script, paste this file, save.
 * 2. Project Settings > Script Properties > add SECRET = a long random string
 *    (the same value goes in the site's SHEETS_WEBHOOK_SECRET env var).
 * 3. Deploy > New deployment > type Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *    Copy the web app URL into the site's SHEETS_WEBHOOK_URL env var.
 *
 * After changing this file: Deploy > Manage deployments > edit > Version: New version > Deploy.
 * That keeps the same web app URL.
 *
 * "Waitlist" columns: A signed up (UTC), B email, C source, D welcome email sent, E status.
 * "Money Check" columns (created on first use): A date (UTC), B first name, C email,
 * D currency, E result, F to T answers 1 to 15, U confirmation email sent, V status, W confirmed
 * (yes or no, a missing value counts as no), X source (which link brought the visitor: a short tag
 * like home-hero, or direct). One row per inbox, updated by a retake until it is confirmed. A confirmed row is
 * never changed: a retake after it gets a row of its own, which has to be confirmed again. A retake with a real tag
 * replaces the stored one, a retake with no tag keeps it. Columns W and X get their header automatically on an
 * older sheet.
 * Income is never sent to this script and has no column.
 * "Funnel" columns (created on first use): A date (UTC, YYYY-MM-DD, kept as text), B source,
 * C event (start, gate, result or confirmed), D count. One row per date, source and event, anonymous:
 * no address, income or person id is ever stored there.
 *
 * The funnel action takes its own lock (the document lock), not the script lock lead writes use, and answers
 * busy if it cannot get it within 5 seconds. A count only searches the newest 500 Funnel rows. One day has at most
 * 200 of them: after that a new tag is counted as direct.
 * Actions: add, mark, checkUpsert, checkMark, checkConfirm, unsubscribe, funnel. funnel adds one to a
 * counter and needs no email. Redeploy as a new version after pasting this file.
 */
var SHEET_NAME = 'Waitlist';
var CHECK_SHEET_NAME = 'Money Check';
var FUNNEL_SHEET_NAME = 'Funnel';
var FUNNEL_EVENTS = ['start', 'gate', 'result', 'confirmed'];
var DIRECT_SOURCE = 'direct';
/** Same rule as sanitizeSource in lib/moneyCheck/source.ts. */
var SOURCE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,29}$/;
var QUESTION_COUNT = 15;
/** A confirmation email sent this recently is not sent again. Mirrors CONFIRMATION_WINDOW_MS in lib/localSheet.ts. */
var CONFIRMATION_WINDOW_MS = 30 * 60 * 1000;
var GENERIC_ERROR = { ok: false, error: 'error' };
var BUSY_ERROR = { ok: false, error: 'busy' };
/** Lead writes wait up to this long for the script lock. */
var LEAD_LOCK_WAIT_MS = 20000;
/** The anonymous funnel counter has its own lock and gives up quickly, so a burst of beacons cannot hold up lead saves. */
var FUNNEL_LOCK_WAIT_MS = 5000;
/** Only the most recent rows of the Funnel sheet are searched: today's counters are always written last. */
var FUNNEL_SEARCH_ROWS = 500;
/** Far more than our own links ever need. Mirrors FUNNEL_ROWS_PER_DAY in lib/localSheet.ts. */
var FUNNEL_ROWS_PER_DAY = 200;
var TEXT_FORMAT = '@';
/** Mail services where name+anything reaches the inbox of name. Mirrors lib/mailbox.ts. */
var PLUS_TAG_DOMAINS = ['gmail.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'pm.me', 'fastmail.com'];

var FUNNEL_COLUMNS = { source: 2 };
var WAITLIST_COLUMNS = { email: 2, emailed: 4, status: 5 };
var CHECK_COLUMNS = { email: 3, emailed: 6 + QUESTION_COUNT, status: 7 + QUESTION_COUNT, confirmed: 8 + QUESTION_COUNT, source: 9 + QUESTION_COUNT };

function doPost(e) {
  // Parse and check the secret before taking the lock, so a bad caller can never queue up behind real ones.
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    console.error(err);
    return reply(GENERIC_ERROR);
  }
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!data || typeof data !== 'object' || !secret || !safeEqual(data.secret, secret)) return reply({ ok: false, error: 'forbidden' });
  } catch (err) {
    console.error(err);
    return reply(GENERIC_ERROR);
  }

  var isFunnel = data.action === 'funnel';
  // The funnel counter only touches the Funnel sheet, so it takes the document lock and never the script
  // lock that lead writes use. The two cannot block each other.
  var lock = isFunnel ? LockService.getDocumentLock() : LockService.getScriptLock();
  try {
    try {
      lock.waitLock(isFunnel ? FUNNEL_LOCK_WAIT_MS : LEAD_LOCK_WAIT_MS);
    } catch (waitErr) {
      if (isFunnel) return reply(BUSY_ERROR);
      throw waitErr;
    }
    return reply(handle(data));
  } catch (err) {
    // The real error stays in the script log. The caller only ever sees a generic one.
    console.error(err);
    return reply(GENERIC_ERROR);
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {
      // The lock was never taken.
    }
  }
}

function handle(data) {
  // The funnel counter is anonymous and has no address, so it is handled before the address check.
  if (data && data.action === 'funnel') return countFunnel(SpreadsheetApp.getActive(), data);
  var email = String(data.email || '').trim().toLowerCase();
  if (!email) return { ok: false, error: 'email required' };

  var book = SpreadsheetApp.getActive();
  if (data.action === 'add') return addSignup(book, email, data);
  if (data.action === 'mark') return markSignup(book, email, data);
  if (data.action === 'checkUpsert') return upsertCheck(book, email, data);
  if (data.action === 'checkMark') return markCheck(book, email, data);
  if (data.action === 'checkConfirm') return confirmCheck(book, email, data);
  if (data.action === 'unsubscribe') return unsubscribe(book, email);
  return { ok: false, error: 'unknown action' };
}

/** Compares without stopping at the first different character, so timing reveals nothing about the secret. */
function safeEqual(given, expected) {
  var a = String(given === undefined || given === null ? '' : given);
  var b = String(expected);
  var diff = a.length ^ b.length;
  var length = Math.max(a.length, b.length);
  for (var i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function addSignup(book, email, data) {
  var sheet = book.getSheetByName(SHEET_NAME);
  if (findRows(sheet, WAITLIST_COLUMNS.email, email).length) return { ok: true, duplicate: true };
  sheet.appendRow([new Date().toISOString(), safeCell(email), safeCell(data.source), 'pending', 'subscribed']);
  return { ok: true, duplicate: false };
}

function markSignup(book, email, data) {
  var sheet = book.getSheetByName(SHEET_NAME);
  var rows = findRows(sheet, WAITLIST_COLUMNS.email, email);
  if (!rows.length) return { ok: false, error: 'not found' };
  sheet.getRange(rows[0], WAITLIST_COLUMNS.emailed).setValue(data.emailed ? 'yes' : 'no');
  return { ok: true };
}

/**
 * One row per inbox. A repeat submission updates the newest row: date, first name, currency, result and
 * answers, and asks for a fresh confirmation. A row its owner confirmed is left alone, and the repeat gets a new
 * row. The confirmation email counts as sent when it was marked sent less than thirty minutes ago, so a retry is
 * not mailed twice. Retaking the quiz never subscribes an address that has unsubscribed.
 */
function upsertCheck(book, email, data) {
  var status = hasUnsubscribed(book, email) ? 'unsubscribed' : 'subscribed';
  var sheet = checkSheet(book);
  var rows = findRows(sheet, CHECK_COLUMNS.email, email);
  var existing = rows.length ? sheet.getRange(rows[rows.length - 1], 1, 1, CHECK_COLUMNS.source).getValues()[0] : null;
  var recentlyEmailed = existing !== null && wasEmailedRecently(existing);
  var mayUpdate = existing !== null && existing[CHECK_COLUMNS.confirmed - 1] !== 'yes';

  var answers = data.answers || [];
  var row = [new Date().toISOString(), safeCell(data.firstName), safeCell(email), safeCell(data.currency), safeCell(data.result)];
  for (var i = 0; i < QUESTION_COUNT; i++) row.push(safeCell(answers[i]));
  row.push(recentlyEmailed ? 'yes' : 'pending', status, 'no', chooseSource(data.source, existing));

  if (mayUpdate) {
    textCell(sheet, rows[rows.length - 1], CHECK_COLUMNS.source);
    sheet.getRange(rows[rows.length - 1], 1, 1, row.length).setValues([row]);
  } else {
    textCell(sheet, sheet.getLastRow() + 1, CHECK_COLUMNS.source);
    sheet.appendRow(row);
  }
  return { ok: true, duplicate: existing !== null, status: status, recentlyEmailed: recentlyEmailed };
}

/** A real tag from this request wins. Otherwise the tag already stored for the address stays. */
function chooseSource(given, existing) {
  var tag = cleanSource(given);
  if (tag !== DIRECT_SOURCE || existing === null) return tag;
  return cleanSource(existing[CHECK_COLUMNS.source - 1]);
}

function cleanSource(value) {
  // Sheets may hand back a number or a date for a tag like 2024, so compare the text form of whatever is stored.
  var text = value === undefined || value === null ? '' : String(value).replace(/^'/, '').toLowerCase();
  return SOURCE_PATTERN.test(text) ? text : DIRECT_SOURCE;
}

function wasEmailedRecently(row) {
  if (row[CHECK_COLUMNS.emailed - 1] !== 'yes') return false;
  var written = row[0];
  var time = written && typeof written.getTime === 'function' ? written.getTime() : Date.parse(String(written));
  return !isNaN(time) && Date.now() - time < CONFIRMATION_WINDOW_MS;
}

/** Marks the newest row for the address, which is the submission just saved. */
function markCheck(book, email, data) {
  var sheet = book.getSheetByName(CHECK_SHEET_NAME);
  var rows = findRows(sheet, CHECK_COLUMNS.email, email);
  if (!rows.length) return { ok: false, error: 'not found' };
  sheet.getRange(rows[rows.length - 1], CHECK_COLUMNS.emailed).setValue(data.emailed ? 'yes' : 'no');
  return { ok: true };
}

/**
 * Marks the newest row for the address confirmed, or with confirmed false not confirmed again (after a
 * failed send). Answers with what the result email needs. An unsubscribed address is never marked.
 * The first call for a row answers alreadyConfirmed false, every later one true, so the result email is
 * sent once.
 */
function confirmCheck(book, email, data) {
  var sheet = book.getSheetByName(CHECK_SHEET_NAME);
  var rows = findRows(sheet, CHECK_COLUMNS.email, email);
  if (!rows.length) return { ok: false, error: 'not found' };
  if (hasUnsubscribed(book, email)) return { ok: true, status: 'unsubscribed' };
  var rowNumber = rows[rows.length - 1];
  var values = sheet.getRange(rowNumber, 1, 1, CHECK_COLUMNS.source).getValues()[0];
  var alreadyConfirmed = values[CHECK_COLUMNS.confirmed - 1] === 'yes';
  sheet.getRange(rowNumber, CHECK_COLUMNS.confirmed).setValue(data.confirmed ? 'yes' : 'no');
  return {
    ok: true,
    status: 'subscribed',
    alreadyConfirmed: alreadyConfirmed,
    firstName: String(values[1]).replace(/^'/, ''),
    result: String(values[4]),
    answers: values.slice(5, 5 + QUESTION_COUNT).map(String),
    source: cleanSource(values[CHECK_COLUMNS.source - 1])
  };
}

/** Marks the address in both sheets, and succeeds if either one has it. */
function unsubscribe(book, email) {
  var found = 0;
  sheetLayouts(book).forEach(function (layout) {
    findRows(layout.sheet, layout.columns.email, email).forEach(function (row) {
      layout.sheet.getRange(row, layout.columns.status).setValue('unsubscribed');
      found++;
    });
  });
  return found ? { ok: true } : { ok: false, error: 'not found' };
}

function hasUnsubscribed(book, email) {
  return sheetLayouts(book).some(function (layout) {
    return findRows(layout.sheet, layout.columns.email, email).some(function (row) {
      return layout.sheet.getRange(row, layout.columns.status, 1, 1).getValues()[0][0] === 'unsubscribed';
    });
  });
}

function sheetLayouts(book) {
  return [
    { sheet: book.getSheetByName(SHEET_NAME), columns: WAITLIST_COLUMNS },
    { sheet: book.getSheetByName(CHECK_SHEET_NAME), columns: CHECK_COLUMNS }
  ];
}

function checkSheet(book) {
  var sheet = book.getSheetByName(CHECK_SHEET_NAME) || book.insertSheet(CHECK_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(checkHeader());
    sheet.setFrozenRows(1);
  }
  // A sheet made before the confirm flow or the source tag has no header for the newer columns.
  var confirmedHeader = sheet.getRange(1, CHECK_COLUMNS.confirmed, 1, 1);
  if (!confirmedHeader.getValues()[0][0]) confirmedHeader.setValue('Confirmed');
  var sourceHeader = sheet.getRange(1, CHECK_COLUMNS.source, 1, 1);
  if (!sourceHeader.getValues()[0][0]) {
    sourceHeader.setValue('Source');
    textColumn(sheet, CHECK_COLUMNS.source);
  }
  return sheet;
}

/**
 * Adds one to the counter for today (UTC), the source and the event, or starts it at one.
 * The event must be one of FUNNEL_EVENTS and the source is cleaned again here. The date is written
 * as text with a leading apostrophe so Sheets does not turn it into a date value.
 */
function countFunnel(book, data) {
  var event = String(data.event || '');
  if (FUNNEL_EVENTS.indexOf(event) < 0) return { ok: false, error: 'unknown event' };
  var source = cleanSource(data.source);
  var day = new Date().toISOString().slice(0, 10);
  var sheet = funnelSheet(book);
  var last = sheet.getLastRow();
  // Today's rows are written last, so only the newest rows can hold today's counter.
  var first = Math.max(2, last - FUNNEL_SEARCH_ROWS + 1);
  var lines = last >= 2 ? sheet.getRange(first, 1, last - first + 1, 4).getValues() : [];
  var index = funnelIndex(lines, day, source, event);
  if (index < 0 && countDay(lines, day) >= FUNNEL_ROWS_PER_DAY) {
    source = DIRECT_SOURCE;
    index = funnelIndex(lines, day, source, event);
  }
  if (index >= 0) {
    sheet.getRange(first + index, 4).setValue((Number(lines[index][3]) || 0) + 1);
    return { ok: true };
  }
  textCell(sheet, last + 1, FUNNEL_COLUMNS.source);
  sheet.appendRow(["'" + day, safeCell(source), event, 1]);
  return { ok: true };
}

/** Where the counter for the day, source and event is, or -1. Sheets may hand back a tag like 2024 as a number. */
function funnelIndex(lines, day, source, event) {
  for (var i = 0; i < lines.length; i++) {
    if (plain(lines[i][0]) === day && plain(lines[i][1]) === source && String(lines[i][2]) === event) return i;
  }
  return -1;
}

function countDay(lines, day) {
  return lines.filter(function (line) { return plain(line[0]) === day; }).length;
}

/** The text of a cell without the apostrophe that marks it as text. */
function plain(value) {
  return String(value).replace(/^'/, '');
}

function funnelSheet(book) {
  var sheet = book.getSheetByName(FUNNEL_SHEET_NAME) || book.insertSheet(FUNNEL_SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Date (UTC)', 'Source', 'Event', 'Count']);
    sheet.setFrozenRows(1);
    textColumn(sheet, FUNNEL_COLUMNS.source);
  }
  return sheet;
}

/** Keeps a whole Source column as plain text, so a tag like 2024 or 1e3 is never turned into a number or a date. */
function textColumn(sheet, column) {
  sheet.getRange(1, column, sheet.getMaxRows(), 1).setNumberFormat(TEXT_FORMAT);
}

/** The same for one cell, set before it is written, which also covers sheets made before this was added. */
function textCell(sheet, row, column) {
  sheet.getRange(row, column, 1, 1).setNumberFormat(TEXT_FORMAT);
}

function checkHeader() {
  var header = ['Date (UTC)', 'First name', 'Email', 'Currency', 'Result'];
  for (var i = 1; i <= QUESTION_COUNT; i++) header.push('Q' + i);
  header.push('Confirmation email sent', 'Status', 'Confirmed', 'Source');
  return header;
}

/** One name for every spelling of an inbox: no +tag where the service supports them, and no dots for Gmail. */
function mailbox(address) {
  var email = plain(address).toLowerCase();
  var at = email.lastIndexOf('@');
  var name = email.slice(0, Math.max(at, 0));
  var domain = email.slice(at + 1).replace(/^googlemail\.com$/, 'gmail.com');
  if (PLUS_TAG_DOMAINS.indexOf(domain) >= 0) name = name.split('+')[0];
  if (domain === 'gmail.com') name = name.replace(/\./g, '');
  return name ? name + '@' + domain : email;
}

/** Row numbers holding the inbox, in any spelling, oldest first. An absent or empty sheet has none. */
function findRows(sheet, column, email) {
  if (!sheet) return [];
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var values = sheet.getRange(2, column, last - 1, 1).getValues();
  var wanted = mailbox(email);
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    if (mailbox(values[i][0]) === wanted) rows.push(i + 2);
  }
  return rows;
}

/**
 * Stops spreadsheet formula injection: a value starting with = + - @, a tab or a line break
 * gets a leading apostrophe, so it is kept as plain text. Use it for every user supplied cell.
 */
function safeCell(value) {
  var text = value === undefined || value === null ? '' : String(value);
  return /^[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
