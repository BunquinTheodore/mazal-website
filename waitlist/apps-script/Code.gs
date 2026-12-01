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
 * D currency, E result, F to T answers 1 to 15, U result email sent, V status.
 * Income is never sent to this script and has no column.
 */
var SHEET_NAME = 'Waitlist';
var CHECK_SHEET_NAME = 'Money Check';
var QUESTION_COUNT = 15;

var WAITLIST_COLUMNS = { email: 2, emailed: 4, status: 5 };
var CHECK_COLUMNS = { email: 3, emailed: 6 + QUESTION_COUNT, status: 7 + QUESTION_COUNT };

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var data = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || data.secret !== secret) return reply({ ok: false, error: 'forbidden' });

    var email = String(data.email || '').trim().toLowerCase();
    if (!email) return reply({ ok: false, error: 'email required' });

    var book = SpreadsheetApp.getActive();
    if (data.action === 'add') return reply(addSignup(book, email, data));
    if (data.action === 'mark') return reply(markSignup(book, email, data));
    if (data.action === 'checkAdd') return reply(addCheck(book, email, data));
    if (data.action === 'checkMark') return reply(markCheck(book, email, data));
    if (data.action === 'unsubscribe') return reply(unsubscribe(book, email));
    return reply({ ok: false, error: 'unknown action' });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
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

/** One row per submission. Retaking the quiz never subscribes an address that has unsubscribed. */
function addCheck(book, email, data) {
  var status = hasUnsubscribed(book, email) ? 'unsubscribed' : 'subscribed';
  var sheet = checkSheet(book);
  var answers = data.answers || [];
  var row = [new Date().toISOString(), safeCell(data.firstName), safeCell(email), safeCell(data.currency), safeCell(data.result)];
  for (var i = 0; i < QUESTION_COUNT; i++) row.push(safeCell(answers[i]));
  row.push('pending', status);
  sheet.appendRow(row);
  return { ok: true };
}

/** Marks the newest row for the address, which is the submission just saved. */
function markCheck(book, email, data) {
  var sheet = book.getSheetByName(CHECK_SHEET_NAME);
  var rows = findRows(sheet, CHECK_COLUMNS.email, email);
  if (!rows.length) return { ok: false, error: 'not found' };
  sheet.getRange(rows[rows.length - 1], CHECK_COLUMNS.emailed).setValue(data.emailed ? 'yes' : 'no');
  return { ok: true };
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
  return sheet;
}

function checkHeader() {
  var header = ['Date (UTC)', 'First name', 'Email', 'Currency', 'Result'];
  for (var i = 1; i <= QUESTION_COUNT; i++) header.push('Q' + i);
  header.push('Result email sent', 'Status');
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
