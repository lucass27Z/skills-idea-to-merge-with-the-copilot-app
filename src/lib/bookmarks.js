export const STORAGE_KEY = 'mona-bookmarks';

const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SLUG_PATTERN = /^mona-[0-9a-zA-Z]{4}$/;

export function normalizeUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError('A URL is required.');
  }

  const trimmed = value.trim();
  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/\//, '')}`;
  const parsed = new URL(candidate);

  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
    throw new TypeError('Only HTTP and HTTPS URLs are supported.');
  }

  if (parsed.pathname === '/' && !parsed.search && !parsed.hash) {
    return parsed.origin;
  }
  return parsed.href;
}

export function parseStoredBookmarks(rawValue) {
  if (typeof rawValue !== 'string' || rawValue.trim() === '') return [];

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((entry) => {
      if (
        entry === null ||
        typeof entry !== 'object' ||
        typeof entry.url !== 'string' ||
        typeof entry.slug !== 'string' ||
        !SLUG_PATTERN.test(entry.slug)
      ) {
        return [];
      }

      try {
        return [{ url: normalizeUrl(entry.url), slug: entry.slug }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function formatBookmark(bookmark) {
  return `${bookmark.url} :: ${bookmark.slug}`;
}

export function generateSlug(existingSlugs = new Set()) {
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const values = new Uint8Array(4);
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(values);
    } else {
      for (let index = 0; index < values.length; index += 1) {
        values[index] = Math.floor(Math.random() * 256);
      }
    }

    const slug = `mona-${Array.from(values, (value) => BASE62[value % BASE62.length]).join('')}`;
    if (!existingSlugs.has(slug)) return slug;
  }

  let suffix = Date.now();
  while (existingSlugs.has(`mona-${toBase62(suffix).slice(-4).padStart(4, '0')}`)) suffix += 1;
  return `mona-${toBase62(suffix).slice(-4).padStart(4, '0')}`;
}

function toBase62(value) {
  let result = '';
  let remaining = value;
  while (remaining > 0) {
    result = BASE62[remaining % BASE62.length] + result;
    remaining = Math.floor(remaining / BASE62.length);
  }
  return result || '0';
}
