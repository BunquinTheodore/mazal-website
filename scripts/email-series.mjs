/**
 * The emails after the kit: reads emails/series.md and saves it in Resend as one automation.
 *
 *   npm run emails          check the texts, change nothing
 *   npm run emails save     save them in Resend
 *   npm run emails on       start the emails for new sign-ups
 *   npm run emails off      stop them for everyone. People who are halfway cannot be started again
 *
 * The Resend key comes from .env.local. REPLY_TO is the inbox that answers replies:
 * without it the emails cannot be switched on.
 */
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SENDER, SITE, mailPage } from '../lib/kitMail.ts';
import { SERIES_EVENT } from '../lib/mailingList.ts';

const NAME = 'Mazal: emails after the kit';
const ROOT = new URL('../', import.meta.url);
const STOP = '<a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#d4d4d8">Stop these emails</a>';

export function readSeries(markdown = readFileSync(new URL('emails/series.md', ROOT), 'utf8')) {
  const [, end, ...parts] = markdown.split(/^## /m);
  const lessonEnd = end.replace(/^.*\n+/, '');
  return parts.map((part) => {
    const found = /^day (\d+): (.+)\n+\*\*Subject:\*\* (.+?) *\n\*\*Preview:\*\* (.+?) *\n+([\s\S]+)$/.exec(part);
    if (!found) throw new Error(`emails/series.md: cannot read "${part.split('\n')[0]}"`);
    const [, day, heading, subject, preview, text] = found;
    // Lessons start with "Hi," and share one ending. The others carry their own.
    const full = text.startsWith('Hi,') ? `${text.trim()}\n\n${lessonEnd}` : text;
    const [, body, risk] = /^([\s\S]+?)\n+> (.+)\s*$/.exec(full) ?? [];
    if (!risk) throw new Error(`emails/series.md: day ${day} has no risk line`);
    return { day: Number(day), name: `Mazal day ${day}: ${heading}`, alias: `mazal-day-${day.padStart(2, '0')}`, subject, html: mailPage({ subject, preview, heading: `${heading}.`, body, risk, stop: STOP }) };
  });
}

/** Everything that would embarrass us in someone's inbox. An empty list means ready. */
export function problems(emails) {
  const found = [];
  emails.forEach((e, i) => {
    const say = (what) => found.push(`day ${e.day}: ${what}`);
    if (i && e.day <= emails[i - 1].day) say('is out of order');
    if (e.name.length > 50) say('has a title that is too long for Resend');
    if (emails.filter((o) => o.day >= e.day && o.day < e.day + 7).length > 3) say('starts a week with more than three emails');
    if (/\[[A-Z][A-Z ]+\]|\{[a-z_]+\}|\*\*|undefined/.test(e.html)) say('has a leftover placeholder');
    if (/guaranteed|risk-free|easy money|starter package/i.test(e.html)) say('has a banned phrase');
    if (!e.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}')) say('has no stop link');
    if ((e.html.match(/bgcolor="#ffffff"/g) ?? []).length !== 1) say('needs exactly one button');
    if (e.html.length > 95_000) say('is so long that Gmail would cut it off');
    for (const [, file] of e.html.matchAll(new RegExp(`${SITE}/((?:mail|lessons)/[^"]+)"`, 'g'))) {
      if (!existsSync(new URL(`public/${file}`, ROOT))) say(`points to a missing file, ${file}`);
    }
  });
  return found;
}

/** A straight line: sign-up, once per person, then wait and send for each email. */
export function workflow(emails, event = SERIES_EVENT) {
  const steps = [
    { key: 'start', type: 'trigger', config: { event_name: event } },
    { key: 'once', type: 'skip_repeats', config: { skip: 'always' } },
  ];
  emails.forEach((e, i) => {
    const days = e.day - (i ? emails[i - 1].day : 0);
    steps.push({ key: `wait_${e.day}`, type: 'delay', config: { duration: `${days} ${days === 1 ? 'day' : 'days'}` } });
    steps.push({ key: `send_${e.day}`, type: 'send_email', config: { template: { id: e.alias } } });
  });
  return { steps, connections: steps.slice(1).map((s, i) => ({ from: steps[i].key, to: s.key })) };
}

export async function resend(method, path, body) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set. Add it to .env.local');
  const res = await fetch(`https://api.resend.com${path}`, { method, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  // Resend allows ten calls a second for the whole team, and live sign-ups need some of them.
  await new Promise((done) => setTimeout(done, 200));
  const answer = await res.json();
  if (!res.ok && res.status !== 404) throw new Error(`Resend said ${res.status} to ${method} ${path}: ${answer.message}`);
  return res.ok ? answer : null;
}

export async function saveTemplate(e, replyTo) {
  const template = { name: e.name, alias: e.alias, from: SENDER, subject: e.subject, html: e.html, ...(replyTo && { reply_to: replyTo }) };
  const old = await resend('GET', `/templates/${e.alias}`);
  if (old) await resend('PATCH', `/templates/${old.id}`, template);
  const { id } = old ?? (await resend('POST', '/templates', template));
  await resend('POST', `/templates/${id}/publish`);
}

async function findAutomation() {
  const { data } = await resend('GET', '/automations?limit=100');
  return data.find((a) => a.name === NAME);
}

async function main(command) {
  const emails = readSeries();
  const wrong = problems(emails);
  if (wrong.length) throw new Error(`Fix emails/series.md first:\n  ${wrong.join('\n  ')}`);
  for (const e of emails) console.log(`day ${String(e.day).padEnd(3)} ${e.subject}`);
  if (!command) return;

  const old = await findAutomation();
  if (command === 'save') {
    for (const e of emails) await saveTemplate(e, process.env.REPLY_TO);
    // Resend does not let the days change while the automation runs. Texts can.
    if (old && old.status !== 'disabled') return console.log(`\nTexts saved. The automation is ${old.status}, so its days did not change.`);
    await (old ? resend('PATCH', `/automations/${old.id}`, workflow(emails)) : resend('POST', '/automations', { name: NAME, status: 'disabled', ...workflow(emails) }));
    return console.log('\nSaved in Resend. The automation is off.');
  }
  if (!old) throw new Error('Nothing is saved in Resend yet. Run "save" first.');
  if (command === 'on') {
    for (const e of emails) {
      const saved = await resend('GET', `/templates/${e.alias}`);
      if (!saved?.reply_to?.length) throw new Error(`Day ${e.day} has no reply address. Run "save" with REPLY_TO set, because the emails ask people to reply.`);
    }
    await resend('PATCH', `/automations/${old.id}`, { status: 'enabled' });
    return console.log('\nOn. New sign-ups get these emails from now on.');
  }
  if (command === 'off') {
    await resend('PATCH', `/automations/${old.id}`, { status: 'disabled' });
    return console.log('\nOff. Nobody gets these emails any more.');
  }
  throw new Error(`Unknown command "${command}". Use save, on or off.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv[2]).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
