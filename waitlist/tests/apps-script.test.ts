/** Runs apps-script/Code.gs against an in-memory stand-in for the Google services it uses. */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const SOURCE = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
const SECRET = 's3cret';

/** Like Sheets, a leading apostrophe marks a cell as text and is not part of its value. */
const stored = (value: unknown) => (typeof value === 'string' ? value.replace(/^'/, '') : value);

/** Text that Sheets would turn into a number (2024, 1e3) when its cell is not formatted as plain text. */
const NUMBER_LOOKING = /^\d+(\.\d+)?(e\d+)?$/i;

function fakeSheet(initial: unknown[][] = []) {
  const rows = initial.map((row) => [...row]);
  const raw: unknown[][] = [];
  const textRanges: { row: number; col: number; numRows: number; numCols: number }[] = [];
  const formatCalls: string[] = [];
  const isText = (row: number, col: number) =>
    textRanges.some((r) => row >= r.row && row < r.row + r.numRows && col >= r.col && col < r.col + r.numCols);
  /** An apostrophe marks text. Otherwise number looking text becomes a number, unless the cell is plain text. */
  const store = (value: unknown, row: number, col: number) => {
    if (typeof value === 'string' && !value.startsWith("'") && !isText(row, col) && NUMBER_LOOKING.test(value)) return Number(value);
    return stored(value);
  };
  return {
    rows,
    raw,
    formatCalls,
    isText,
    getLastRow: () => rows.length,
    getMaxRows: () => rows.length + 1000,
    setFrozenRows: () => undefined,
    appendRow: (row: unknown[]) => {
      raw.push([...row]);
      rows.push(row.map((value, j) => store(value, rows.length + 1, j + 1)));
    },
    getRange: (row: number, col: number, numRows = 1, numCols = 1) => ({
      getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => r.slice(col - 1, col - 1 + numCols)),
      setNumberFormat: (format: string) => {
        formatCalls.push(`${format}@${row},${col}`);
        if (format === '@') textRanges.push({ row, col, numRows, numCols });
      },
      setValue: (value: unknown) => {
        rows[row - 1][col - 1] = store(value, row, col);
      },
      setValues: (values: unknown[][]) => {
        values.forEach((line, i) => {
          raw.push([...line]);
          line.forEach((value, j) => {
            rows[row - 1 + i][col - 1 + j] = store(value, row + i, col + j);
          });
        });
      },
    }),
  };
}

type Sheet = ReturnType<typeof fakeSheet>;

let sheets: Record<string, Sheet>;
let call: (data: Record<string, unknown>) => Record<string, unknown>;
let callRaw: (contents: string) => Record<string, unknown>;
let lockWaits: number;
let funnelLockWaits: number;
/** A lock held by someone else: its waitLock then fails like a timeout does. */
let heldLocks: { script: boolean; document: boolean };
let errors: unknown[];
let context: Record<string, unknown>;

beforeEach(() => {
  sheets = { Waitlist: fakeSheet([['Signed up', 'Email', 'Source', 'Welcome sent', 'Status']]) };
  lockWaits = 0;
  funnelLockWaits = 0;
  heldLocks = { script: false, document: false };
  errors = [];
  context = {
    console: { error: (...args: unknown[]) => errors.push(args) },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {
          if (heldLocks.script) throw new Error('Could not obtain lock');
          lockWaits += 1;
        },
        releaseLock: () => undefined,
      }),
      getDocumentLock: () => ({
        waitLock: () => {
          if (heldLocks.document) throw new Error('Could not obtain lock');
          funnelLockWaits += 1;
        },
        releaseLock: () => undefined,
      }),
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => SECRET }) },
    SpreadsheetApp: {
      getActive: () => ({
        getSheetByName: (name: string) => sheets[name] ?? null,
        insertSheet: (name: string) => (sheets[name] = fakeSheet()),
      }),
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (text: string) => ({
        text,
        setMimeType() {
          return this;
        },
      }),
    },
  };
  runInNewContext(SOURCE, context);
  const doPost = context.doPost as (e: unknown) => { text: string };
  callRaw = (contents) => JSON.parse(doPost({ postData: { contents } }).text);
  call = (data) => callRaw(JSON.stringify({ secret: SECRET, ...data }));
});

