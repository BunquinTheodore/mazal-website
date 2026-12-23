import { describe, expect, it } from 'vitest';
import { normalizeMobile, validateRegistration } from '@/lib/validation';

const valid = {
  fullName: 'Juan Dela Cruz',
  email: 'Juan@Example.com ',
  mobile: '0917 123 4567',
  experience: 'new',
  heardFrom: 'Facebook',
};

describe('validateRegistration', () => {
  it('accepts a valid registration and normalizes fields', () => {
    const result = validateRegistration(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual({
      fullName: 'Juan Dela Cruz',
      email: 'juan@example.com',
      mobile: '09171234567',
      experience: 'new',
      heardFrom: 'Facebook',
    });
  });

  it('allows heardFrom to be empty', () => {
    const result = validateRegistration({ ...valid, heardFrom: '' });
    expect(result.ok).toBe(true);
  });

  it.each([
    ['fullName', { fullName: 'J' }],
    ['fullName', { fullName: 'x'.repeat(81) }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: `${'a'.repeat(120)}@example.com` }],
    ['mobile', { mobile: '12345' }],
    ['mobile', { mobile: '+1 415 555 0100' }],
    ['experience', { experience: 'expert' }],
    ['heardFrom', { heardFrom: 'Billboard' }],
  ])('rejects an invalid %s', (field, patch) => {
    const result = validateRegistration({ ...valid, ...patch });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveProperty(field);
  });

  const emailOf = (email: string) => validateRegistration({ ...valid, email });

  it.each(['juan@example.com', "o'neil@example.com", 'a.b+c_d-e@mail.example.co.uk', '1234@example.com', 'x@xn--bcher-kva.example'])(
    'accepts the email %s', (email) => expect(emailOf(email).ok).toBe(true));

  it.each([
    ['a letter that only looks like a', '\u0430na@example.com'],
    ['a look-alike domain', 'ana@ex\u0430mple.com'],
    ['an invisible character', 'an\u200Ba@example.com'],
    ['text that runs backwards', '\u202Eana@example.com'],
    ['a line break', 'ana@example.com\nbcc:bob@example.com'],
    ['two addresses', 'ana@example.com,bob@example.com'],
    ['a name with brackets', '<ana>@example.com'],
    ['a spreadsheet formula', '=ana@example.com'],
    ['a number for a domain', 'ana@127.0.0.1'],
    ['an empty part in the domain', 'ana@example..com'],
  ])('refuses an email with %s', (_label, email) => expect(emailOf(email).ok).toBe(false));

  it('drops characters nobody can see from a name and keeps every real letter', () => {
    const result = validateRegistration({ ...valid, fullName: '\uFEFFMari\u0301a\u200B Pen\u0303a\u202E-O\u2019Neil\u2069 ' });
    expect(result.ok && result.data.fullName).toBe('Mari\u0301a Pen\u0303a-O\u2019Neil');
    expect(validateRegistration({ ...valid, fullName: '\u200B\u202E\u2066' }).ok).toBe(false);
  });

  it.each(['\r\n', '\u0085', '\u2028', '\u0000'])('refuses a name with the control character %j', (character) => {
    expect(validateRegistration({ ...valid, fullName: `Juan${character}Cruz` }).ok).toBe(false);
  });

  it('answers a very long input at once', () => {
    const started = performance.now();
    emailOf(`${'a'.repeat(5000)}@${'a.'.repeat(5000)}`);
    emailOf(`a@${'a-'.repeat(5000)}`);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it('rejects non-string values without throwing', () => {
    const result = validateRegistration({ fullName: 42, email: null, mobile: {}, experience: [] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(['email', 'experience', 'fullName', 'mobile']);
  });

  it.each([
    ['+63 917 123 4567', '+639171234567'],
    ['+639171234567', '+639171234567'],
    ['09171234567', '09171234567'],
    ['0917-123-4567', '09171234567'],
    [' 0917 123 4567 ', '09171234567'],
  ])('accepts PH mobile %s', (raw, expected) => {
    const result = validateRegistration({ ...valid, mobile: raw });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.mobile).toBe(expected);
  });
});

describe('normalizeMobile', () => {
  it('strips spaces and dashes', () => {
    expect(normalizeMobile('+63 917-123 4567')).toBe('+639171234567');
  });
});
