export type JsonBody =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; reason: 'too-large' | 'invalid' };

const TOO_LARGE: JsonBody = { ok: false, reason: 'too-large' };
const INVALID: JsonBody = { ok: false, reason: 'invalid' };

/** Stops the upload. A failure here changes nothing, because the request is already refused. */
const discard = (stream: { cancel: () => Promise<void> } | null) => {
  void stream?.cancel().catch((err: unknown) => {
    console.warn('[request] could not cancel an oversized body', err instanceof Error ? err.name : 'unknown');
  });
};

/** Reads at most maxBytes. Returns null as soon as the body is known to be larger. */
async function readCapped(req: Request, maxBytes: number): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? '0') > maxBytes) {
    discard(req.body);
    return null;
  }
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks).toString('utf8');
    total += value.byteLength;
    if (total > maxBytes) {
      discard(reader);
      return null;
    }
    chunks.push(value);
  }
}

/** A JSON object body within the byte cap. Nothing from the body is ever logged. */
export async function readJsonObject(req: Request, maxBytes: number): Promise<JsonBody> {
  try {
    const text = await readCapped(req, maxBytes);
    if (text === null) return TOO_LARGE;
    const data: unknown = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data)
      ? { ok: true, data: data as Record<string, unknown> }
      : INVALID;
  } catch {
    // An aborted upload or malformed JSON. Both are the caller's mistake.
    return INVALID;
  }
}
