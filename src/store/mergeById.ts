// Putting records another device changed back into a store without touching the others.

/**
 * `list` with the records whose id is in `ids` replaced by `fresh` (in place), dropped when
 * `fresh` lacks them (deleted), and new ones added at the end.
 */
export function mergeById<T extends { id: string }>(list: T[], ids: ReadonlySet<string>, fresh: T[]): T[] {
  const byId = new Map(fresh.map((item) => [item.id, item]));
  const merged = list.flatMap((item) => {
    if (!ids.has(item.id)) return [item];
    const next = byId.get(item.id);
    byId.delete(item.id);
    return next ? [next] : [];
  });
  return [...merged, ...byId.values()];
}

/** The selected id, unless another device deleted that record. */
export const keepSelection = <T extends { id: string }>(
  selected: string | null,
  ids: ReadonlySet<string>,
  fresh: T[],
) => (selected && ids.has(selected) && !fresh.some((item) => item.id === selected) ? null : selected);
