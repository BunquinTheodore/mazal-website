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
 * (yes or no, a missing value counts as no). One row per address.
 * Income is never sent to this script and has no column.
 *
 * Actions: add, mark, checkUpsert, checkMark, checkConfirm, unsubscribe. checkConfirm is new with the
 * "show the result, email only on confirm" flow: redeploy as a new version after pasting this file.
 */
var SHEET_NAME = 'Waitlist';
var CHECK_SHEET_NAME = 'Money Check';
var QUESTION_COUNT = 15;
/** A confirmation email sent this recently is not sent again. Mirrors CONFIRMATION_WINDOW_MS in lib/localSheet.ts. */
var CONFIRMATION_WINDOW_MS = 30 * 60 * 1000;
var GENERIC_ERROR = { ok: false, error: 'error' };

var WAITLIST_COLUMNS = { email: 2, emailed: 4, status: 5 };
var CHECK_COLUMNS = { email: 3, emailed: 6 + QUESTION_COUNT, status: 7 + QUESTION_COUNT, confirmed: 8 + QUESTION_COUNT };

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

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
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
 * One row per address. A repeat submission updates the newest row: date, first name, currency, result and
 * answers, and asks for a fresh confirmation. The confirmation email counts as sent when it was marked sent
 * less than thirty minutes ago, so a retry is not mailed twice. Retaking the quiz never subscribes an
 * address that has unsubscribed.
 */
function upsertCheck(book, email, data) {
  var status = hasUnsubscribed(book, email) ? 'unsubscribed' : 'subscribed';
  var sheet = checkSheet(book);
  var rows = findRows(sheet, CHECK_COLUMNS.email, email);
  var existing = rows.length ? sheet.getRange(rows[rows.length - 1], 1, 1, CHECK_COLUMNS.status).getValues()[0] : null;
  var recentlyEmailed = existing !== null && wasEmailedRecently(existing);

  var answers = data.answers || [];
  var row = [new Date().toISOString(), safeCell(data.firstName), safeCell(email), safeCell(data.currency), safeCell(data.result)];
  for (var i = 0; i < QUESTION_COUNT; i++) row.push(safeCell(answers[i]));
  row.push(recentlyEmailed ? 'yes' : 'pending', status, 'no');

  if (existing) sheet.getRange(rows[rows.length - 1], 1, 1, row.length).setValues([row]);
  else sheet.appendRow(row);
  return { ok: true, duplicate: existing !== null, status: status, recentlyEmailed: recentlyEmailed };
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
  var values = sheet.getRange(rowNumber, 1, 1, CHECK_COLUMNS.confirmed).getValues()[0];
  var alreadyConfirmed = values[CHECK_COLUMNS.confirmed - 1] === 'yes';
  sheet.getRange(rowNumber, CHECK_COLUMNS.confirmed).setValue(data.confirmed ? 'yes' : 'no');
  return {
    ok: true,
    status: 'subscribed',
    alreadyConfirmed: alreadyConfirmed,
    firstName: String(values[1]).replace(/^'/, ''),
    result: String(values[4]),
    answers: values.slice(5, 5 + QUESTION_COUNT).map(String)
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
  // A sheet made before the confirm flow has no header for the last column.
  var confirmedHeader = sheet.getRange(1, CHECK_COLUMNS.confirmed, 1, 1);
  if (!confirmedHeader.getValues()[0][0]) confirmedHeader.setValue('Confirmed');
  return sheet;
}

function checkHeader() {
  var header = ['Date (UTC)', 'First name', 'Email', 'Currency', 'Result'];
  for (var i = 1; i <= QUESTION_COUNT; i++) header.push('Q' + i);
  header.push('Confirmation email sent', 'Status', 'Confirmed');
  return header;
}

/** Row numbers holding the address, oldest first. An absent or empty sheet has none. */
function findRows(sheet, column, email) {
  if (!sheet) return [];
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var values = sheet.getRange(2, column, last - 1, 1).getValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).replace(/^'/, '').toLowerCase() === email) rows.push(i + 2);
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
