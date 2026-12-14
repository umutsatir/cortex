import { motion } from 'framer-motion';
import appIcon from '../../assets/brand/cortex-app-icon.svg';
import { useT } from '../../hooks/useT';
import { ClockIcon } from '../ui/icons';

interface SectionDef {
  id: string;
  labelKey: string;
  icon: React.ReactNode;
}

const SECTIONS: SectionDef[] = [
  {
    id: 'general',
    labelKey: 'General',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" />
        <path d="M4.5 5h5M4.5 7h5M4.5 9h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'account',
    labelKey: 'Account',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M2.5 12.5c.6-2.3 2.4-3.5 4.5-3.5s3.9 1.2 4.5 3.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'plan',
    labelKey: 'Plan',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path
          d="M7 1.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6L7 9.7l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5L7 1.5z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'planning',
    labelKey: 'Planning',
    icon: <ClockIcon />,
  },
  {
    id: 'appearance',
    labelKey: 'Appearance',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="7" cy="7" r="2" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'update',
    labelKey: 'Update',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path
          d="M7 1v4M7 1L5 3M7 1l2 2"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M2 7a5 5 0 1010 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'shortcuts',
    labelKey: 'Shortcuts',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1" y="3" width="4" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
        <rect x="6.5" y="3" width="4" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
        <rect x="1" y="8" width="4" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
        <rect x="6.5" y="8" width="4" height="3" rx="1" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
  },
  {
    id: 'data',
    labelKey: 'Data',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <ellipse cx="7" cy="3.5" rx="4.5" ry="1.8" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M2.5 3.5v7c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8v-7M2.5 7c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    ),
  },
  {
    id: 'integrations',
    labelKey: 'Integrations',
    icon: (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="4" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="10" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6.5 7h1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
];

/** Left column of Settings: the section list with a sliding highlight, and the app mark. */
export function SettingsSidebar({ active, onSelect }: { active: string; onSelect: (id: string) => void }) {
  const t = useT();
  return (
    <div
      className="flex flex-col flex-shrink-0 py-3 w-[180px] bg-(--surface-2)"
      style={{ borderRight: '1px solid var(--border)' }}
    >
      <div className="px-4 py-2 mb-1">
        <span className="text-[13px] font-semibold text-(--text-1)">{t('Settings')}</span>
      </div>
      {SECTIONS.map((s) => {
        const isActive = active === s.id;
        return (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={`cx-press relative flex items-center gap-2.5 px-3 py-2 mx-2 rounded-lg text-left text-[13px] ${isActive ? '' : 'hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'}`}
            style={{
              color: isActive ? 'var(--accent-hover)' : 'var(--ink-secondary)',
              fontWeight: isActive ? 500 : 400,
            }}
          >
            {isActive && (
              <motion.span
                layoutId="settings-nav-active"
                className="absolute inset-0 rounded-lg z-0"
                style={{ background: 'var(--accent-soft)' }}
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2.5">
              {s.icon}
              {t(s.labelKey)}
            </span>
          </button>
        );
      })}
      <div className="mt-auto px-4 pt-3 flex items-center gap-2">
        <img src={appIcon} width={20} height={20} alt="" draggable={false} />
        <span className="text-[13px] font-semibold tracking-[-0.02em] text-(--ink)">Cortex</span>
      </div>
    </div>
  );
}

/** The active section's name, shown in the panel header. */
export function SectionTitle({ id }: { id: string }) {
  const t = useT();
  return (
    <span className="text-[14px] font-semibold text-(--text-1)">
      {t(SECTIONS.find((s) => s.id === id)?.labelKey ?? '')}
    </span>
  );
}