const ANSWERS = 'AACCBBAACAACACB'.split('');
const lead = {
  action: 'checkUpsert',
  firstName: 'Ana',
  email: 'ana@example.com',
  currency: 'USD',
  result: 'income',
  answers: ANSWERS,
};

describe('waitlist actions', () => {
  it('still rejects a wrong secret', () => {
    expect(call({ action: 'add', email: 'a@b.co', secret: 'x' })).toEqual({ ok: false, error: 'forbidden' });
  });

  it.each([SECRET.slice(0, -1), SECRET + 'x', '', 12345])('rejects the near miss secret %j', (secret) => {
    expect(call({ action: 'add', email: 'a@b.co', secret })).toEqual({ ok: false, error: 'forbidden' });
    expect(sheets.Waitlist.rows).toHaveLength(1);
  });

  it('adds once, reports duplicates and marks the welcome email', () => {
    expect(call({ action: 'add', email: 'a@b.co', source: 'site' })).toEqual({ ok: true, duplicate: false });
    expect(call({ action: 'add', email: 'a@b.co' })).toEqual({ ok: true, duplicate: true });
    expect(call({ action: 'mark', email: 'a@b.co', emailed: true })).toEqual({ ok: true });
    expect(sheets.Waitlist.rows[1].slice(1)).toEqual(['a@b.co', 'site', 'yes', 'subscribed']);
  });

  it('rejects unknown actions', () => {
    expect(call({ action: 'wipe', email: 'a@b.co' })).toEqual({ ok: false, error: 'unknown action' });
  });
});

