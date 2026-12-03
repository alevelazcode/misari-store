import {
  getCategorySummaries,
  getPublishedPosts,
  getTagSummaries,
  getTermLabels,
} from '@/entities/article/model/queries.ts';
import { paginate } from '@/shared/lib/content/sort.ts';

export const BLOG_PAGE_SIZE = 12;

/** Data shared by /blog/ and /blog/pagina/[page]/ (computed once per build page). */
export async function loadBlogIndex() {
  const posts = await getPublishedPosts();
  const [categories, tags, labels] = await Promise.all([
    getCategorySummaries(posts),
    getTagSummaries(posts),
    getTermLabels(),
  ]);
  return { posts, pages: paginate(posts, BLOG_PAGE_SIZE), categories, tags, labels };
}
