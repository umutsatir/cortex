// Timebox reminders (macOS notifications) and the menu bar status item.
import { useEffect, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';
import { useTaskStore } from '../store/taskStore';
import { useGeneralStore } from '../store/generalStore';
import { useIntegrationStore } from '../store/integrationStore';
import { menuBarTitle, todaysBlocks } from '../lib/menuBar';
import { todayYmd } from '../lib/date';
import { translate } from '../i18n';
import { toast } from '../store/toastStore';
import { isTauri } from '../lib/platform';
import { formatShortcut } from '../lib/shortcut';
import { openSettings } from '../lib/appEvents';
import { useShortcutStatus } from '../store/shortcutStatusStore';

const TICK_MS = 20_000;

export function useBackground() {
  const notified = useRef(new Set<string>());
  const lastTray = useRef<string>('');

  useEffect(() => {
    if (!isTauri) return;
    let permission: boolean | null = null;

    async function tick() {
      const { notifyEnabled, notifyLead, showMenuBar, language } = useGeneralStore.getState();
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const { accounts, months } = useIntegrationStore.getState();
      const blocks = todaysBlocks(useTaskStore.getState().tasks, accounts, months, todayYmd());

      // Reminders
      const lead = notifyLead || 5; // 0 was "off" before the separate switch
      if (notifyEnabled) {
        for (const b of blocks) {
          const until = b.start - nowMin;
          if (until < 0 || until > lead || notified.current.has(b.key)) continue;
          notified.current.add(b.key);
          if (permission === null) {
            permission = await isPermissionGranted();
            if (!permission) permission = (await requestPermission()) === 'granted';
          }
          if (!permission) continue;
          sendNotification({
            title: b.title || translate('(No title)', language),
            body:
              until === 0
                ? translate('Starting now', language)
                : `${translate('Starts in', language)} ${until} ${translate('min', language)}`,
          });
        }
      }

      // Menu bar
      const title = showMenuBar ? menuBarTitle(blocks, nowMin, language) : null;
      const labels = ['Open Cortex', 'Quick add…', 'Quit Cortex'].map((k) => translate(k, language));
      const state = JSON.stringify([showMenuBar, title, labels]);
      if (state !== lastTray.current) {
        lastTray.current = state;
        invoke('tray_update', { visible: showMenuBar, title, labels }).catch((e: unknown) => {
          console.error('Menu bar update failed:', e);
        });
      }
    }

    void tick();
    const id = setInterval(() => {
      void tick();
    }, TICK_MS);
    // React to edits and setting changes right away instead of on the next tick.
    const unsubTasks = useTaskStore.subscribe((s, prev) => {
      if (s.tasks !== prev.tasks) void tick();
    });
    const unsubGeneral = useGeneralStore.subscribe(() => {
      void tick();
    });
    return () => {
      clearInterval(id);
      unsubTasks();
      unsubGeneral();
    };
  }, []);

  // Global quick add: register the shortcut from settings (or release it when turned off).
  useEffect(() => {
    if (!isTauri) return;
    const apply = () => {
      const { quickShortcut, quickShortcutKeys, language } = useGeneralStore.getState();
      invoke('set_quick_shortcut', { shortcut: quickShortcut ? quickShortcutKeys : null })
        .then(() => useShortcutStatus.setState({ error: null }))
        .catch((err) => {
          const error = err === 'invalid' ? 'invalid' : 'taken';
          useShortcutStatus.setState({ error });
          // Say which keys, why, and where to change them; the setting itself stays as chosen.
          const tr = (k: string) => translate(k, language);
          const message = tr(
            error === 'taken'
              ? 'Quick add can’t use {keys}: another app on this Mac already uses it (often Raycast, Alfred or ChatGPT).'
              : 'Quick add can’t use {keys}: it isn’t a valid shortcut.',
          );
          toast(message.replace('{keys}', formatShortcut(quickShortcutKeys)), {
            label: tr('Change shortcut'),
            run: () => openSettings('shortcuts'),
          });
        });
    };
    apply();
    return useGeneralStore.subscribe((s, prev) => {
      if (s.quickShortcut !== prev.quickShortcut || s.quickShortcutKeys !== prev.quickShortcutKeys) apply();
    });
  }, []);
}
