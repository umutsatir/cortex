import { useThemeStore, applyTheme, type Theme } from '../../../store/themeStore';
import { useT } from '../../../hooks/useT';
import { SectionLabel } from '../controls/SectionLabel';
import { SelectedPill } from '../controls/SelectedPill';
import { AccentPicker } from '../controls/AccentPicker';

const THEME_OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  {
    value: 'system',
    label: 'System',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1" y="2" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M4.5 12h5M7 10v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: 'light',
    label: 'Light',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.93 2.93l1.06 1.06M10.01 10.01l1.06 1.06M2.93 11.07l1.06-1.06M10.01 3.99l1.06-1.06"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path
          d="M12 7.46A5.25 5.25 0 1 1 6.54 2 4.08 4.08 0 0 0 12 7.46z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export function AppearanceSection() {
  const { theme, accent, setTheme, setAccent } = useThemeStore();
  const t = useT();

  function handleTheme(v: Theme) {
    setTheme(v);
    applyTheme(v, accent);
  }
  function handleAccent(id: string) {
    setAccent(id);
    applyTheme(theme, id);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <SectionLabel className="mb-3">{t('Theme')}</SectionLabel>
        <ThemePicker value={theme} onChange={handleTheme} />
      </div>

      <div>
        <SectionLabel className="mb-3">{t('Accent color')}</SectionLabel>
        <AccentPicker value={accent} onChange={handleAccent} />
      </div>
    </div>
  );
}

function ThemePicker({ value, onChange }: { value: Theme; onChange: (v: Theme) => void }) {
  const t = useT();
  return (
    <div className="flex rounded-xl p-1 gap-1 bg-(--surface-3)">
      {THEME_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className="cx-press relative flex-1 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-200"
            style={{ color: active ? 'var(--accent-hover)' : 'var(--ink-secondary)' }}
          >
            {active && <SelectedPill layoutId="theme-pill" className="absolute inset-0 rounded-lg z-0" />}
            <span className="relative z-10 flex items-center justify-center gap-2">
              {opt.icon}
              {t(opt.label)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
