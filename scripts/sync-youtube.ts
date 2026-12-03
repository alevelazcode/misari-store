#!/usr/bin/env node
/**
 * Syncs recent uploads from the channel's public, keyless RSS feed
 * (https://www.youtube.com/feeds/videos.xml?channel_id=…) into
 * src/content/videos/youtube.json and downloads each video's own thumbnail
 * into src/assets/videos/<id>.jpg as a local click-to-load poster.
 *
 * Curated fields (category, featured, hidden) are preserved across runs.
 * No API key, no quota. Run manually: `pnpm sync:youtube`. The site build
 * never calls YouTube; if this script fails, the committed JSON stays valid.
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { XMLParser } from 'fast-xml-parser';

const CHANNEL_ID = 'UC5S8yIekHF46FBDHK2f0MgQ';
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const DATA = 'src/content/videos/youtube.json';
const UA = 'misari-web-sync/1.0';

type Entry = {
  platform: 'youtube';
  id: string;
  title: string;
  publishedAt: string;
  category: string;
  format: 'short' | 'landscape';
  featured: boolean;
  hidden: boolean;
  poster?: string;
};

const res = await fetch(FEED, { headers: { 'User-Agent': UA } });
if (!res.ok) throw new Error(`Feed request failed: ${res.status}`);
const xml = await res.text();
const feed = new XMLParser({ ignoreAttributes: false }).parse(xml) as {
  feed: { author?: { uri?: string }; entry?: unknown };
};
if (!String(feed.feed.author?.uri ?? '').endsWith(CHANNEL_ID))
  throw new Error('Unexpected channel in feed');

const rawEntries = (Array.isArray(feed.feed.entry) ? feed.feed.entry : [feed.feed.entry]).filter(
  Boolean,
) as {
  'yt:videoId': string;
  title: string;
  published: string;
}[];

const existing: Entry[] = existsSync(DATA)
  ? (JSON.parse(await readFile(DATA, 'utf8')) as Entry[])
  : [];
const byId = new Map(existing.map((e) => [e.id, e]));

for (const raw of rawEntries) {
  const id = String(raw['yt:videoId']);
  if (!/^[\w-]{11}$/.test(id)) continue;
  const prev = byId.get(id);
  byId.set(id, {
    platform: 'youtube',
    id,
    title: String(raw.title),
    publishedAt: new Date(raw.published).toISOString(),
    category: prev?.category ?? 'otros',
    // The RSS feed does not say whether an upload is a Short; curate new entries manually.
    format: prev?.format ?? 'short',
    featured: prev?.featured ?? false,
    hidden: prev?.hidden ?? false,
    ...(prev?.poster ? { poster: prev.poster } : {}),
  });
}

for (const entry of byId.values()) {
  const target = `src/assets/videos/${entry.id}.jpg`;
  if (!existsSync(target)) {
    // maxresdefault is not generated for every upload; hqdefault always exists.
    for (const name of ['maxresdefault', 'hqdefault']) {
      const img = await fetch(`https://i.ytimg.com/vi/${entry.id}/${name}.jpg`, {
        headers: { 'User-Agent': UA },
      });
      if (img.ok) {
        await writeFile(target, Buffer.from(await img.arrayBuffer()));
        break;
      }
    }
  }
  if (existsSync(target)) entry.poster = `${entry.id}.jpg`;
}

const out = [...byId.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
await writeFile(DATA, `${JSON.stringify(out, null, 2)}\n`);
console.log(`synced ${rawEntries.length} feed entries; ${out.length} videos in ${DATA}`);
