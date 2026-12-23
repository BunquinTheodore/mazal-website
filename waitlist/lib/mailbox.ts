/** Mail services where name+anything reaches the inbox of name. Mirrors PLUS_TAG_DOMAINS in apps-script/Code.gs. */
const PLUS_TAG_DOMAINS = new Set([
  'gmail.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'pm.me', 'fastmail.com',
]);

/**
 * One name for every spelling of an inbox: no +tag where the service supports them, and no dots for Gmail. Used to
 * match records, so it only joins spellings that are known to be one inbox. The limits use the wider emailLimitKey.
 */
export function mailbox(address: string): string {
  const email = address.toLowerCase();
  const at = email.lastIndexOf('@');
  const domain = email.slice(at + 1).replace(/^googlemail\.com$/, 'gmail.com');
  let name = email.slice(0, Math.max(at, 0));
  if (PLUS_TAG_DOMAINS.has(domain)) name = name.split('+')[0];
  if (domain === 'gmail.com') name = name.replaceAll('.', '');
  return name ? `${name}@${domain}` : email;
}
