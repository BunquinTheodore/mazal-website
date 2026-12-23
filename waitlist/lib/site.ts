export const SITE = {
  name: 'MAZAL',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3008').trim(),
  discord: 'https://discord.com/invite/joinmazal',
  description: 'Something is opening at MAZAL. Leave your email and you hear about it first.',
} as const;
