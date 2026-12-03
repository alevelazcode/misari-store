/**
 * WordPress eXtended RSS (WXR) export reader. Preferred migration source
 * because it includes drafts, exact dates and attachment metadata.
 */
import { XMLParser } from 'fast-xml-parser';
import type { RawMedia, RawPost, Term } from './wp-transform.ts';

type XmlNode = Record<string, unknown>;

const asArray = <T>(v: T | T[] | undefined): T[] =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];
const text = (v: unknown): string => {
  if (v === undefined || v === null) return '';
  if (typeof v === 'object' && '#text' in (v as XmlNode)) return String((v as XmlNode)['#text']);
  return String(v);
};

export type WxrResult = {
  kind: 'wxr';
  posts: RawPost[];
  pages: RawPost[];
  categories: (Term & { parent: string | null; legacyUrl: string })[];
  tags: (Term & { legacyUrl: string })[];
};

export function readWxr(xml: string): WxrResult {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    cdataPropName: false,
    processEntities: true,
    htmlEntities: true,
  });
  const doc = parser.parse(xml) as XmlNode;
  const channel = ((doc.rss as XmlNode | undefined)?.channel ?? {}) as XmlNode;
  const items = asArray(channel.item as XmlNode | XmlNode[] | undefined);

  const attachments = new Map<string, RawMedia>();
  for (const item of items) {
    if (text(item['wp:post_type']) !== 'attachment') continue;
    const id = text(item['wp:post_id']);
    const meta = asArray(item['wp:postmeta'] as XmlNode | XmlNode[] | undefined);
    const alt = meta.find((m) => text(m['wp:meta_key']) === '_wp_attachment_image_alt');
    attachments.set(id, {
      id: Number(id),
      sourceUrl: text(item['wp:attachment_url']),
      alt: alt ? text(alt['wp:meta_value']) : '',
      caption: text(item['excerpt:encoded']),
      mimeType: '',
    });
  }

  const toRaw = (item: XmlNode): RawPost => {
    const cats = asArray(item.category as XmlNode | XmlNode[] | undefined);
    const terms = (domain: string): Term[] =>
      cats
        .filter((c) => c['@_domain'] === domain)
        .map((c) => ({ slug: text(c['@_nicename']), name: text(c) }));
    const meta = asArray(item['wp:postmeta'] as XmlNode | XmlNode[] | undefined);
    const thumb = meta.find((m) => text(m['wp:meta_key']) === '_thumbnail_id');
    return {
      id: Number(text(item['wp:post_id'])),
      slug: decodeURIComponent(text(item['wp:post_name'])),
      link: text(item.link),
      titleHtml: text(item.title),
      contentHtml: text(item['content:encoded']),
      excerptHtml: text(item['excerpt:encoded']),
      dateGmt: text(item['wp:post_date_gmt']),
      modifiedGmt: text(item['wp:post_modified_gmt']) || text(item['wp:post_date_gmt']),
      status: text(item['wp:status']),
      categories: terms('category'),
      tags: terms('post_tag'),
      featuredMedia: thumb ? attachments.get(text(thumb['wp:meta_value'])) : undefined,
    };
  };

  const byType = (type: string) =>
    items
      .filter((i) => text(i['wp:post_type']) === type && text(i['wp:status']) !== 'trash')
      .map(toRaw);

  const categories = asArray(channel['wp:category'] as XmlNode | XmlNode[] | undefined).map((c) => {
    const slug = text(c['wp:category_nicename']);
    const parent = text(c['wp:category_parent']) || null;
    return { slug, name: text(c['wp:cat_name']), parent, legacyUrl: `/category/${slug}/` };
  });
  const tags = asArray(channel['wp:tag'] as XmlNode | XmlNode[] | undefined).map((t) => {
    const slug = text(t['wp:tag_slug']);
    return { slug, name: text(t['wp:tag_name']), legacyUrl: `/tag/${slug}/` };
  });

  return { kind: 'wxr', posts: byType('post'), pages: byType('page'), categories, tags };
}
