import { describe, expect, it } from 'vitest';
import { QUESTIONS, parseRecord, shouldShow } from '@/lib/onboarding';
import { EXPERIENCE_LEVELS } from '@/lib/content';

describe('parseRecord', () => {
  it('returns null when nothing is saved or the value is broken', () => {
    expect(parseRecord(null)).toBeNull();
    expect(parseRecord('{oops')).toBeNull();
    expect(parseRecord('42')).toBeNull();
  });

  it('keeps only answers that match a real choice', () => {
    const raw = JSON.stringify({ name: 'Juan', answers: { level: 'new', learn: 'moon', junk: 'x' } });
    expect(parseRecord(raw)).toEqual({ name: 'Juan', answers: { level: 'new' } });
  });

  it('trims and limits the name', () => {
    const raw = JSON.stringify({ name: `  ${'a'.repeat(60)}  `, answers: {} });
    expect(parseRecord(raw)?.name).toHaveLength(30);
  });
});

describe('shouldShow', () => {
  it('shows to a first time visitor on the bare home page', () => {
    expect(shouldShow(null, '', '')).toBe(true);
  });

  it('stays out of the way once done or when the link points at a section', () => {
    expect(shouldShow('{}', '', '')).toBe(false);
    expect(shouldShow(null, '#register', '')).toBe(false);
  });

  it('replays with ?welcome', () => {
    expect(shouldShow('{}', '', '?welcome')).toBe(true);
  });
});

describe('questions', () => {
  it('asks three, and the level choices match the signup form', () => {
    expect(QUESTIONS).toHaveLength(3);
    const level = QUESTIONS.find((q) => q.id === 'level');
    expect(level?.choices.map((c) => c.id)).toEqual(EXPERIENCE_LEVELS.map((l) => l.value));
  });
});
