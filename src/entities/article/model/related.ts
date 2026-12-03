/** Scores related posts by shared categories (×2) and tags (×1); pure. */
export type RelatableItem = { id: string; categories: string[]; tags: string[]; publishedAt: Date };

export function relatedItems<T extends RelatableItem>(
  current: RelatableItem,
  all: readonly T[],
  limit = 3,
): T[] {
  const cats = new Set(current.categories);
  const tags = new Set(current.tags);
  return all
    .filter((item) => item.id !== current.id)
    .map((item) => ({
      item,
      score:
        item.categories.filter((c) => cats.has(c)).length * 2 +
        item.tags.filter((t) => tags.has(t)).length,
    }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.item.publishedAt.getTime() - a.item.publishedAt.getTime(),
    )
    .slice(0, limit)
    .map((x) => x.item);
}

/** Tags with fewer posts than this get no archive page (thin-content guard). */
export const TAG_PAGE_MIN_POSTS = 2;
