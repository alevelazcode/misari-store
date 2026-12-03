#!/usr/bin/env node
/**
 * Repeatable, authorized WordPress → Astro content migration.
 *
 * Sources (first match wins):
 *   --wxr <file.xml>   creator-provided WordPress WXR export (preferred)
 *   (default)          public WordPress REST API of misarigami.com
 *
 * Flags:
 *   --download-media   cache featured images into migration/.cache/media (gitignored,
 *                      rights unverified → never published until promoted)
 *   --dry-run          print the report without writing files
 *
 * Outputs:
 *   src/content/blog/<slug>.md          one file per post (sanitized Markdown)
 *   src/content/taxonomy/*.json         category/tag display names
 *   src/content/pages/<slug>.md         owner-authored page copy (provenance only)
 *   migration/media-manifest.json       every referenced image with rights status
 *   migration/redirects.json            legacy URL → new URL map
 *   migration/report.json               counts, drafts, dropped embeds, inaccessible items
 *
 * Usage: node scripts/migrate/wp-import.ts [--wxr export.xml] [--download-media]
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  convertBody,
  htmlToPlainText,
  sentenceCase,
  toBlogFrontmatter,
  toFrontmatter,
  toIsoUtc,
  type RawMedia,
  type RawPost,
  type Term,
} from '../lib/wp-transform.ts';
import { readWxr } from '../lib/wxr-source.ts';

const ORIGIN = 'https://misarigami.com';
const USER_AGENT = 'misari-web-migration/1.0 (+owner-authorized content migration)';
const REQUEST_GAP_MS = 1000;
const RESERVED_ROUTES = new Set([
  'blog',
  'portfolio',
  'videos',
  'tienda',
  'contacto',
  'sobre-mi',
  'privacidad',
  'cookies',
  'terminos',
  'rss.xml',
  '404',
  'about',
  'shop',
  'contact',
  'privacy',
  'terms',
]);

/** Old WordPress pages without content → closest new destination. */
const PAGE_REDIRECTS: Record<string, string> = {
  '/se-voluntario/': '/contacto/',
  '/ebooks/': '/blog/',
  '/fandubs/': '/videos/',
  '/proyecto-resiliencia/': '/sobre-mi/',
};

