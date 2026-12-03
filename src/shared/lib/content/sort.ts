/** Explicit, stable sorting helpers — never rely on filesystem order. */
export const byDateDesc =
  <T>(getDate: (item: T) => Date, tiebreak: (item: T) => string) =>
  (a: T, b: T): number =>
    getDate(b).getTime() - getDate(a).getTime() || tiebreak(a).localeCompare(tiebreak(b), 'es');

export function paginate<T>(items: readonly T[], pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  return Array.from({ length: totalPages }, (_, i) => ({
    page: i + 1,
    totalPages,
    items: items.slice(i * pageSize, (i + 1) * pageSize),
  }));
}
