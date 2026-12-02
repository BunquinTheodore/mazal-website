import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Registration } from './validation';

/**
 * Local sign-up log for development only (gitignored). Production never writes
 * here: the serverless file system is not durable, so email is the delivery path.
 */
export async function saveLocalRegistration(registration: Registration, receivedAt: Date = new Date()): Promise<void> {
  const dir = join(process.cwd(), '.data');
  const line = JSON.stringify({ receivedAt: receivedAt.toISOString(), ...registration });
  await mkdir(dir, { recursive: true });
  await appendFile(join(dir, 'registrations.jsonl'), `${line}\n`, 'utf8');
}
