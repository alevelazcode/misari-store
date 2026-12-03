/**
 * Pure, deterministic WordPress → Markdown transformation used by the
 * migration CLI (scripts/migrate/wp-import.ts). No network or filesystem.
 *
 * Imported HTML is treated as untrusted: it is reduced to a strict allowlist
 * with sanitize-html *before* Markdown conversion, so no raw HTML, scripts,
 * event handlers, iframes or styles survive into the content collection.
 */
import sanitizeHtml from 'sanitize-html';
import TurndownService from 'turndown';

export type Term = { slug: string; name: string };

export type RawMedia = {
  id: number;
  sourceUrl: string;
  alt: string;
  caption: string;
  mimeType: string;
  width?: number | undefined;
  height?: number | undefined;
};

export type RawPost = {
  id: number;
  slug: string;
  link: string;
  titleHtml: string;
  contentHtml: string;
  excerptHtml: string;
  dateGmt: string;
  modifiedGmt: string;
  status: string;
  categories: Term[];
  tags: Term[];
  featuredMedia?: RawMedia | undefined;
};

export type InlineMediaRef = { sourceUrl: string; alt: string };

export type ConvertedBody = {
  markdown: string;
  inlineImages: InlineMediaRef[];
  droppedEmbeds: string[];
  rewrittenLinks: number;
};

/** Hosts that served this WordPress install (production + Hostinger staging). */
export const LEGACY_HOSTS = [
  'misarigami.com',
  'www.misarigami.com',
  'snow-deer-804333.hostingersite.com',
];

/** Category slugs whose posts are imported as drafts pending owner review. */
export const REVIEW_RULES: { categories: string[]; postIds?: number[]; note: string }[] = [
  {
    categories: ['salud', 'tips-de-belleza'],
    note: 'Health/beauty advice: needs owner (and ideally professional) review before republishing.',
  },
  {
    categories: ['mediatico', 'gamerland', 'farandula'],
    note: 'Dated news/promotional content: confirm it is still accurate and fully owner-written.',
  },
  {
    categories: [],
    postIds: [1042],
    note: 'Touches on medical decisions: needs owner review before republishing.',
  },
];

const decodeEntities = (s: string): string =>
  s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&hellip;/g, '…')
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&amp;/g, '&');

/** HTML fragment → single-line plain text. */
export function htmlToPlainText(html: string): string {
  const text = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
  return decodeEntities(text).replace(/\s+/g, ' ').trim();
}

