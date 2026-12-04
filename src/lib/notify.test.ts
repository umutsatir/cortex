import { beforeEach, describe, expect, it, vi } from 'vitest';

const plugin = vi.hoisted(() => ({
  isPermissionGranted: vi.fn(),
  requestPermission: vi.fn(),
  sendNotification: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-notification', () => plugin);

import { notify, resetNotifyPermission } from './notify';

beforeEach(() => {
  resetNotifyPermission();
  Object.values(plugin).forEach((f) => f.mockReset());
});

describe('notify', () => {
  it('sends right away when already allowed, asking only once', async () => {
    plugin.isPermissionGranted.mockResolvedValue(true);
    expect(await notify('A', 'a')).toBe(true);
    expect(await notify('B', 'b')).toBe(true);
    expect(plugin.isPermissionGranted).toHaveBeenCalledTimes(1);
    expect(plugin.requestPermission).not.toHaveBeenCalled();
    expect(plugin.sendNotification).toHaveBeenLastCalledWith({ title: 'B', body: 'b' });
  });

  it('asks for permission and sends nothing when it is denied', async () => {
    plugin.isPermissionGranted.mockResolvedValue(false);
    plugin.requestPermission.mockResolvedValue('denied');
    expect(await notify('A', 'a')).toBe(false);
    expect(await notify('A', 'a')).toBe(false);
    expect(plugin.requestPermission).toHaveBeenCalledTimes(1);
    expect(plugin.sendNotification).not.toHaveBeenCalled();
  });
});
