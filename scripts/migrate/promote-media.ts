#!/usr/bin/env node
/**
 * Promotes a cached, rights-cleared WordPress cover image into the site.
 *
 *   pnpm migrate:promote <post-slug> --rights owner|licensed --alt "…" [--credit "Foto: …"]
 *
 * Copies migration/.cache/media/<sha256>.<ext> to src/assets/blog/<slug>.<ext>,
 * then sets cover/coverAlt/coverCredit/imageRights in the post frontmatter and
 * records the decision in migration/media-manifest.json. Only run this after the
 * owner confirms she owns (or licensed) the image.
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { rights: { type: 'string' }, alt: { type: 'string' }, credit: { type: 'string' } },
});
const slug = positionals[0];
if (
  !slug ||
  !values.rights ||
  !['owner', 'licensed'].includes(values.rights) ||
  !values.alt?.trim()
) {
  console.error(
    'usage: pnpm migrate:promote <slug> --rights owner|licensed --alt "description" [--credit "…"]',
  );
  process.exit(1);
}

type Item = {
  postSlug: string;
  role: string;
  cachePath?: string;
  rights: string;
  sourceUrl: string;
  promotedAt?: string;
};
const manifestPath = 'migration/media-manifest.json';
const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Item[];
const item = manifest.find((m) => m.postSlug === slug && m.role === 'cover');
if (!item?.cachePath || !existsSync(item.cachePath)) {
  console.error(`No cached cover for "${slug}". Run: pnpm migrate:wp --download-media`);
  process.exit(1);
}

const postPath = `src/content/blog/${slug}.md`;
const post = await readFile(postPath, 'utf8');
const ext = extname(item.cachePath);
await mkdir('src/assets/blog', { recursive: true });
await copyFile(item.cachePath, `src/assets/blog/${slug}${ext}`);

const fields = [
  `cover: "../../assets/blog/${slug}${ext}"`,
  `coverAlt: ${JSON.stringify(values.alt.trim())}`,
  ...(values.credit ? [`coverCredit: ${JSON.stringify(values.credit)}`] : []),
];
const updated = post
  .replace(/^imageRights: .*$/m, `imageRights: "${values.rights}"`)
  .replace(/^(cover|coverAlt|coverCredit): .*\n/gm, '')
  .replace(/^---\n/, `---\n${fields.join('\n')}\n`);
await writeFile(postPath, updated);

item.rights = values.rights;
item.promotedAt = new Date().toISOString();
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`promoted cover for ${slug} (${values.rights}) from ${item.sourceUrl}`);
