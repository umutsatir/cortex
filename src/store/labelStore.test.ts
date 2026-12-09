import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLabelRepo, useLabelStore } from './labelStore';
import { createMemoryLabelRepo, LEGACY_LABELS_KEY, type LabelRepo } from '../lib/labelRepo';
import { resetStores, toastTexts } from '../test/stores';
import type { Label } from '../types';

const work: Label = { id: 'l1', name: 'Work', color: '#10B981' };
const home: Label = { id: 'l2', name: 'Home', color: '#EF4444' };

const items = new Map<string, string>();
const legacySave = (labels: Label[]) => JSON.stringify({ state: { labels }, version: 1 });
const labels = () => useLabelStore.getState().labels;

beforeEach(() => {
  resetStores();
  items.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => items.get(k) ?? null,
    removeItem: (k: string) => items.delete(k),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('label store', () => {
  it('load reads the labels from storage', async () => {
    setLabelRepo(createMemoryLabelRepo([work]));
    await useLabelStore.getState().load();
    expect(labels()).toEqual([work]);
  });

  it('load moves labels from an old localStorage save into storage, once', async () => {
    const repo = createMemoryLabelRepo([home]);
    setLabelRepo(repo);
    items.set(LEGACY_LABELS_KEY, legacySave([home, work]));
    await useLabelStore.getState().load();
    expect(labels()).toEqual([home, work]);
    expect(await repo.getAll()).toEqual([home, work]);
    expect(items.has(LEGACY_LABELS_KEY)).toBe(false);
  });

  it('keeps the old save and still shows its labels when storage fails', async () => {
    const failing: LabelRepo = {
      ...createMemoryLabelRepo(),
      getAll: () => Promise.reject(new Error('disk')),
    };
    setLabelRepo(failing);
    items.set(LEGACY_LABELS_KEY, legacySave([work]));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await useLabelStore.getState().load();
    expect(labels()).toEqual([work]);
    expect(items.has(LEGACY_LABELS_KEY)).toBe(true);
    expect(toastTexts()).toEqual(['Couldn’t load your labels.']);
    error.mockRestore();
  });

  it('add and delete are written to storage', async () => {
    const repo = createMemoryLabelRepo();
    setLabelRepo(repo);
    const label = useLabelStore.getState().addLabel('Gym', '#F59E0B');
    expect(labels()).toEqual([label]);
    await vi.waitFor(async () => expect(await repo.getAll()).toEqual([label]));
    useLabelStore.getState().deleteLabel(label.id);
    expect(labels()).toEqual([]);
    await vi.waitFor(async () => expect(await repo.getAll()).toEqual([]));
  });
});
