/**
 * File storage under waitlist/.data/, used only by the local development fallbacks (NODE_ENV development).
 * The folder is gitignored.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const RENAME_ATTEMPTS = 5;
const RENAME_RETRY_MS = 40;
/** Windows refuses a rename for a moment while another program has the target open. */
const BUSY_CODES = new Set(['EPERM', 'EACCES', 'EBUSY']);

const dataPath = (...parts: string[]) => path.join(process.cwd(), '.data', ...parts);

const errorCode = (err: unknown) => (err as NodeJS.ErrnoException | null)?.code ?? '';

/** On globalThis so that every route bundle and hot reload shares one queue. */
const shared = globalThis as typeof globalThis & { mazalLocalQueue?: Promise<unknown> };

/** Runs tasks one at a time, so a read followed by a write cannot lose another request's record. */
export function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const run = (shared.mazalLocalQueue ?? Promise.resolve()).then(task);
  // The caller receives any failure through `run`; the queue itself only waits for it to settle.
  shared.mazalLocalQueue = run.catch(() => undefined);
  return run;
}

/** A missing file is an empty list. A damaged one throws, so it is never overwritten. */
export async function readRows<T>(name: string): Promise<T[]> {
  let text: string;
  try {
    text = await readFile(dataPath(name), 'utf8');
  } catch (err) {
    if (errorCode(err) === 'ENOENT') return [];
    throw err;
  }
  let rows: unknown;
  try {
    rows = JSON.parse(text);
  } catch {
    throw new Error(`Local data file .data/${name} is not valid JSON. Fix or delete it.`);
  }
  if (!Array.isArray(rows)) throw new Error(`Local data file .data/${name} is not a list. Fix or delete it.`);
  return rows as T[];
}

async function replaceFile(from: string, to: string, attempt = 1): Promise<void> {
  try {
    await rename(from, to);
  } catch (err) {
    if (attempt >= RENAME_ATTEMPTS || !BUSY_CODES.has(errorCode(err))) throw err;
    await new Promise((resolve) => setTimeout(resolve, RENAME_RETRY_MS * attempt));
    await replaceFile(from, to, attempt + 1);
  }
}

/** Writes to a temporary file and renames it, so a reader never sees half a file. */
async function writeAtomic(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, content, 'utf8');
    await replaceFile(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export const writeRows = (name: string, rows: readonly unknown[]): Promise<void> =>
  writeAtomic(dataPath(name), `${JSON.stringify(rows, null, 2)}\n`);

/** Saves an email that would have been sent, and returns where it went. */
export async function writeOutbox(kind: string, html: string): Promise<string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = dataPath('outbox', `${stamp}-${kind}-${randomUUID().slice(0, 8)}.html`);
  await writeAtomic(file, html);
  return file;
}
