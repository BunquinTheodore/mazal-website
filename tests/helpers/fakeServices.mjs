/** Stand-ins for Resend, Discord and Turnstile, so no test can reach the real ones. */
import { randomUUID } from 'node:crypto';

const DAY = 24 * 60 * 60 * 1000;

/**
 * `sent` holds every email that would really arrive. A repeated idempotency key is answered the way Resend
 * documents it: the same content counts once, other content is refused.
 * `answer(host, path)` can return a Response to make a service fail.
 */
export function startServices() {
  const keys = new Map();
  const services = { sent: [], contacts: new Map(), events: [], calls: [], answer: () => undefined, fetch: null };
  const error = (status, name, message) => Response.json({ statusCode: status, name, message }, { status });

  const resend = {
    'POST /emails'(body, headers) {
      const key = headers.get('idempotency-key');
      const payload = JSON.stringify(body);
      const earlier = key && keys.get(key);
      if (earlier && Date.now() - earlier.at < DAY) {
        return earlier.payload === payload
          ? Response.json({ id: earlier.id })
          : error(409, 'invalid_idempotent_request', `This key was used with a different payload than the one for ${body.to}`);
      }
      const id = randomUUID();
      if (key) keys.set(key, { payload, at: Date.now(), id });
      services.sent.push(body);
      return Response.json({ id });
    },
    'POST /contacts'(body) {
      const known = [...services.contacts.values()].find((c) => c.email === body.email);
      const contact = { object: 'contact', id: known?.id ?? randomUUID(), email: body.email, unsubscribed: false };
      services.contacts.set(contact.id, contact);
      return Response.json({ object: 'contact', id: contact.id }, { status: 201 });
    },
    'POST /events/send'(body) {
      services.events.push(body);
      return Response.json({ object: 'event', event: body.event }, { status: 202 });
    },
  };
  const contact = (method, asked, body) => {
    const found = services.contacts.get(asked) ?? [...services.contacts.values()].find((c) => c.email === asked);
    if (!found) return error(404, 'not_found', 'Contact not found');
    if (method === 'PATCH') Object.assign(found, body);
    return Response.json(found);
  };

  const discord = {
    'POST /oauth2/token': () => Response.json({ access_token: 'user-token' }),
    'GET /users/@me': () => Response.json({ id: '123456789012345678' }),
    'POST /oauth2/token/revoke': () => Response.json({}),
  };

  services.fetch = async (url, init = {}) => {
    const { host, pathname } = new URL(url);
    const method = init.method ?? 'GET';
    const headers = new Headers(init.headers);
    const text = init.body ? String(init.body) : '';
    const body = text.startsWith('{') ? JSON.parse(text) : text;
    services.calls.push({ host, method, path: pathname, body });
    const failed = services.answer(host, pathname);
    if (failed) return failed;

    if (host === 'api.resend.com') {
      const known = resend[`${method} ${pathname}`];
      if (known) return known(body, headers);
      if (pathname.startsWith('/contacts/')) return contact(method, decodeURIComponent(pathname.slice(10)), body);
    }
    if (host === 'discord.com') {
      const path = pathname.replace('/api/v10', '');
      if (method === 'PUT') return Response.json({ user: {} }, { status: 201 });
      if (discord[`${method} ${path}`]) return discord[`${method} ${path}`]();
    }
    if (host === 'challenges.cloudflare.com') return Response.json({ success: new URLSearchParams(text).get('response') === 'a-real-person' });
    throw new Error(`unexpected request: ${method} ${host}${pathname}`);
  };
  return services;
}
