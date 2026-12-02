/**
 * Prints the Money Check funnel from the local development data: .data/funnel.json and .data/money-check.json.
 * Run with `npm run funnel` inside waitlist/. For the live numbers, open the "Funnel" sheet instead.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { formatFunnelReport } from './funnelReport.mjs';

async function readList(name) {
  try {
    const parsed = JSON.parse(await readFile(path.join(process.cwd(), '.data', name), 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err?.code !== 'ENOENT') console.error(`Could not read .data/${name}: ${err instanceof Error ? err.message : 'unknown error'}`);
    return [];
  }
}

const [funnel, checks] = await Promise.all([readList('funnel.json'), readList('money-check.json')]);
console.log(formatFunnelReport(funnel, checks));
