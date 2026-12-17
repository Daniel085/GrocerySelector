import { describe, expect, it } from 'vitest';
import { hasAppleShortcuts, remindersShortcutUrl } from './reminders';

describe('remindersShortcutUrl', () => {
  it('runs the shortcut with one item per line', () => {
    const url = new URL(remindersShortcutUrl(['2 lb ground beef', '1 yellow onion']));
    expect(url.protocol).toBe('shortcuts:');
    expect(url.searchParams.get('name')).toBe('Add to Groceries');
    expect(url.searchParams.get('input')).toBe('text');
    expect(url.searchParams.get('text')).toBe('2 lb ground beef\n1 yellow onion');
  });

  it('keeps characters that mean something in a link inside the text', () => {
    const url = new URL(remindersShortcutUrl(['salt & pepper', 'half-and-half #2', '100% juice?']));
    expect(url.searchParams.get('text')).toBe('salt & pepper\nhalf-and-half #2\n100% juice?');
  });

  it('survives a broken character instead of throwing', () => {
    const url = new URL(remindersShortcutUrl(['basil\uD800', '🍅 tomatoes']));
    expect(url.searchParams.get('text')).toBe('basil\uFFFD\n🍅 tomatoes');
  });

  it('drops blank lines and keeps an item on one line', () => {
    const url = new URL(remindersShortcutUrl(['  ', 'chicken\nthighs', '']));
    expect(url.searchParams.get('text')).toBe('chicken thighs');
  });
});

describe('hasAppleShortcuts', () => {
  it.each([
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15', true],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', true],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', false],
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', false],
  ])('%s -> %s', (userAgent, expected) => {
    expect(hasAppleShortcuts(userAgent)).toBe(expected);
  });
});
