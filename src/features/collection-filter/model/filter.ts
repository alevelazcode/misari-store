/** Pure filtering logic for CollectionFilter (unit-tested). */
export type FacetSelection = Record<string, string>;

export function matchesSelection(
  itemData: Record<string, string | undefined>,
  selection: FacetSelection,
): boolean {
  return Object.entries(selection).every(([key, value]) => !value || itemData[key] === value);
}

export function countLabel(count: number, one: string, many: string): string {
  return count === 0 ? `No hay ${many} con esos filtros.` : `${count} ${count === 1 ? one : many}`;
}

/** Builds sorted facet options from item values (empty values ignored). */
export function facetOptions(
  values: (string | undefined)[],
  sort: 'asc' | 'desc' = 'asc',
): string[] {
  const unique = [...new Set(values.filter((v): v is string => Boolean(v)))];
  unique.sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  return sort === 'desc' ? unique.reverse() : unique;
}
