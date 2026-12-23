/** Runs apps-script/Code.gs against an in-memory stand-in for the Google services it uses. */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const SOURCE = readFileSync(new URL('../../apps-script/Code.gs', import.meta.url), 'utf8');
export const SECRET = 's3cret';

/** Like Sheets, a leading apostrophe marks a cell as text and is not part of its value. */
const stored = (value: unknown) => (typeof value === 'string' ? value.replace(/^'/, '') : value);

/** Text that Sheets would turn into a number (2024, 1e3) when its cell is not formatted as plain text. */
const NUMBER_LOOKING = /^\d+(\.\d+)?(e\d+)?$/i;

export function fakeSheet(initial: unknown[][] = []) {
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

export type Sheet = ReturnType<typeof fakeSheet>;
type Answer = Record<string, unknown>;

/** A fresh copy of the script with an empty waitlist. */
export function startScript() {
  const sheets: Record<string, Sheet> = { Waitlist: fakeSheet([['Signed up', 'Email', 'Source', 'Welcome sent', 'Status']]) };
  const waits = { script: 0, document: 0 };
  /** A lock held by someone else: its waitLock then fails like a timeout does. */
  const heldLocks = { script: false, document: false };
  const errors: unknown[] = [];
  const lock = (name: 'script' | 'document') => () => ({
    waitLock: () => {
      if (heldLocks[name]) throw new Error('Could not obtain lock');
      waits[name] += 1;
    },
    releaseLock: () => undefined,
  });
  const context: Record<string, unknown> = {
    console: { error: (...args: unknown[]) => errors.push(args) },
    LockService: { getScriptLock: lock('script'), getDocumentLock: lock('document') },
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
  const callRaw = (contents: string): Answer => JSON.parse(doPost({ postData: { contents } }).text);
  const call = (data: Answer): Answer => callRaw(JSON.stringify({ secret: SECRET, ...data }));
  return { sheets, waits, heldLocks, errors, context, call, callRaw };
}
