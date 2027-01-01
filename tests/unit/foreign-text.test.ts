import { describe, expect, it } from 'vitest';
import { breaksRule } from '../../src/core/foreign-text';

describe('texts from outside the game', () => {
  it.each([
    'Ile to jest 3/4 z 12? Policz!',
    'Koncert zaczyna się o 17:00, a próba 01.01.2027.',
    'Ze Słońca na Ziemię jest 150 000 000 km.',
    'Co dalej: 2, 4, 6, 8, 10, 12, 14, 16?',
    'W razie pożaru dzwoń pod 112.',
    'Koniec.To była przygoda, tzn. zabawa w kl.5',
    '„Zażółć gęślą jaźń” – 5 × 6 = 30 🍎',
  ])('lets through: %s', (text) => {
    expect(breaksRule(text)).toBeUndefined();
  });

  it.each([
    'https://example.com',
    'HTTP://przyklad',
    'Wejdź na www.przyklad',
    'Zobacz przyklad.pl/gra.',
    'PRZYKŁAD.COM',
    'ｐｒｚｙｋｌａｄ．ｃｏｍ',
    'discord.gg/abc',
    'youtu.be/abc',
    'ala@example.com',
    'Napisz do @ala',
  ])('finds the address in: %s', (text) => {
    expect(breaksRule(text)).toBe('address');
  });

  it.each([
    '600 000 001',
    'Zadzwoń: 600000001!',
    '600-000-001',
    '+48 600 000 001',
    '+44 20 0000 0000',
    '(68) 000 00 01',
    '68 000 00 01',
  ])('finds the phone number in: %s', (text) => {
    expect(breaksRule(text)).toBe('phone');
  });

  it.each([
    ['a line break', 'raz\ndwa'],
    ['a hidden space inside an address', 'przyklad\u200B.pl'],
    ['reversed writing', '\u202Elp.dalkyzrp'],
    ['a heap of accents', `a${'\u0301'.repeat(9)}`],
  ])('refuses %s', (_, text) => {
    expect(breaksRule(text)).toBe('characters');
  });
});
