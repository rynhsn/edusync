/** Kelompokkan agenda per bulan (urut naik); item tanpa tanggal acara dibuang, id kembar dibuang. */
export function groupByMonth<T extends { id: string; eventDate: string | null }>(
  items: T[],
): { month: string; items: T[] }[] {
  const seen = new Set<string>();
  const dated = items
    .filter((i): i is T & { eventDate: string } => !!i.eventDate && !seen.has(i.id) && !!seen.add(i.id))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const groups = new Map<string, T[]>();
  for (const i of dated) {
    const month = i.eventDate.slice(0, 7);
    groups.set(month, [...(groups.get(month) ?? []), i]);
  }
  return [...groups].map(([month, list]) => ({ month, items: list }));
}
