import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSettings, setSettingsRepo } from './settingsSync';
import { useGeneralStore } from './generalStore';
import { useToastStore } from './toastStore';
import { createMemorySettingsRepo, type SettingsRepo } from '../lib/settingsRepo';
import { SYNCED_SETTINGS } from '../lib/settings';
import { resetStores } from '../test/stores';

const flush = () => new Promise((r) => setTimeout(r, 0));
const stored = async (repo: SettingsRepo) =>
  Object.fromEntries((await repo.getAll()).map((r) => [r.key, JSON.parse(r.value) as unknown]));

let repo: SettingsRepo;
beforeEach(() => {
  resetStores();
  repo = createMemorySettingsRepo();
  setSettingsRepo(repo);
});

describe('loadSettings', () => {
  it('stores every synced setting the database lacks, and no device-local one', async () => {
    useGeneralStore.setState({ language: 'tr', showMenuBar: false });
    await loadSettings();
    const saved = await stored(repo);
    expect(Object.keys(saved).sort()).toEqual([...SYNCED_SETTINGS].sort());
    expect(saved.language).toBe('tr');
  });

  it('takes the stored values over the local ones', async () => {
    await repo.set('weekStartsOn', '0');
    await repo.set('language', '"tr"');
    await loadSettings();
    expect(useGeneralStore.getState()).toMatchObject({ weekStartsOn: 0, language: 'tr' });
  });

  it('writes later changes of synced settings only', async () => {
    await loadSettings();
    useGeneralStore.getState().setWorkHours(8 * 60, 17 * 60);
    useGeneralStore.getState().setShowMenuBar(false);
    await flush();
    expect(await stored(repo)).toMatchObject({ workStart: 480, workEnd: 1020 });
    expect(await stored(repo)).not.toHaveProperty('showMenuBar');
  });

  it('writes each change once when loaded twice', async () => {
    const set = vi.spyOn(repo, 'set');
    await Promise.all([loadSettings(), loadSettings()]);
    set.mockClear();
    useGeneralStore.getState().setBreakMinutes(10);
    await flush();
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('keeps the local settings and tells the user when the database fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {}); // expected log
    setSettingsRepo({ getAll: () => Promise.reject(new Error('disk')), set: async () => {} });
    useGeneralStore.setState({ language: 'tr' });
    await loadSettings();
    expect(useGeneralStore.getState().language).toBe('tr');
    expect(useToastStore.getState().toasts.map((t) => t.text)).toEqual(['Ayarlar yüklenemedi.']);
    error.mockRestore();
  });
});
