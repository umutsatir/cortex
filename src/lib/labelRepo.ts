import type { Label } from '../types';

/** Where labels are stored. SQLite inside Tauri (see `db.ts`), memory in the browser and tests. */
export interface LabelRepo {
  /** Every label that isn't deleted, in the order they were made. */
  getAll: () => Promise<Label[]>;
  /** Adds `label`, or overwrites the one with its id (and brings it back if deleted). */
  create: (label: Label) => Promise<void>;
  /** Marks the label deleted; tasks keep its id, which no longer matches a label. */
  delete: (id: string) => Promise<void>;
}

/** Keeps labels for the lifetime of the page; nothing survives a reload. */
export function createMemoryLabelRepo(initial: Label[] = []): LabelRepo {
  const rows = new Map(initial.map((l) => [l.id, l]));
  const deleted = new Set<string>();
  return {
    getAll: async () => [...rows.values()].filter((l) => !deleted.has(l.id)),
    create: async (label) => {
      rows.set(label.id, label);
      deleted.delete(label.id);
    },
    delete: async (id) => {
      if (rows.has(id)) deleted.add(id);
    },
  };
}

/** Where versions before 0.8 kept labels: a zustand persist save in localStorage. */
export const LEGACY_LABELS_KEY = 'cortex-labels';

const isLabel = (v: unknown): v is Label =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as Label).id === 'string' &&
  typeof (v as Label).name === 'string' &&
  typeof (v as Label).color === 'string';

/** The labels in an old `cortex-labels` save; empty when there is none or it can't be read. */
export function parseLegacyLabels(raw: string | null): Label[] {
  if (!raw) return [];
  try {
    const labels: unknown = JSON.parse(raw)?.state?.labels;
    return Array.isArray(labels) ? labels.filter(isLabel).map(({ id, name, color }) => ({ id, name, color })) : [];
  } catch (e) {
    // A damaged save can't be recovered; the user still has an app without those labels.
    console.error('[labels] Unreadable saved labels', e);
    return [];
  }
}
