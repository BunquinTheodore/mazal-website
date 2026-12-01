/** Runs apps-script/Code.gs against an in-memory stand-in for the Google services it uses. */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const SOURCE = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
const SECRET = 's3cret';

/** Like Sheets, a leading apostrophe marks a cell as text and is not part of its value. */
const stored = (value: unknown) => (typeof value === 'string' ? value.replace(/^'/, '') : value);

function fakeSheet(initial: unknown[][] = []) {
  const rows = initial.map((row) => [...row]);
  const raw: unknown[][] = [];
  return {
    rows,
    raw,
    getLastRow: () => rows.length,
    setFrozenRows: () => undefined,
    appendRow: (row: unknown[]) => {
      raw.push([...row]);
      rows.push(row.map(stored));
    },
    getRange: (row: number, col: number, numRows = 1) => ({
      getValues: () => rows.slice(row - 1, row - 1 + numRows).map((r) => [r[col - 1]]),
      setValue: (value: unknown) => {
        rows[row - 1][col - 1] = stored(value);
      },
    }),
  };
}

type Sheet = ReturnType<typeof fakeSheet>;

let sheets: Record<string, Sheet>;
let call: (data: Record<string, unknown>) => Record<string, unknown>;

beforeEach(() => {
  sheets = { Waitlist: fakeSheet([['Signed up', 'Email', 'Source', 'Welcome sent', 'Status']]) };
  const context: Record<string, unknown> = {
    LockService: { getScriptLock: () => ({ waitLock: () => undefined, releaseLock: () => undefined }) },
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
  call = (data) =>
    JSON.parse(doPost({ postData: { contents: JSON.stringify({ secret: SECRET, ...data }) } }).text);
});

const ANSWERS = 'AACCBBAACAACACB'.split('');
const lead = {
  action: 'checkAdd',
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
    expect(call(lead)).toEqual({ ok: true });
    const [header, row] = sheets['Money Check'].rows;
    expect(header).toHaveLength(22);
    expect(header.slice(1, 5)).toEqual(['First name', 'Email', 'Currency', 'Result']);
    expect(row.slice(1)).toEqual(['Ana', 'ana@example.com', 'USD', 'income', ...ANSWERS, 'pending', 'subscribed']);
    expect(String(row[0])).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    call(lead);
    expect(sheets['Money Check'].rows).toHaveLength(3);
  });

  it('ignores any extra field such as income', () => {
    call({ ...lead, monthlyIncome: 987654 });
    expect(JSON.stringify(sheets['Money Check'].rows)).not.toContain('987654');
  });

  it('marks the newest row for the address', () => {
    call(lead);
    call(lead);
    expect(call({ action: 'checkMark', email: 'ana@example.com', emailed: true })).toEqual({ ok: true });
    expect(sheets['Money Check'].rows.slice(1).map((r) => r[20])).toEqual(['pending', 'yes']);
  });

  it('reports an address it cannot mark', () => {
    expect(call({ action: 'checkMark', email: 'no@b.co', emailed: true })).toEqual({ ok: false, error: 'not found' });
  });
});

describe('unsubscribe', () => {
  it('marks the address in both sheets', () => {
    call({ action: 'add', email: 'ana@example.com' });
    call(lead);
    call(lead);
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
    call(lead);
    expect(sheets['Money Check'].rows[2][21]).toBe('unsubscribed');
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
