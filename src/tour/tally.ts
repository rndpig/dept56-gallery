/** Counts votes per house, most votes first. */
export function tally(houseIds: string[]): [houseId: string, votes: number][] {
  const counts = new Map<string, number>()
  for (const id of houseIds) counts.set(id, (counts.get(id) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}
