import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBookmark,
  generateSlug,
  normalizeUrl,
  parseStoredBookmarks,
} from '../src/lib/bookmarks.js';

test('URLs with and without https normalize to the same saved value', () => {
  assert.equal(normalizeUrl('https://www.example.com'), 'https://www.example.com');
  assert.equal(normalizeUrl('www.example.com'), 'https://www.example.com');
  assert.equal(normalizeUrl('  www.example.com  '), 'https://www.example.com');
});

test('empty, corrupted, legacy, and non-array storage values recover without throwing', () => {
  for (const rawValue of ['', null, '{not json', JSON.stringify('https://old.example'), JSON.stringify({ url: 'https://example.com' })]) {
    assert.doesNotThrow(() => parseStoredBookmarks(rawValue));
    assert.deepEqual(parseStoredBookmarks(rawValue), []);
  }
});

test('stored bookmark data is validated and malformed entries are dropped', () => {
  const rawValue = JSON.stringify([
    { url: 'example.com', slug: 'mona-7fk2' },
    { url: 'javascript:alert(1)', slug: 'mona-abc1' },
    { url: 'example.org', slug: 'not-a-slug' },
    { url: 42, slug: 'mona-abcd' },
  ]);

  assert.deepEqual(parseStoredBookmarks(rawValue), [
    { url: 'https://example.com', slug: 'mona-7fk2' },
  ]);
});

test('bookmark formatting uses the exact visible separator', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com', slug: 'mona-7fk2' }),
    'https://www.example.com :: mona-7fk2',
  );
});

test('generated slugs use a short base62 alias and avoid existing slugs', () => {
  const existing = new Set(['mona-7fk2']);
  const slug = generateSlug(existing);

  assert.match(slug, /^mona-[0-9a-zA-Z]{4}$/);
  assert.equal(existing.has(slug), false);
});
