import { useGeneralStore } from '../../../store/generalStore';
import { formatShortcut } from '../../../lib/shortcut';
import { useT } from '../../../hooks/useT';
import { SettingRow } from '../controls/SettingRow';
import { SegmentedControl } from '../controls/SegmentedControl';
import { QuickShortcutRow } from './QuickShortcutRow';

export function ShortcutsSection() {
  const { quickShortcut, setQuickShortcut, quickShortcutKeys } = useGeneralStore();
  const t = useT();

  const shortcuts: { key: string; description: string }[] = [
    { key: '⌘K', description: t('Search and commands') },
    { key: '⌘Z', description: t('Undo') },
    { key: 'N', description: t('New task') },
    ...(quickShortcut ? [{ key: formatShortcut(quickShortcutKeys), description: t('Quick add from any app') }] : []),
    { key: 'P', description: t('Plan my day') },
    { key: 'C', description: t('Clear timebox') },
    { key: 'V', description: t('Switch view (Week / Month / Focus)') },
    { key: 'B', description: t('Toggle sidebar') },
    { key: 'T', description: t('Toggle timebox') },
    { key: ',', description: t('Open settings') },
    { key: 'Esc', description: t('Close panel') },
  ];

  return (
    <div className="flex flex-col gap-1">
      <SettingRow
        label={t('Quick add from anywhere')}
        hint={t('Opens a small add box over any app, even when Cortex is in the background.')}
      >
        <SegmentedControl<boolean>
          value={quickShortcut}
          onChange={setQuickShortcut}
          options={[
            { value: true, label: t('On') },
            { value: false, label: t('Off') },
          ]}
        />
      </SettingRow>
      {quickShortcut && <QuickShortcutRow />}
      {shortcuts.map(({ key, description }) => (
        <div
          key={key}
          className="flex items-center justify-between py-2.5 border-b last:border-b-0 border-(--border-subtle)"
        >
          <span className="text-[13px] text-(--text-2)">{description}</span>
          <kbd
            className="px-2 py-0.5 rounded-md text-[12px] font-medium font-mono bg-(--surface-3) text-(--text-2)"
            style={{ border: '1px solid var(--border)' }}
          >
            {key}
          </kbd>
        </div>
      ))}
      <p className="text-[11px] mt-3 text-(--text-4)">{t('Shortcuts work when no input is focused.')}</p>
    </div>
  );
}