/** Excerpt cleanup: strips WP "read more" artefacts and trims to a meta-description length. */
export function buildDescription(excerptHtml: string, contentHtml: string, max = 158): string {
  let text = htmlToPlainText(excerptHtml || '')
    .replace(/\s*(\[(…|&hellip;|\.\.\.)\]|Seguir leyendo.*|Leer más.*)$/i, '')
    .trim();
  if (!text) text = htmlToPlainText(contentHtml);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : max).replace(/[,;:.\s]+$/, '')}…`;
}

/** WordPress UPPERCASE taxonomy names → Spanish sentence case for display. */
export function sentenceCase(name: string): string {
  const decoded = decodeEntities(name).trim();
  if (decoded !== decoded.toLocaleUpperCase('es')) return decoded;
  const lower = decoded.toLocaleLowerCase('es');
  return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
}

export function toIsoUtc(wpGmt: string): string {
  // WP REST `date_gmt` has no zone designator; WXR uses "YYYY-MM-DD HH:MM:SS".
  const normalized = wpGmt.trim().replace(' ', 'T');
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(normalized) ? normalized : `${normalized}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid WordPress date: ${wpGmt}`);
  return date.toISOString();
}

export function reviewNotesFor(post: Pick<RawPost, 'id' | 'categories'>): string[] {
  const slugs = new Set(post.categories.map((c) => c.slug));
  return REVIEW_RULES.filter(
    (rule) => rule.categories.some((c) => slugs.has(c)) || rule.postIds?.includes(post.id),
  ).map((rule) => rule.note);
}

/** Rewrites legacy absolute post links to new relative blog routes. */
export function rewriteLegacyLink(href: string, knownSlugs: ReadonlySet<string>): string | null {
  let url: URL;
  try {
    url = new URL(href, 'https://misarigami.com/');
  } catch {
    return null;
  }
  if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) return null;
  if (!LEGACY_HOSTS.includes(url.hostname)) return url.href;
  const slug = url.pathname.split('/').filter(Boolean).at(-1) ?? '';
  if (knownSlugs.has(slug)) return `/blog/${slug}/`;
  if (url.pathname === '/' || url.pathname === '') return '/';
  if (/^\/contacto\/?$/.test(url.pathname)) return '/contacto/';
  return url.href;
}

const youtubeIdFrom = (src: string): string | null => {
  const m = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/.exec(
    src,
  );
  return m?.[1] ?? null;
};

function createTurndown(): TurndownService {
  const td = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '_',
    strongDelimiter: '**',
    linkStyle: 'inlined',
  });
  // Drop anything that is not text-bearing; sanitize-html already removed most.
  td.remove(['script', 'style', 'noscript']);
  // WordPress sometimes wraps several paragraphs in one <a>. A Markdown link cannot
  // span blank lines, so keep the earlier paragraphs as text and link the last one.
  td.addRule('multiParagraphLink', {
    filter: (node) => node.nodeName === 'A' && Boolean(node.getAttribute('href')),
    replacement: (content, node) => {
      const href = (node as HTMLElement).getAttribute('href') ?? '';
      const parts = content.trim().split(/\n{2,}/);
      const last = parts.pop() ?? '';
      const link = last.trim() ? `[${last.trim()}](${href})` : '';
      return [...parts, link].filter(Boolean).join('\n\n');
    },
  });
  return td;
}

/**
 * Converts a WordPress post body into safe Markdown.
 * Images are removed and reported (rights are unverified); YouTube iframes
 * become plain "watch on YouTube" links; other embeds are dropped and reported.
 */
export function convertBody(html: string, knownSlugs: ReadonlySet<string>): ConvertedBody {
  const inlineImages: InlineMediaRef[] = [];
  const droppedEmbeds: string[] = [];
  let rewrittenLinks = 0;

  const clean = sanitizeHtml(html, {
    allowedTags: [
      'p',
      'br',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'strong',
      'b',
      'em',
      'i',
      's',
      'del',
      'blockquote',
      'ul',
      'ol',
      'li',
      'a',
      'hr',
      'pre',
      'code',
    ],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'figcaption'],
    exclusiveFilter: (frame) =>
      frame.tag === 'p' && !frame.text.trim() && !frame.mediaChildren.length,
    transformTags: {
      h1: 'h2',
      img: (_tagName, attribs): sanitizeHtml.Tag => {
        if (attribs.src) inlineImages.push({ sourceUrl: attribs.src, alt: attribs.alt ?? '' });
        return { tagName: 'span', attribs: {}, text: '' };
      },
      iframe: (_tagName, attribs): sanitizeHtml.Tag => {
        const id = attribs.src ? youtubeIdFrom(attribs.src) : null;
        if (id) {
          return {
            tagName: 'a',
            attribs: { href: `https://www.youtube.com/watch?v=${id}` },
            text: 'Ver video en YouTube',
          };
        }
        if (attribs.src) droppedEmbeds.push(attribs.src);
        return { tagName: 'span', attribs: {}, text: '' };
      },
      a: (_tagName, attribs): sanitizeHtml.Tag => {
        const href = attribs.href ? rewriteLegacyLink(attribs.href, knownSlugs) : null;
        if (href && href !== attribs.href) rewrittenLinks += 1;
        return href ? { tagName: 'a', attribs: { href } } : { tagName: 'span', attribs: {} };
      },
    },
  });

  const markdown = createTurndown()
    .turndown(clean)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, (m) => (m.startsWith('  ') ? '  \n' : '\n'))
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { markdown, inlineImages, droppedEmbeds, rewrittenLinks };
}

/** Minimal YAML serializer for our flat frontmatter (strings are always JSON-quoted). */
export function toFrontmatter(data: Record<string, unknown>): string {
  const lines: string[] = ['---'];
  const scalar = (v: unknown): string =>
    typeof v === 'string'
      ? JSON.stringify(v)
      : typeof v === 'number' || typeof v === 'boolean'
        ? String(v)
        : 'null';
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      if (value.length === 0) lines.push(`${key}: []`);
      else lines.push(`${key}:`, ...value.map((v) => `  - ${scalar(v)}`));
    } else if (value && typeof value === 'object') {
      lines.push(`${key}:`);
      for (const [k, v] of Object.entries(value))
        if (v !== undefined) lines.push(`  ${k}: ${scalar(v)}`);
    } else {
      lines.push(`${key}: ${scalar(value)}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

export type BlogFrontmatter = {
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string | undefined;
  categories: string[];
  tags: string[];
  draft: boolean;
  reviewNotes: string[];
  imageRights: 'unverified';
  legacy: { wpId: number; url: string };
};

export function toBlogFrontmatter(post: RawPost): BlogFrontmatter {
  const reviewNotes = reviewNotesFor(post);
  const publishedAt = toIsoUtc(post.dateGmt);
  const modifiedAt = toIsoUtc(post.modifiedGmt);
  return {
    title: htmlToPlainText(post.titleHtml) || post.slug,
    description: buildDescription(post.excerptHtml, post.contentHtml),
    publishedAt,
    // WordPress keeps modified < published for scheduled posts; only keep real updates.
    updatedAt: modifiedAt > publishedAt ? modifiedAt : undefined,
    categories: post.categories.map((c) => c.slug),
    tags: post.tags.map((t) => t.slug),
    draft: post.status !== 'publish' || reviewNotes.length > 0,
    reviewNotes,
    imageRights: 'unverified',
    legacy: { wpId: post.id, url: post.link },
  };
}
