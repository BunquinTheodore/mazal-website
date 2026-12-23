import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

// A plain class, so restoring spies between tests cannot wipe the constructor.
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { POST } from '@/app/api/register/route';
import { REGISTER_LIMIT, registerLimiter } from '@/lib/rateLimit';

const URL_BASE = 'http://localhost:3007/api/register';
const CRLF = String.fromCharCode(13, 10);

const validBody = {
  fullName: 'Juan Dela Cruz',
  email: 'juan@example.com',
  mobile: '0917 123 4567',
  experience: 'new',
  heardFrom: 'Facebook',
  company: '',
};

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.7', ...headers },
    body: payload,
  });
}

/** The route waits a moment before it asks a busy Resend again. Tests do not. */
const doNotWait = () => vi.stubGlobal('setTimeout', (done: () => void) => queueMicrotask(done));

/** Every test runs against a throwaway working directory, so none touches the real fx/.data. */
let workDir = '';
const storeFile = () => join(workDir, '.data', 'registrations.jsonl');
const storedRows = () =>
  readFileSync(storeFile(), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, string>);

describe('POST /api/register', () => {
  beforeEach(() => {
    workDir = mkdtempSync(join(tmpdir(), 'mazal-fx-register-'));
    vi.spyOn(process, 'cwd').mockReturnValue(workDir);
    doNotWait();
    registerLimiter.reset();
    sendMock.mockReset();
    sendMock.mockResolvedValue({ data: { id: 'email_1' }, error: null });
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://fx.joinmazal.org');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    rmSync(workDir, { recursive: true, force: true });
  });

  it('rejects a cross-origin request with 403', async () => {
    const res = await POST(makeRequest(validBody, { origin: 'https://evil.example' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ok: false });
  });

  it('allows the configured site origin', async () => {
    const res = await POST(makeRequest(validBody, { origin: 'https://fx.joinmazal.org' }));
    expect(res.status).toBe(200);
  });

  it('returns 400 on malformed JSON', async () => {
    const res = await POST(makeRequest('{"fullName":'));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false });
  });

  it('returns 413 on an oversized body', async () => {
    const res = await POST(makeRequest({ ...validBody, fullName: 'x'.repeat(11 * 1024) }));
    expect(res.status).toBe(413);
  });

  it('rejects a chunked oversized body without buffering it all', async () => {
    const chunk = new TextEncoder().encode('x'.repeat(4096));
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 100) return controller.close();
        controller.enqueue(chunk);
      },
    });
    const init = {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.7' },
      body: stream,
      duplex: 'half',
    } as RequestInit;
    const res = await POST(new Request(URL_BASE, init));
    expect(res.status).toBe(413);
    expect(pulled).toBeLessThan(10);
  });

  it('silently accepts a filled honeypot without sending email', async () => {
    const res = await POST(makeRequest({ ...validBody, company: 'Spam Inc' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('returns 400 with field errors on invalid input', async () => {
    const res = await POST(makeRequest({ ...validBody, email: 'nope', mobile: '123' }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.errors).toHaveProperty('email');
    expect(body.errors).toHaveProperty('mobile');
  });

  it('rejects CR/LF injection in the name', async () => {
    const res = await POST(makeRequest({ ...validBody, fullName: `Juan${CRLF}Bcc: x@evil.com` }));
    expect(res.status).toBe(400);
    expect((await res.json()).errors).toHaveProperty('fullName');
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('sends an escaped notification email', async () => {
    const res = await POST(makeRequest({ ...validBody, fullName: 'Juan <b>Cruz</b>' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const args = sendMock.mock.calls[0][0];
    expect(args.subject).toBe('New MAZAL FX seat: Juan <b>Cruz</b>');
    expect(args.html).toContain('Juan &lt;b&gt;Cruz&lt;/b&gt;');
    expect(args.html).not.toContain('<b>Cruz');
  });

  it('returns 502 without leaking internals when Resend fails', async () => {
    sendMock.mockResolvedValue({ data: null, error: { name: 'secret_internal', message: 'boom' } });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('secret_internal');
    spy.mockRestore();
  });

  it('keeps the visitor out of the logs when the email fails', async () => {
    sendMock.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'cannot reply to juan@example.com' } });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await POST(makeRequest(validBody));
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).toContain('validation_error');
    expect(logged).not.toMatch(/juan|cruz|917|example\.com|203\.0\.113/i);
  });

  it('gives one registration one key, so Resend delivers it once however often it is sent', async () => {
    await POST(makeRequest(validBody));
    await POST(makeRequest({ ...validBody, email: ' JUAN@example.com', mobile: '0917-123-4567' }));
    await POST(makeRequest({ ...validBody, email: 'maria@example.com' }));
    const [first, again, other] = sendMock.mock.calls.map(([, options]) => options.idempotencyKey);
    expect(first).toMatch(/^fx-seat\/[0-9a-f]{64}$/);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
  });

  it.each(['rate_limit_exceeded', 'concurrent_idempotent_requests', 'application_error'])('asks again with the same key after %s', async (name) => {
    sendMock.mockResolvedValueOnce({ data: null, error: { name, message: '' } }).mockResolvedValueOnce({ data: null, error: { name, message: '' } });
    expect((await POST(makeRequest(validBody))).status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(3);
    expect(new Set(sendMock.mock.calls.map(([, options]) => options.idempotencyKey)).size).toBe(1);
  });

  it('gives up after three tries, and at once when asking again cannot help', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    sendMock.mockResolvedValue({ data: null, error: { name: 'rate_limit_exceeded', message: '' } });
    expect((await POST(makeRequest(validBody))).status).toBe(502);
    expect(sendMock).toHaveBeenCalledTimes(3);
    sendMock.mockClear().mockResolvedValue({ data: null, error: { name: 'daily_quota_exceeded', message: '' } });
    expect((await POST(makeRequest(validBody))).status).toBe(502);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it('returns 429 after the limit of valid registrations from one IP', async () => {
    for (let i = 0; i < REGISTER_LIMIT; i += 1) {
      expect((await POST(makeRequest(validBody))).status).toBe(200);
    }
    const limited = await POST(makeRequest(validBody));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
    expect((await POST(makeRequest(validBody, { 'x-real-ip': '198.51.100.2' }))).status).toBe(200);
  });

  it('does not count invalid submissions toward the limit', async () => {
    for (let i = 0; i < REGISTER_LIMIT + 3; i += 1) {
      await POST(makeRequest({ ...validBody, email: 'nope' }));
    }
    expect((await POST(makeRequest(validBody))).status).toBe(200);
  });

  it('ignores a spoofed first x-forwarded-for hop', async () => {
    const headers = (spoof: string) => ({ 'x-real-ip': '', 'x-forwarded-for': `${spoof}, 203.0.113.50` });
    for (let i = 0; i < REGISTER_LIMIT; i += 1) {
      expect((await POST(makeRequest(validBody, headers(`10.0.0.${i}`)))).status).toBe(200);
    }
    expect((await POST(makeRequest(validBody, headers('10.9.9.9')))).status).toBe(429);
  });

  describe('outside production', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'development');
    });

    it('saves the sign-up and returns ok when email is not configured', async () => {
      vi.stubEnv('RESEND_API_KEY', '');
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(sendMock).not.toHaveBeenCalled();
      expect(storedRows()).toEqual([
        {
          receivedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          fullName: 'Juan Dela Cruz',
          email: 'juan@example.com',
          mobile: '09171234567',
          experience: 'new',
          heardFrom: 'Facebook',
        },
      ]);
    });

    it('appends one line per valid registration', async () => {
      vi.stubEnv('RESEND_API_KEY', '');
      await POST(makeRequest(validBody));
      await POST(makeRequest({ ...validBody, email: 'maria@example.com' }));
      expect(storedRows().map((r) => r.email)).toEqual(['juan@example.com', 'maria@example.com']);
    });

    it('saves and still sends the email when a key is present', async () => {
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(200);
      expect(sendMock).toHaveBeenCalledTimes(1);
      expect(storedRows()).toHaveLength(1);
    });

    it('writes nothing when a configured email send fails, so a retry cannot duplicate', async () => {
      sendMock.mockResolvedValue({ data: null, error: { name: 'application_error', message: 'boom' } });
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(502);
      expect(existsSync(storeFile())).toBe(false);

      sendMock.mockResolvedValue({ data: { id: 'email_2' }, error: null });
      expect((await POST(makeRequest(validBody))).status).toBe(200);
      expect(storedRows()).toHaveLength(1);
    });

    it('sends the email before writing the local line when a key is present', async () => {
      sendMock.mockImplementation(async () => {
        expect(existsSync(storeFile())).toBe(false);
        return { data: { id: 'email_3' }, error: null };
      });
      expect((await POST(makeRequest(validBody))).status).toBe(200);
      expect(storedRows()).toHaveLength(1);
    });

    it('does not save invalid, honeypot or cross origin submissions', async () => {
      await POST(makeRequest({ ...validBody, email: 'nope' }));
      await POST(makeRequest({ ...validBody, company: 'Spam Inc' }));
      await POST(makeRequest(validBody, { origin: 'https://evil.example' }));
      expect(existsSync(storeFile())).toBe(false);
    });

    it('does not save a rate limited submission', async () => {
      for (let i = 0; i <= REGISTER_LIMIT; i += 1) await POST(makeRequest(validBody));
      expect(storedRows()).toHaveLength(REGISTER_LIMIT);
    });

    it('never reports success when the sign-up cannot be saved', async () => {
      vi.stubEnv('RESEND_API_KEY', '');
      writeFileSync(join(workDir, '.data'), 'a file where the folder should be');
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(502);
      expect((await res.json()).ok).toBe(false);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe.each([['production'], ['staging'], ['test'], [''], [undefined]])('with NODE_ENV=%s', (nodeEnv) => {
    beforeEach(() => {
      if (nodeEnv === undefined) vi.stubEnv('NODE_ENV', undefined as unknown as string);
      else vi.stubEnv('NODE_ENV', nodeEnv);
    });

    it('never reports success when email is not configured', async () => {
      vi.stubEnv('RESEND_API_KEY', '');
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(503);
      expect((await res.json()).ok).toBe(false);
      expect(sendMock).not.toHaveBeenCalled();
      expect(spy).toHaveBeenCalled();
      expect(existsSync(storeFile())).toBe(false);
    });

    it('sends the email and writes nothing to disk', async () => {
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(200);
      expect(sendMock).toHaveBeenCalledTimes(1);
      expect(existsSync(storeFile())).toBe(false);
    });

    it('returns 502 and writes nothing when the send fails', async () => {
      sendMock.mockResolvedValue({ data: null, error: { name: 'application_error', message: 'boom' } });
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(502);
      expect(existsSync(storeFile())).toBe(false);
    });
  });
});

describe('POST /api/register from a host that is not on the list', () => {
  beforeEach(() => {
    registerLimiter.reset();
    sendMock.mockReset();
    sendMock.mockResolvedValue({ data: { id: 'email_1' }, error: null });
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('NODE_ENV', 'production');
  });
  afterEach(() => vi.unstubAllEnvs());

  const origin = 'https://mazal-fx-git-preview.vercel.app';

  it('accepts a request the browser marks as same-origin', async () => {
    const res = await POST(makeRequest(validBody, { origin, 'sec-fetch-site': 'same-origin' }));
    expect(res.status).toBe(200);
  });

  it.each(['https://joinmazal.org\n', 'https://www.joinmazal.org', ' https://fx.joinmazal.org/ ', 'not an address', ''])(
    'lets visitors in on the host they are on when the setting is %j',
    async (setting) => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', setting);
      for (const host of ['fx.joinmazal.org', 'www.joinmazal.org', 'joinmazal.org']) {
        expect((await POST(makeRequest(validBody, { host, origin: `https://${host}` }))).status).toBe(200);
      }
      for (const evil of ['https://evil.example', 'https://fx.joinmazal.org.evil.example', 'null']) {
        expect((await POST(makeRequest(validBody, { host: 'fx.joinmazal.org', origin: evil }))).status).toBe(403);
      }
    },
  );

  it.each(['cross-site', 'same-site', 'none'])('still refuses one the browser marks as %s', async (site) => {
    const res = await POST(makeRequest(validBody, { origin, 'sec-fetch-site': site }));
    expect(res.status).toBe(403);
  });
});
