// Label names are matched loosely, so "#work" finds "Work" and "#inbox" finds "Inbox".

/**
 * How a label is written after "#": lower case, spaces as dashes ("Deep work" → "deep-work").
 * Capital I and İ both become "i": Turkish lower-casing would turn "Inbox" into "ınbox".
 */
export function labelSlug(name: string): string {
  return name.trim().replace(/[Iİ]/g, 'i').toLocaleLowerCase('tr').replace(/\s+/g, '-');
}

/** What label names are compared by: the slug, with "ı" and "i" counted as one letter. */
export function labelKey(name: string): string {
  return labelSlug(name).replace(/ı/g, 'i');
}

export const sameLabelName = (a: string, b: string) => labelKey(a) === labelKey(b);

/** The label `name` (or its "#slug") means; of names that differ only in case, the exact one wins. */
export function findLabelByName<L extends { name: string }>(labels: L[], name: string): L | null {
  const same = labels.filter((l) => sameLabelName(l.name, name));
  return same.find((l) => l.name.trim() === name.trim() || labelSlug(l.name) === name.trim()) ?? same[0] ?? null;
}
