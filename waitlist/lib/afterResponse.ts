import { after } from 'next/server';

/**
 * Runs work once the answer is on its way, so the time an answer takes says nothing about the address that was typed.
 * The hosting keeps the function alive until the work is done. Outside a request (in tests) it simply runs at once.
 */
export async function afterResponse(work: () => Promise<unknown>): Promise<void> {
  try {
    after(work);
  } catch {
    await work();
  }
}
