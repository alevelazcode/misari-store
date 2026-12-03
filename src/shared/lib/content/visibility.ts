/** Pure visibility rule shared by every collection (unit-tested). */
export type Publishable = { draft?: boolean | undefined; fixture?: boolean | undefined };

export function isPublic(entry: Publishable, showFixtures: boolean): boolean {
  if (entry.draft) return false;
  if (entry.fixture && !showFixtures) return false;
  return true;
}
