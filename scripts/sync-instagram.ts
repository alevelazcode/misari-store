#!/usr/bin/env node
/**
 * Verifies curated Instagram posts in src/content/social/posts.json through
 * Meta's official oEmbed endpoint (tokenless since 2026-05-15, ~1,000 req/h;
 * re-verify at https://developers.facebook.com/docs/instagram-platform/oembed).
 *
 * Only metadata is used: the author must match the owner handle, otherwise the
 * entry is rejected (we never re-publish third-party posts). The returned HTML
 * is discarded — the site renders the official blockquote only after visitor
 * activation. Failures keep the existing file untouched. Never runs during build.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { instagramPermalink } from '../src/shared/lib/url/safe-url.ts';

const OWNER_HANDLE = 'misari_gami';
const FILE = 'src/content/social/posts.json';
type Entry = { id: string; platform: string; url: string; title: string; verifiedAt?: string };

const entries = JSON.parse(await readFile(FILE, 'utf8')) as Entry[];
let changed = 0;
for (const entry of entries.filter((e) => e.platform === 'instagram')) {
  const permalink = instagramPermalink(entry.url);
  if (!permalink) {
    console.error(`invalid Instagram URL: ${entry.url}`);
    process.exitCode = 1;
    continue;
  }
  const endpoint = `https://graph.facebook.com/instagram_oembed?url=${encodeURIComponent(permalink)}&omitscript=true`;
  try {
    const res = await fetch(endpoint, { headers: { 'User-Agent': 'misari-web-sync/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { author_name?: unknown };
    const author = typeof data.author_name === 'string' ? data.author_name : '';
    if (author.toLowerCase() !== OWNER_HANDLE) {
      console.error(`rejected ${permalink}: author "${author}" is not ${OWNER_HANDLE}`);
      process.exitCode = 1;
      continue;
    }
    entry.url = permalink;
    entry.verifiedAt = new Date().toISOString();
    changed += 1;
  } catch (error) {
    console.warn(
      `oEmbed unavailable for ${permalink} (${(error as Error).message}); keeping entry unverified`,
    );
  }
}
if (changed) await writeFile(FILE, `${JSON.stringify(entries, null, 2)}\n`);
console.log(`verified ${changed} Instagram post(s)`);
