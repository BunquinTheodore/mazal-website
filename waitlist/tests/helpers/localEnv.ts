/** Shared setup for tests that exercise the local development fallback. */
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { vi } from 'vitest';

/**
 * These tests write real files, which is slow on a busy Windows machine. A test that
 * timed out would keep running after cleanup, with .data pointing back at the app folder.
 */
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

const CONFIG_VARS = [
  'SHEETS_WEBHOOK_URL',
  'SHEETS_WEBHOOK_SECRET',
  'RESEND_API_KEY',
  'RESEND_FROM',
  'REPLY_TO_EMAIL',
  'BUSINESS_ADDRESS',
  'UNSUBSCRIBE_SECRET',
  'MAIN_SITE_URL',
  'NEXT_PUBLIC_SITE_URL',
  'MAIL_SENDER_NAME',
  'DISCORD_RESULT_CHANNEL',
];

export type LocalEnv = {
  dir: string;
  /** Everything written to any console method, as one string. */
  logged: () => string;
  cleanup: () => Promise<void>;
};

/**
 * Points .data at a throwaway folder, blanks every config variable, captures the console and sets
 * NODE_ENV to 'development', the only value that enables the local fallbacks. A test that wants
 * production behaviour stubs NODE_ENV again.
 */
export async function setupLocalEnv(): Promise<LocalEnv> {
  const dir = await mkdtemp(path.join(tmpdir(), 'mazal-waitlist-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  CONFIG_VARS.forEach((name) => vi.stubEnv(name, ''));
  vi.stubEnv('NODE_ENV', 'development');
  const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => undefined),
  );
  return {
    dir,
    logged: () => spies.flatMap((spy) => spy.mock.calls.map((call) => JSON.stringify(call))).join('\n'),
    cleanup: async () => {
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      await rm(dir, { recursive: true, force: true });
    },
  };
}

/** Every file under .data as [relative path, content]. Empty when nothing was written. */
export async function dataFiles(dir: string): Promise<[string, string][]> {
  const walk = async (folder: string): Promise<string[]> => {
    const entries = await readdir(folder, { withFileTypes: true }).catch((err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') return [];
      throw err;
    });
    const nested = await Promise.all(
      entries.map((e) => (e.isDirectory() ? walk(path.join(folder, e.name)) : [path.join(folder, e.name)])),
    );
    return nested.flat();
  };
  const root = path.join(dir, '.data');
  const files = await walk(root);
  return Promise.all(
    files.map(async (file): Promise<[string, string]> => [
      path.relative(root, file).replace(/\\/g, '/'),
      await readFile(file, 'utf8'),
    ]),
  );
}

export async function readRows(dir: string, file: string): Promise<Record<string, unknown>[]> {
  return JSON.parse(await readFile(path.join(dir, '.data', file), 'utf8')) as Record<string, unknown>[];
}
