import { describe, expect, it } from 'vitest';
import {
  buildDescription,
  convertBody,
  reviewNotesFor,
  rewriteLegacyLink,
  sentenceCase,
  toBlogFrontmatter,
  toFrontmatter,
  toIsoUtc,
} from '../../scripts/lib/wp-transform.ts';
import { readWxr } from '../../scripts/lib/wxr-source.ts';

const slugs = new Set(['taza-de-te-verde-y-miel']);

describe('convertBody (untrusted HTML → safe Markdown)', () => {
  it('strips scripts, handlers, styles and iframes', () => {
    const { markdown } = convertBody(
      '<p onclick="x()">Hola <script>alert(1)</script><style>p{}</style><b>mundo</b></p><iframe src="https://evil.example/x"></iframe>',
      slugs,
    );
    expect(markdown).toBe('Hola **mundo**');
    expect(markdown).not.toMatch(/<|script|onclick/);
  });

  it('drops javascript: links but keeps their text', () => {
    expect(convertBody('<p><a href="javascript:alert(1)">clic</a></p>', slugs).markdown).toBe(
      'clic',
    );
  });

  it('keeps poem line breaks as hard breaks', () => {
    expect(convertBody('<p>Verso uno<br>Verso dos</p>', slugs).markdown).toBe(
      'Verso uno  \nVerso dos',
    );
  });

  it('reports images instead of publishing them', () => {
    const r = convertBody(
      '<p>Texto<img src="https://misarigami.com/wp-content/uploads/a.jpg" alt="A"></p>',
      slugs,
    );
    expect(r.markdown).toBe('Texto');
    expect(r.inlineImages).toEqual([
      { sourceUrl: 'https://misarigami.com/wp-content/uploads/a.jpg', alt: 'A' },
    ]);
  });

  it('turns YouTube iframes into plain links and reports other embeds', () => {
    const r = convertBody(
      '<iframe src="https://www.youtube.com/embed/pUDDyxTKesQ"></iframe><iframe src="https://w.soundcloud.com/x"></iframe>',
      slugs,
    );
    expect(r.markdown).toContain(
      '[Ver video en YouTube](https://www.youtube.com/watch?v=pUDDyxTKesQ)',
    );
    expect(r.droppedEmbeds).toEqual(['https://w.soundcloud.com/x']);
  });

  it('never produces a Markdown link spanning paragraphs', () => {
    const r = convertBody(
      '<a href="https://misarigami.com/contacto/"><p>Uno</p><p>Dos ❤️</p></a>',
      slugs,
    );
    expect(r.markdown).toBe('Uno\n\n[Dos ❤️](/contacto/)');
  });

  it('rewrites legacy internal links to new routes', () => {
    const r = convertBody(
      '<p><a href="https://misarigami.com/taza-de-te-verde-y-miel/">leer</a></p>',
      slugs,
    );
    expect(r.markdown).toBe('[leer](/blog/taza-de-te-verde-y-miel/)');
    expect(r.rewrittenLinks).toBe(1);
  });
});

describe('helpers', () => {
  it('rewriteLegacyLink handles staging host and external links', () => {
    expect(rewriteLegacyLink('https://snow-deer-804333.hostingersite.com/contacto/', slugs)).toBe(
      '/contacto/',
    );
    expect(rewriteLegacyLink('https://example.com/a', slugs)).toBe('https://example.com/a');
    expect(rewriteLegacyLink('ftp://x', slugs)).toBeNull();
  });

  it('builds a clean description', () => {
    expect(buildDescription('<p>Hola mundo [&hellip;]</p>', '')).toBe('Hola mundo');
    expect(buildDescription('', `<p>${'palabra '.repeat(60)}</p>`).length).toBeLessThanOrEqual(160);
  });

  it('sentence-cases only ALL-CAPS taxonomy names', () => {
    expect(sentenceCase('PENSARES DESCLASIFICADOS')).toBe('Pensares desclasificados');
    expect(sentenceCase('BITÁCORA DE UN YO')).toBe('Bitácora de un yo');
    expect(sentenceCase('Mi credo')).toBe('Mi credo');
  });

  it('normalises WordPress GMT dates', () => {
    expect(toIsoUtc('2021-04-02T15:46:45')).toBe('2021-04-02T15:46:45.000Z');
    expect(toIsoUtc('2021-04-02 15:46:45')).toBe('2021-04-02T15:46:45.000Z');
    expect(() => toIsoUtc('nope')).toThrow();
  });

  it('flags health/news posts for review and drafts them', () => {
    const post = {
      id: 1,
      slug: 's',
      link: 'https://misarigami.com/s/',
      titleHtml: 'T &amp; T',
      contentHtml: '<p>x</p>',
      excerptHtml: '',
      dateGmt: '2020-01-01T00:00:00',
      modifiedGmt: '2019-12-31T00:00:00',
      status: 'publish',
      categories: [{ slug: 'salud', name: 'SALUD' }],
      tags: [],
    };
    expect(reviewNotesFor(post)).toHaveLength(1);
    const fm = toBlogFrontmatter(post);
    expect(fm.draft).toBe(true);
    expect(fm.title).toBe('T & T');
    expect(fm.updatedAt).toBeUndefined();
  });

  it('serialises frontmatter with quoted strings', () => {
    expect(toFrontmatter({ title: 'a: "b"', tags: [], n: 1 })).toBe(
      '---\ntitle: "a: \\"b\\""\ntags: []\nn: 1\n---',
    );
  });
});

describe('readWxr', () => {
  it('reads posts, terms and featured images from a WXR export', () => {
    const xml = `<?xml version="1.0"?>
<rss xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/" xmlns:wp="http://wordpress.org/export/1.2/"><channel>
<wp:category><wp:category_nicename>poemas</wp:category_nicename><wp:category_parent></wp:category_parent><wp:cat_name><![CDATA[POEMAS]]></wp:cat_name></wp:category>
<item><title>Foto</title><wp:post_id>9</wp:post_id><wp:post_type>attachment</wp:post_type><wp:status>inherit</wp:status><wp:attachment_url>https://misarigami.com/a.jpg</wp:attachment_url></item>
<item><title>Hola</title><link>https://misarigami.com/hola/</link><wp:post_id>5</wp:post_id><wp:post_name>hola</wp:post_name><wp:post_type>post</wp:post_type><wp:status>publish</wp:status>
<wp:post_date_gmt>2020-01-02 03:04:05</wp:post_date_gmt><content:encoded><![CDATA[<p>Texto</p>]]></content:encoded><excerpt:encoded><![CDATA[]]></excerpt:encoded>
<category domain="category" nicename="poemas"><![CDATA[POEMAS]]></category><category domain="post_tag" nicename="amor"><![CDATA[amor]]></category>
<wp:postmeta><wp:meta_key>_thumbnail_id</wp:meta_key><wp:meta_value>9</wp:meta_value></wp:postmeta></item>
</channel></rss>`;
    const result = readWxr(xml);
    expect(result.posts).toHaveLength(1);
    const post = result.posts[0]!;
    expect(post.slug).toBe('hola');
    expect(post.categories).toEqual([{ slug: 'poemas', name: 'POEMAS' }]);
    expect(post.tags).toEqual([{ slug: 'amor', name: 'amor' }]);
    expect(post.featuredMedia?.sourceUrl).toBe('https://misarigami.com/a.jpg');
    expect(result.categories[0]?.slug).toBe('poemas');
  });
});
