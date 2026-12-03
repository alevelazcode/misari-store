import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisible } from '@/shared/lib/content/runtime.ts';
import { byDateDesc } from '@/shared/lib/content/sort.ts';
import { TAG_PAGE_MIN_POSTS } from './related.ts';

export type Post = CollectionEntry<'blogPosts'>;
export type TermSummary = { id: string; label: string; count: number };

export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection('blogPosts', ({ data }) => isVisible(data));
  return posts.sort(
    byDateDesc(
      (p) => p.data.publishedAt,
      (p) => p.id,
    ),
  );
}

async function labelMap(collection: 'categories' | 'tags'): Promise<Map<string, string>> {
  const entries = await getCollection(collection);
  return new Map(entries.map((e) => [e.id, e.data.label]));
}

function countTerms(
  posts: Post[],
  pick: (p: Post) => string[],
  labels: Map<string, string>,
): TermSummary[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of pick(p)) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts]
    .map(([id, count]) => ({ id, count, label: labels.get(id) ?? id }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
}

export async function getCategorySummaries(posts?: Post[]): Promise<TermSummary[]> {
  return countTerms(
    posts ?? (await getPublishedPosts()),
    (p) => p.data.categories,
    await labelMap('categories'),
  );
}

/** Tags that are worth an archive page. */
export async function getTagSummaries(posts?: Post[]): Promise<TermSummary[]> {
  const all = countTerms(
    posts ?? (await getPublishedPosts()),
    (p) => p.data.tags,
    await labelMap('tags'),
  );
  return all.filter((t) => t.count >= TAG_PAGE_MIN_POSTS);
}

export async function getTermLabels() {
  return { categories: await labelMap('categories'), tags: await labelMap('tags') };
}
