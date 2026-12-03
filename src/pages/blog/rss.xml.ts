import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublishedPosts, getTermLabels } from '@/entities/article/model/queries.ts';
import { siteConfig } from '@/app/config/site.ts';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  const { categories } = await getTermLabels();
  return rss({
    title: `Blog de ${siteConfig.name}`,
    description: 'Pensamientos, poemas, relatos y reseñas de Misari Gami.',
    site: context.site ?? 'https://misarigami.com',
    customData: `<language>${siteConfig.locale.toLowerCase()}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.publishedAt,
      link: `/blog/${post.id}/`,
      categories: post.data.categories.map((c) => categories.get(c) ?? c),
    })),
  });
}
