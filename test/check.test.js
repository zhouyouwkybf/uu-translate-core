import assert from 'node:assert/strict';
import test from 'node:test';
import { checkTranslation } from '../src/check.js';

test('checks both input types without coercion', () => {
  for (const value of [undefined, null, 7, false, [], {}, new String('hi')]) {
    assert.throws(() => checkTranslation(value, 'hi'), TypeError);
    assert.throws(() => checkTranslation('hi', value), TypeError);
  }
});

test('reports every applicable warning only once, in stable order', () => {
  const source = '2 3 🌿🌿\nhttps://example.org https://example.net';
  assert.deepEqual(checkTranslation(source, ' \t '), [
    'empty', 'numbers', 'links', 'emoji', 'line-breaks',
  ]);
  assert.deepEqual(checkTranslation('', ''), ['empty']);
  assert.deepEqual(checkTranslation('Hello', '  Hello!  '), []);
});

test('compares inventories without regard to token order', () => {
  const source = '🌟 10 https://example.org 🌿 20 https://example.net';
  const target = 'https://example.net 20 🌿 https://example.org 10 🌟';
  assert.deepEqual(checkTranslation(source, target), []);
});

test('counts duplicate and newly introduced tokens in either direction', () => {
  const once = '7 🐈 https://example.org';
  const twice = once + ' ' + once;
  const warnings = ['numbers', 'links', 'emoji'];
  assert.deepEqual(checkTranslation(once, twice), warnings);
  assert.deepEqual(checkTranslation(twice, once), warnings);
  assert.deepEqual(checkTranslation('2 2 3', '2 3 3'), ['numbers']);
});

test('retains decimal digits, precision, leading zeros and grouping separators', () => {
  for (const [source, target] of [
    ['1,234.50', '1234.50'],
    ['1.234,50', '1,234.50'],
    ['12.40', '12.4'],
    ['005', '5'],
    ['1\u202F234', '1234'],
    ['١٢٫٣', '١٢٣'],
    ['４', '4'],
  ]) {
    assert.deepEqual(checkTranslation(source, target), ['numbers']);
  }
  assert.deepEqual(checkTranslation('12.50, then 4.', '4 and 12.50!'), []);
});

test('keeps exact links with query strings, fragments and balanced delimiters', () => {
  const url = 'https://example.org/a_(b)?id=123&ref=2#x';
  const other = 'HTTP://[::1]:8000';
  assert.deepEqual(checkTranslation('(' + url + '). See <' + other + '>.', '【' + other + '】和' + url + '，完成。'), []);
  assert.deepEqual(checkTranslation(url, url.replace('123', '321')), ['links']);
  assert.deepEqual(checkTranslation(url, url.toUpperCase()), ['links']);
  assert.deepEqual(checkTranslation('42 ' + url, '42'), ['links']);
  assert.deepEqual(checkTranslation('42 ' + url, url), ['numbers']);
});

test('compares entire emoji graphemes and ignores optional VS16 presentation', () => {
  assert.deepEqual(checkTranslation('❤ 1\u20E3 🏳‍🌈', '🏳️‍🌈 1️⃣ ❤️'), []);
  for (const [source, target] of [
    ['🇬🇧 🇺🇸', '🇬🇺 🇧🇸'],
    ['👍🏽 👍🏻', '👍🏼 👍🏻'],
    ['👩‍💻', '👩 💻'],
    ['1️⃣ #️⃣', '2️⃣ *️⃣'],
    ['12️⃣3', '1 3'],
  ]) {
    assert.deepEqual(checkTranslation(source, target), ['emoji']);
  }
});

test('compares line break counts including blank lines, independent of position', () => {
  assert.deepEqual(checkTranslation('a\r\nb\r\nc', 'ab\n\nc'), []);
  assert.deepEqual(checkTranslation('a\rb\nc', 'a\u2028b\u2029c'), []);
  assert.deepEqual(checkTranslation('a\r\n\r\nb', 'a\nb'), ['line-breaks']);
  assert.deepEqual(checkTranslation('a', 'a\n'), ['line-breaks']);
});