describe('money check actions', () => {
  it('creates the sheet with a header row, then appends the lead', () => {
    expect(call(lead)).toEqual({ ok: true, duplicate: false, status: 'subscribed', recentlyEmailed: false });
    const [header, row] = sheets['Money Check'].rows;
    expect(header).toHaveLength(24);
    expect(header.slice(-2)).toEqual(['Confirmed', 'Source']);
    expect(header.slice(1, 5)).toEqual(['First name', 'Email', 'Currency', 'Result']);
    expect(row.slice(1)).toEqual(['Ana', 'ana@example.com', 'USD', 'income', ...ANSWERS, 'pending', 'subscribed', 'no', 'direct']);
    expect(String(row[0])).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('updates the existing row for the address instead of adding another', () => {
    call(lead);
    sheets['Money Check'].rows[1][0] = '2020-01-01T00:00:00.000Z';
    const again = call({ ...lead, firstName: 'Anna', currency: 'PHP', result: 'invest', answers: ANSWERS.map(() => 'D') });
    expect(again).toEqual({ ok: true, duplicate: true, status: 'subscribed', recentlyEmailed: false });
    const rows = sheets['Money Check'].rows;
    expect(rows).toHaveLength(2);
    expect(rows[1].slice(1)).toEqual(['Anna', 'ana@example.com', 'PHP', 'invest', ...ANSWERS.map(() => 'D'), 'pending', 'subscribed', 'no', 'direct']);
    expect(rows[1][0]).not.toBe('2020-01-01T00:00:00.000Z');
  });

  it('finds the row whatever the case of the address', () => {
    call(lead);
    expect(call({ ...lead, email: 'ANA@Example.com' })).toMatchObject({ duplicate: true });
    expect(sheets['Money Check'].rows).toHaveLength(2);
  });

  it('reports recentlyEmailed only within thirty minutes of a sent confirmation email', () => {
    call(lead);
    call({ action: 'checkMark', email: lead.email, emailed: true });
    expect(call(lead)).toMatchObject({ duplicate: true, recentlyEmailed: true });
    expect(sheets['Money Check'].rows[1][20]).toBe('yes');

    sheets['Money Check'].rows[1][0] = new Date(Date.now() - 29 * 60 * 1000).toISOString();
    expect(call(lead)).toMatchObject({ recentlyEmailed: true });
    call({ action: 'checkMark', email: lead.email, emailed: true });
    sheets['Money Check'].rows[1][0] = new Date(Date.now() - 31 * 60 * 1000).toISOString();
    expect(call(lead)).toMatchObject({ duplicate: true, recentlyEmailed: false });
    expect(sheets['Money Check'].rows[1][20]).toBe('pending');
  });

  it('does not report recentlyEmailed for a confirmation email that failed', () => {
    call(lead);
    call({ action: 'checkMark', email: lead.email, emailed: false });
    expect(call(lead)).toMatchObject({ recentlyEmailed: false });
  });

  it('keeps an unsubscribed address unsubscribed when it submits again', () => {
    call(lead);
    call({ action: 'unsubscribe', email: lead.email });
    expect(call(lead)).toMatchObject({ duplicate: true, status: 'unsubscribed' });
    expect(sheets['Money Check'].rows[1][21]).toBe('unsubscribed');
  });

  it('ignores any extra field such as income', () => {
    call({ ...lead, monthlyIncome: 987654 });
    expect(JSON.stringify(sheets['Money Check'].rows)).not.toContain('987654');
  });

  it('marks the newest row for the address', () => {
    call(lead);
    sheets['Money Check'].rows.push([...sheets['Money Check'].rows[1]]);
    expect(call({ action: 'checkMark', email: 'ana@example.com', emailed: true })).toEqual({ ok: true });
    expect(sheets['Money Check'].rows.slice(1).map((r) => r[20])).toEqual(['pending', 'yes']);
  });

  it('reports an address it cannot mark', () => {
    expect(call({ action: 'checkMark', email: 'no@b.co', emailed: true })).toEqual({ ok: false, error: 'not found' });
  });
});

describe('checkConfirm', () => {
  const confirm = (email = lead.email, confirmed = true) => call({ action: 'checkConfirm', email, confirmed });
  const confirmedCell = () => sheets['Money Check'].rows[1][22];

  it('marks the row, answers with what the result email needs and reports a repeat', () => {
    call(lead);
    expect(confirm()).toEqual({
      ok: true,
      status: 'subscribed',
      alreadyConfirmed: false,
      firstName: 'Ana',
      result: 'income',
      answers: ANSWERS,
      source: 'direct',
    });
    expect(confirmedCell()).toBe('yes');
    expect(confirm()).toMatchObject({ alreadyConfirmed: true });
  });

  it('can undo the mark, and treats a row without the column as not confirmed', () => {
    call(lead);
    confirm();
    confirm(lead.email, false);
    expect(confirmedCell()).toBe('no');
    sheets['Money Check'].rows[1].length = 22;
    expect(confirm()).toMatchObject({ alreadyConfirmed: false });
  });

  it('asks a repeat submission to confirm again', () => {
    call(lead);
    confirm();
    call({ ...lead, firstName: 'Anna' });
    expect(confirmedCell()).toBe('no');
    expect(confirm()).toMatchObject({ alreadyConfirmed: false, firstName: 'Anna' });
  });

  it('marks the newest row only', () => {
    call(lead);
    sheets['Money Check'].rows.push([...sheets['Money Check'].rows[1]]);
    confirm();
    expect(sheets['Money Check'].rows.slice(1).map((r) => r[22])).toEqual(['no', 'yes']);
  });

  it('never marks an unsubscribed address', () => {
    call(lead);
    call({ action: 'unsubscribe', email: lead.email });
    expect(confirm()).toEqual({ ok: true, status: 'unsubscribed' });
    expect(confirmedCell()).toBe('no');
  });

  it('reports an address it cannot find, and needs the secret', () => {
    expect(confirm('no@b.co')).toEqual({ ok: false, error: 'not found' });
    call(lead);
    expect(call({ action: 'checkConfirm', email: lead.email, confirmed: true, secret: 'x' })).toEqual({ ok: false, error: 'forbidden' });
    expect(confirmedCell()).toBe('no');
  });

  it('keeps a leading apostrophe added by the sheet out of the first name', () => {
    call({ ...lead, firstName: '=Ana' });
    expect(confirm()).toMatchObject({ firstName: '=Ana' });
  });

  it('adds the missing header to a sheet made before the confirm flow', () => {
    sheets['Money Check'] = fakeSheet([[...Array(22).fill('h')]]);
    call(lead);
    expect(sheets['Money Check'].rows[0][22]).toBe('Confirmed');
    expect(sheets['Money Check'].rows[0][23]).toBe('Source');
  });

  it('stores a clean source tag, and direct for a bad or missing one', () => {
    call({ ...lead, source: 'Home-Hero' });
    call({ ...lead, email: 'b@example.com', source: '=cmd|x' });
    call({ ...lead, email: 'c@example.com' });
    expect(sheets['Money Check'].rows.slice(1).map((r) => r[23])).toEqual(['home-hero', 'direct', 'direct']);
  });

  it('keeps a real tag on a retake with none, and replaces it with another real tag', () => {
    call({ ...lead, source: 'nav' });
    call(lead);
    expect(sheets['Money Check'].rows[1][23]).toBe('nav');
    call({ ...lead, source: 'home-cta' });
    expect(sheets['Money Check'].rows[1][23]).toBe('home-cta');
    expect(sheets['Money Check'].rows).toHaveLength(2);
  });

  it('answers the stored source on confirm', () => {
    call({ ...lead, source: 'home-path' });
    expect(confirm()).toMatchObject({ source: 'home-path' });
  });
});

describe('funnel action', () => {
  const funnelRows = () => sheets.Funnel.rows;
  const today = () => new Date().toISOString().slice(0, 10);

  it('creates the sheet with a header and counts per date, source and event', () => {
    expect(call({ action: 'funnel', event: 'start', source: 'nav' })).toEqual({ ok: true });
    call({ action: 'funnel', event: 'start', source: 'nav' });
    call({ action: 'funnel', event: 'gate', source: 'nav' });
    call({ action: 'funnel', event: 'start', source: 'Bad Tag' });
    expect(funnelRows()).toEqual([
      ['Date (UTC)', 'Source', 'Event', 'Count'],
      [today(), 'nav', 'start', 2],
      [today(), 'nav', 'gate', 1],
      [today(), 'direct', 'start', 1],
    ]);
  });

  it('needs no email, but needs the secret, checked before the lock', () => {
    expect(call({ action: 'funnel', event: 'start', source: 'nav', secret: 'x' })).toEqual({ ok: false, error: 'forbidden' });
    expect(lockWaits).toBe(0);
    expect(funnelLockWaits).toBe(0);
    expect(sheets.Funnel).toBeUndefined();
  });

  it('takes its own lock, not the script lock', () => {
    call({ action: 'funnel', event: 'start', source: 'nav' });
    expect(funnelLockWaits).toBe(1);
    expect(lockWaits).toBe(0);
  });

  it('is not blocked by a held script lock', () => {
    heldLocks.script = true;
    expect(call({ action: 'funnel', event: 'start', source: 'nav' })).toEqual({ ok: true });
  });

  it('does not block a lead write when its own lock is held', () => {
    heldLocks.document = true;
    expect(call(lead)).toMatchObject({ ok: true, duplicate: false });
    expect(sheets['Money Check'].rows).toHaveLength(2);
  });

  it('answers busy at once when it cannot get its lock, and writes nothing', () => {
    heldLocks.document = true;
    expect(call({ action: 'funnel', event: 'start', source: 'nav' })).toEqual({ ok: false, error: 'busy' });
    expect(sheets.Funnel).toBeUndefined();
  });

  it('a lead write that cannot get the script lock still answers the generic error', () => {
    heldLocks.script = true;
    expect(call(lead)).toEqual({ ok: false, error: 'error' });
  });

  it.each(['2024', '1e3'])('keeps the source %s as text in the Funnel sheet', (source) => {
    call({ action: 'funnel', event: 'start', source });
    call({ action: 'funnel', event: 'start', source });
    expect(sheets.Funnel.formatCalls.some((c) => c.startsWith('@@'))).toBe(true);
    expect(sheets.Funnel.isText(2, 2)).toBe(true);
    expect(sheets.Funnel.rows[1]).toEqual([today(), source, 'start', 2]);
  });

  it('keeps a number source of an older Funnel sheet as text, and still finds its row', () => {
    sheets.Funnel = fakeSheet([['Date (UTC)', 'Source', 'Event', 'Count'], [today(), 2024, 'start', 1]]);
    call({ action: 'funnel', event: 'start', source: '2024' });
    expect(sheets.Funnel.rows).toHaveLength(2);
    expect(sheets.Funnel.rows[1][3]).toBe(2);
    call({ action: 'funnel', event: 'gate', source: '2024' });
    expect(sheets.Funnel.rows[2]).toEqual([today(), '2024', 'gate', 1]);
    expect(sheets.Funnel.isText(3, 2)).toBe(true);
  });

  it('only searches the newest 500 rows, so an older row is not found and a new one is appended', () => {
    const header = ['Date (UTC)', 'Source', 'Event', 'Count'];
    const filler = Array.from({ length: 600 }, (_, i) => ['2020-01-01', `old${i}`, 'start', 1]);
    const oldToday = [today(), 'nav', 'start', 7];
    sheets.Funnel = fakeSheet([header, oldToday, ...filler]);
    call({ action: 'funnel', event: 'start', source: 'nav' });
    expect(sheets.Funnel.rows[1][3]).toBe(7);
    expect(sheets.Funnel.rows).toHaveLength(603);
    expect(sheets.Funnel.rows[602]).toEqual([today(), 'nav', 'start', 1]);
  });

  it('updates a row inside the newest 500 rows in place', () => {
    const header = ['Date (UTC)', 'Source', 'Event', 'Count'];
    const filler = Array.from({ length: 600 }, (_, i) => ['2020-01-01', `old${i}`, 'start', 1]);
    sheets.Funnel = fakeSheet([header, ...filler, [today(), 'nav', 'start', 4]]);
    call({ action: 'funnel', event: 'start', source: 'nav' });
    expect(sheets.Funnel.rows).toHaveLength(602);
    expect(sheets.Funnel.rows[601]).toEqual([today(), 'nav', 'start', 5]);
  });

  it('rejects an unknown event without touching the sheet', () => {
    expect(call({ action: 'funnel', event: '=1+1', source: 'nav' })).toEqual({ ok: false, error: 'unknown event' });
    expect(sheets.Funnel).toBeUndefined();
  });

  it('writes the date as text and never a formula, even for odd input', () => {
    call({ action: 'funnel', event: 'result', source: '=HYPERLINK("x")' });
    expect(sheets.Funnel.raw.map((r) => String(r[0]))).toContain("'" + today());
    expect(sheets.Funnel.raw.flat().filter((v) => typeof v === 'string' && /^[=+\-@]/.test(v))).toEqual([]);
  });
});

describe('source stays text on the Money Check sheet', () => {
  const SOURCE_COL = 24;
  it.each(['2024', '1e3'])('stores %s as a string and applies the plain text format', (source) => {
    call({ ...lead, source });
    const sheet = sheets['Money Check'];
    expect(sheet.formatCalls.some((c) => c.startsWith('@@'))).toBe(true);
    expect(sheet.isText(2, SOURCE_COL)).toBe(true);
    expect(sheet.rows[1][SOURCE_COL - 1]).toBe(source);
  });

  it('keeps the tag of an older sheet on a retake without one, and formats the cell before writing', () => {
    call({ ...lead, source: '2024' });
    const sheet = sheets['Money Check'];
    // An older sheet holds the tag as a number.
    sheet.rows[1][SOURCE_COL - 1] = 2024;
    call({ ...lead, source: 'direct' });
    expect(sheet.rows[1][SOURCE_COL - 1]).toBe('2024');
    expect(sheet.isText(2, SOURCE_COL)).toBe(true);
  });

  it('still protects formula looking tags', () => {
    call({ ...lead, source: '=1+1' });
    expect(sheets['Money Check'].rows[1][SOURCE_COL - 1]).toBe('direct');
  });
});

describe('unsubscribe', () => {
  it('marks the address in both sheets', () => {
    call({ action: 'add', email: 'ana@example.com' });
    call(lead);
    sheets['Money Check'].rows.push([...sheets['Money Check'].rows[1]]);
    expect(call({ action: 'unsubscribe', email: 'ana@example.com' })).toEqual({ ok: true });
    expect(sheets.Waitlist.rows[1][4]).toBe('unsubscribed');
    expect(sheets['Money Check'].rows.slice(1).map((r) => r[21])).toEqual(['unsubscribed', 'unsubscribed']);
  });

  it('succeeds when the address is only on the waitlist, with no quiz sheet yet', () => {
    call({ action: 'add', email: 'a@b.co' });
    expect(call({ action: 'unsubscribe', email: 'a@b.co' })).toEqual({ ok: true });
  });

  it('succeeds when the address only took the quiz, and keeps it unsubscribed on a retake', () => {
    call(lead);
    expect(call({ action: 'unsubscribe', email: 'ana@example.com' })).toEqual({ ok: true });
    expect(call(lead)).toMatchObject({ status: 'unsubscribed' });
    expect(sheets['Money Check'].rows[1][21]).toBe('unsubscribed');
  });

  it('reports an address found in neither sheet', () => {
    expect(call({ action: 'unsubscribe', email: 'no@b.co' })).toEqual({ ok: false, error: 'not found' });
  });
});

describe('formula injection', () => {
  const attacks = ['=1+1', '+1', '-1', '@sum', '\t=1', '\r=1', '\n=1'];

  it.each(attacks)('stores %j as text in every user supplied quiz cell', (attack) => {
    call({ ...lead, firstName: attack, currency: attack, result: attack, answers: ANSWERS.map(() => attack) });
    const row = sheets['Money Check'].raw[1];
    const userCells = [row[1], row[3], row[4], ...row.slice(5, 20)];
    userCells.forEach((cell) => expect(cell).toBe(`'${attack}`));
  });

  it.each(['=cmd@evil.com', '+a@b.co', '-a@b.co'])('stores the address %s as text and still finds it', (email) => {
    call({ action: 'add', email, source: '=HYPERLINK("x")' });
    call({ ...lead, email });
    expect(sheets.Waitlist.raw[0][1]).toBe(`'${email}`);
    expect(sheets.Waitlist.raw[0][2]).toBe('\'=HYPERLINK("x")');
    expect(sheets['Money Check'].raw[1][2]).toBe(`'${email}`);
    expect(call({ action: 'add', email })).toEqual({ ok: true, duplicate: true });
    expect(call({ action: 'unsubscribe', email })).toEqual({ ok: true });
  });
});

describe('request handling', () => {
  it('checks the secret before taking the script lock', () => {
    call({ action: 'add', email: 'a@b.co', secret: 'wrong' });
    expect(lockWaits).toBe(0);
    callRaw(JSON.stringify({ action: 'add', email: 'a@b.co' }));
    expect(lockWaits).toBe(0);
    call({ action: 'add', email: 'a@b.co' });
    expect(lockWaits).toBe(1);
  });

  it.each(['not json', '', 'null', '[1]'])('answers an error to the body %j, without taking the lock', (body) => {
    expect(callRaw(body)).toEqual({ ok: false, error: expect.stringMatching(/^(error|forbidden)$/) });
    expect(lockWaits).toBe(0);
  });

  it('replies with a generic error for an internal failure and logs the real one', () => {
    const spreadsheet = context.SpreadsheetApp as { getActive: () => unknown };
    spreadsheet.getActive = () => {
      throw new Error('secret internal detail');
    };
    const answer = call({ action: 'add', email: 'a@b.co' });
    expect(answer).toEqual({ ok: false, error: 'error' });
    expect(JSON.stringify(answer)).not.toContain('internal');
    expect(errors.flat().map(String).join(' ')).toContain('secret internal detail');
  });
});