const { values: args } = parseArgs({
  options: {
    wxr: { type: 'string' },
    'download-media': { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

async function politeFetch(url: string): Promise<Response> {
  const wait = lastRequest + REQUEST_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

async function fetchAllPages<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; ; page += 1) {
    const sep = path.includes('?') ? '&' : '?';
    const res = await politeFetch(`${ORIGIN}/wp-json/wp/v2/${path}${sep}per_page=100&page=${page}`);
    out.push(...((await res.json()) as T[]));
    const totalPages = Number(res.headers.get('x-wp-totalpages') ?? '1');
    if (page >= totalPages) break;
  }
  return out;
}

type WpTerm = {
  id: number;
  slug: string;
  name: string;
  parent?: number;
  link: string;
  count: number;
};
type WpPost = {
  id: number;
  slug: string;
  link: string;
  status: string;
  date_gmt: string;
  modified_gmt: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt: { rendered: string };
  categories: number[];
  tags: number[];
  featured_media: number;
};
type WpPage = WpPost & { parent: number };
type WpMedia = {
  id: number;
  source_url: string;
  alt_text: string;
  caption: { rendered: string };
  mime_type: string;
  media_details?: { width?: number; height?: number };
};

type Source = {
  kind: 'wxr' | 'rest';
  posts: RawPost[];
  pages: RawPost[];
  categories: (Term & { parent: string | null; legacyUrl: string })[];
  tags: (Term & { legacyUrl: string })[];
};

async function readRestSource(): Promise<Source> {
  const robots = await (await politeFetch(`${ORIGIN}/robots.txt`)).text();
  if (/Disallow:\s*\/wp-json/i.test(robots))
    throw new Error('robots.txt disallows /wp-json; stop.');

  const cats = await fetchAllPages<WpTerm>('categories?_fields=id,slug,name,parent,link,count');
  const tags = await fetchAllPages<WpTerm>('tags?_fields=id,slug,name,link,count');
  const posts = await fetchAllPages<WpPost>(
    'posts?_fields=id,slug,link,status,date_gmt,modified_gmt,title,content,excerpt,categories,tags,featured_media',
  );
  const pages = await fetchAllPages<WpPage>(
    'pages?_fields=id,slug,link,status,date_gmt,modified_gmt,title,content,excerpt,parent,featured_media',
  );

  const mediaIds = [...new Set(posts.map((p) => p.featured_media).filter((id) => id > 0))];
  const media = new Map<number, RawMedia>();
  for (let i = 0; i < mediaIds.length; i += 100) {
    const chunk = mediaIds.slice(i, i + 100);
    const items = await fetchAllPages<WpMedia>(
      `media?include=${chunk.join(',')}&_fields=id,source_url,alt_text,caption,mime_type,media_details`,
    );
    for (const m of items) {
      media.set(m.id, {
        id: m.id,
        sourceUrl: m.source_url,
        alt: m.alt_text,
        caption: htmlToPlainText(m.caption.rendered),
        mimeType: m.mime_type,
        width: m.media_details?.width,
        height: m.media_details?.height,
      });
    }
  }

  const catById = new Map(cats.map((c) => [c.id, c]));
  const tagById = new Map(tags.map((t) => [t.id, t]));
  const toTerms = (ids: number[], map: Map<number, WpTerm>): Term[] =>
    ids.flatMap((id) => {
      const t = map.get(id);
      return t ? [{ slug: t.slug, name: t.name }] : [];
    });

  const toRaw = (p: WpPost, withTerms: boolean): RawPost => ({
    id: p.id,
    slug: decodeURIComponent(p.slug),
    link: p.link,
    titleHtml: p.title.rendered,
    contentHtml: p.content.rendered,
    excerptHtml: p.excerpt.rendered,
    dateGmt: p.date_gmt,
    modifiedGmt: p.modified_gmt,
    status: p.status,
    categories: withTerms ? toTerms(p.categories, catById) : [],
    tags: withTerms ? toTerms(p.tags, tagById) : [],
    featuredMedia: media.get(p.featured_media),
  });

  return {
    kind: 'rest',
    posts: posts.map((p) => toRaw(p, true)),
    pages: pages.map((p) => toRaw(p, false)),
    categories: cats.map((c) => ({
      slug: c.slug,
      name: c.name,
      parent: c.parent ? (catById.get(c.parent)?.slug ?? null) : null,
      legacyUrl: new URL(c.link).pathname,
    })),
    tags: tags.map((t) => ({ slug: t.slug, name: t.name, legacyUrl: new URL(t.link).pathname })),
  };
}

async function downloadMedia(
  url: string,
): Promise<{ sha256: string; cachePath: string; bytes: number }> {
  const res = await politeFetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const ext = extname(new URL(url).pathname).toLowerCase() || '.bin';
  const cachePath = join('migration/.cache/media', `${sha256}${ext}`);
  if (!existsSync(cachePath)) await writeFile(cachePath, buf);
  return { sha256, cachePath, bytes: buf.length };
}

async function main() {
  const source: Source = args.wxr
    ? readWxr(await readFile(args.wxr, 'utf8'))
    : await readRestSource();
  const knownSlugs = new Set(source.posts.map((p) => p.slug));

  type ManifestItem = {
    postSlug: string;
    role: 'cover' | 'inline';
    sourceUrl: string;
    alt: string;
    caption?: string;
    rights: 'unverified';
    sha256?: string;
    cachePath?: string;
    bytes?: number;
    width?: number;
    height?: number;
  };
  const manifest: ManifestItem[] = [];
  const redirects: { from: string; to: string }[] = [];
  const drafts: { slug: string; title: string; reasons: string[] }[] = [];
  const droppedEmbeds: { slug: string; src: string }[] = [];
  const files = new Map<string, string>();
  let rewrittenLinks = 0;

  const sorted = [...source.posts].sort((a, b) => a.id - b.id);
  const usedCategories = new Map<string, number>();
  const usedTags = new Map<string, number>();

  for (const post of sorted) {
    const fm = toBlogFrontmatter(post);
    const body = convertBody(post.contentHtml, knownSlugs);
    rewrittenLinks += body.rewrittenLinks;
    droppedEmbeds.push(...body.droppedEmbeds.map((src) => ({ slug: post.slug, src })));

    if (post.featuredMedia) {
      manifest.push({
        postSlug: post.slug,
        role: 'cover',
        sourceUrl: post.featuredMedia.sourceUrl,
        alt: post.featuredMedia.alt,
        caption: post.featuredMedia.caption || undefined,
        rights: 'unverified',
        width: post.featuredMedia.width,
        height: post.featuredMedia.height,
      });
    }
    for (const img of body.inlineImages) {
      manifest.push({
        postSlug: post.slug,
        role: 'inline',
        sourceUrl: img.sourceUrl,
        alt: img.alt,
        rights: 'unverified',
      });
    }

    if (fm.draft) drafts.push({ slug: post.slug, title: fm.title, reasons: fm.reviewNotes });
    else {
      for (const c of fm.categories) usedCategories.set(c, (usedCategories.get(c) ?? 0) + 1);
      for (const t of fm.tags) usedTags.set(t, (usedTags.get(t) ?? 0) + 1);
    }

    const legacyPath = new URL(post.link).pathname;
    if (!RESERVED_ROUTES.has(post.slug)) {
      redirects.push({ from: legacyPath, to: fm.draft ? '/blog/' : `/blog/${post.slug}/` });
    }

    const note =
      '<!-- Migrated from WordPress. Prose preserved verbatim; images omitted pending rights review (see migration/media-manifest.json). -->';
    files.set(
      `src/content/blog/${post.slug}.md`,
      `${toFrontmatter(fm)}\n\n${note}\n\n${body.markdown}\n`,
    );
  }

  // Taxonomy display data (only terms used by at least one post are kept).
  const allUsedCats = new Set(sorted.flatMap((p) => p.categories.map((c) => c.slug)));
  const allUsedTags = new Set(sorted.flatMap((p) => p.tags.map((t) => t.slug)));
  const categories = source.categories
    .filter((c) => allUsedCats.has(c.slug))
    .map((c) => ({
      id: c.slug,
      label: sentenceCase(c.name),
      parent: c.parent,
      legacyUrl: c.legacyUrl,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
  const tags = source.tags
    .filter((t) => allUsedTags.has(t.slug))
    .map((t) => ({ id: t.slug, label: sentenceCase(t.name), legacyUrl: t.legacyUrl }))
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const c of categories) {
    redirects.push({
      from: c.legacyUrl,
      to: usedCategories.has(c.id) ? `/blog/categoria/${c.id}/` : '/blog/',
    });
  }
  for (const t of tags) {
    redirects.push({
      from: t.legacyUrl,
      to: (usedTags.get(t.id) ?? 0) >= 2 ? `/blog/etiqueta/${t.id}/` : '/blog/',
    });
  }
  for (const [from, to] of Object.entries(PAGE_REDIRECTS)) redirects.push({ from, to });

  // Owner-authored page copy that has content (provenance kept; pages decide what to show).
  const pageFiles = source.pages
    // The old contact page lists private profiles (legal name) and is intentionally not imported.
    .filter((p) => p.slug === 'que-hay-aqui')
    .map((p) => {
      const body = convertBody(p.contentHtml, knownSlugs);
      const fm = toFrontmatter({
        title: htmlToPlainText(p.titleHtml),
        sourceUrl: p.link,
        retrievedAt: new Date().toISOString().slice(0, 10),
        updatedAt: toIsoUtc(p.modifiedGmt),
      });
      return [`src/content/pages/${p.slug}.md`, `${fm}\n\n${body.markdown}\n`] as const;
    });
  for (const [path, contents] of pageFiles) files.set(path, contents);

  if (args['download-media']) {
    await mkdir('migration/.cache/media', { recursive: true });
    const seen = new Map<string, Awaited<ReturnType<typeof downloadMedia>>>();
    for (const item of manifest.filter((m) => m.role === 'cover')) {
      try {
        const got = seen.get(item.sourceUrl) ?? (await downloadMedia(item.sourceUrl));
        seen.set(item.sourceUrl, got);
        Object.assign(item, got);
      } catch (error) {
        console.warn(`media download failed: ${item.sourceUrl} (${(error as Error).message})`);
      }
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    source:
      source.kind === 'wxr'
        ? `WXR export (${args.wxr})`
        : `${ORIGIN}/wp-json/wp/v2 (public REST API)`,
    counts: {
      postsDiscovered: source.posts.length,
      postsPublished: source.posts.length - drafts.length,
      postsDraftForReview: drafts.length,
      pagesDiscovered: source.pages.length,
      categoriesUsed: categories.length,
      tagsUsed: tags.length,
      coverImagesReferenced: manifest.filter((m) => m.role === 'cover').length,
      inlineImagesOmitted: manifest.filter((m) => m.role === 'inline').length,
      linksRewritten: rewrittenLinks,
      redirects: redirects.length,
    },
    drafts,
    droppedEmbeds,
    emptyPages: source.pages.filter((p) => !htmlToPlainText(p.contentHtml)).map((p) => p.link),
    notMigrated: [
      'Comments (not exposed publicly in a reusable form; request a WXR export if wanted)',
      'Images (rights unverified; see migration/media-manifest.json and `pnpm migrate:promote`)',
      'Legal/cookie page (references a previous domain; replaced by new templates pending legal review)',
    ],
  };

  if (args['dry-run']) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  // Deterministic regeneration: remove previously generated posts first.
  await mkdir('src/content/blog', { recursive: true });
  for (const f of await readdir('src/content/blog'))
    if (f.endsWith('.md')) await rm(join('src/content/blog', f));
  await mkdir('src/content/taxonomy', { recursive: true });
  await mkdir('src/content/pages', { recursive: true });
  for (const [path, contents] of files) await writeFile(path, contents);
  await writeFile(
    'src/content/taxonomy/categories.json',
    `${JSON.stringify(categories, null, 2)}\n`,
  );
  await writeFile('src/content/taxonomy/tags.json', `${JSON.stringify(tags, null, 2)}\n`);
  await writeFile('migration/media-manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(
    'migration/redirects.json',
    `${JSON.stringify(
      redirects.sort((a, b) => a.from.localeCompare(b.from)),
      null,
      2,
    )}\n`,
  );
  await writeFile('migration/report.json', `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report.counts, null, 2));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
