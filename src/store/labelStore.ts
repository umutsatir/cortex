import { create } from 'zustand';
import type { Label } from '../types';
import { createLabelRepo } from '../lib/db';
import { LEGACY_LABELS_KEY, parseLegacyLabels, type LabelRepo } from '../lib/labelRepo';
import { reportStorageError, SAVE_FAILED } from './storageError';
import { mergeById } from './mergeById';

export type { Label };

export const PRESET_COLORS = ['#10B981', '#6366F1', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#EC4899', '#F97316'];

let repo: LabelRepo = createLabelRepo();

/** Swaps the storage (tests start each case with a fresh in-memory repo). */
export function setLabelRepo(next: LabelRepo) {
  repo = next;
}

// Node (tests) has no localStorage.
const storage = () => (typeof localStorage === 'undefined' ? null : localStorage);

interface LabelStore {
  labels: Label[];
  /** Reads the labels from storage, first moving any that versions before 0.8 left in localStorage. */
  load: () => Promise<void>;
  addLabel: (name: string, color: string) => Label;
  deleteLabel: (id: string) => void;
  /** Adds labels as given, keeping their ids (import). */
  putLabels: (labels: Label[]) => void;
  /** Reads `ids` again after another device changed them (see `taskStore.refresh`). */
  refresh: (ids: string[]) => Promise<void>;
}

/** Writes in the background; on failure the in-memory change stays and the user is told. */
const persist = (write: Promise<void>) => write.catch((e: unknown) => reportStorageError(SAVE_FAILED, e));

export const useLabelStore = create<LabelStore>((set) => ({
  labels: [],

  load: async () => {
    const legacy = parseLegacyLabels(storage()?.getItem(LEGACY_LABELS_KEY) ?? null);
    try {
      const stored = await repo.getAll();
      const missing = legacy.filter((l) => !stored.some((s) => s.id === l.id));
      for (const label of missing) await repo.create(label);
      // Only once every label is in the database, so a failed move is tried again next launch.
      if (legacy.length > 0) storage()?.removeItem(LEGACY_LABELS_KEY);
      set({ labels: missing.length > 0 ? await repo.getAll() : stored });
    } catch (e) {
      reportStorageError('Couldn’t load your labels.', e);
      if (legacy.length > 0) set({ labels: legacy });
    }
  },

  addLabel: (name, color) => {
    const label: Label = { id: crypto.randomUUID(), name, color };
    set((s) => ({ labels: [...s.labels, label] }));
    void persist(repo.create(label));
    return label;
  },

  deleteLabel: (id) => {
    set((s) => ({ labels: s.labels.filter((l) => l.id !== id) }));
    void persist(repo.delete(id));
  },

  refresh: async (ids) => {
    try {
      const want = new Set(ids);
      const fresh = (await repo.getAll()).filter((l) => want.has(l.id));
      set((s) => ({ labels: mergeById(s.labels, want, fresh) }));
    } catch (e) {
      reportStorageError('Couldn’t load your labels.', e);
    }
  },

  putLabels: (labels) => {
    set((s) => ({ labels: [...s.labels.filter((l) => !labels.some((n) => n.id === l.id)), ...labels] }));
    for (const label of labels) void persist(repo.create(label));
  },
}));

export function getLabelById(id: string | null): Label | null {
  if (!id) return null;
  return useLabelStore.getState().labels.find((l) => l.id === id) ?? null;
}

/** How a label is written after "#": lower case, spaces as dashes ("Deep work" → "deep-work"). */
export function labelSlug(name: string): string {
  return name.trim().toLocaleLowerCase('tr').replace(/\s+/g, '-');
}

export function findLabelBySlug(slug: string): Label | null {
  const want = labelSlug(slug);
  return useLabelStore.getState().labels.find((l) => labelSlug(l.name) === want) ?? null;
}
