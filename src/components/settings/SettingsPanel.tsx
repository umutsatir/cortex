import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useUpdateCheck, type UpdateCheck } from '../../hooks/useUpdateCheck';
import { CloseIcon } from '../ui/icons';
import { SettingsSidebar, SectionTitle } from './SettingsNav';
import { GeneralSection } from './sections/GeneralSection';
import { PlanningSection } from './sections/PlanningSection';
import { AppearanceSection } from './sections/AppearanceSection';
import { UpdateSection } from './sections/UpdateSection';
import { ShortcutsSection } from './sections/ShortcutsSection';
import { IntegrationsSection } from './sections/IntegrationsSection';
import { PlanSection } from './sections/PlanSection';
import { AccountSection } from './sections/AccountSection';
import { DataSection } from './sections/DataSection';

interface Props {
  onClose: () => void;
  /** Section to show first, e.g. 'shortcuts' from the shortcut warning. */
  initialSection?: string;
}

export function SettingsPanel({ onClose, initialSection }: Props) {
  const [activeSection, setActiveSection] = useState(initialSection ?? 'general');
  // Already open and asked for another section (e.g. from a toast): follow it.
  const [requestedSection, setRequestedSection] = useState(initialSection);
  if (initialSection !== requestedSection) {
    setRequestedSection(initialSection);
    if (initialSection) setActiveSection(initialSection);
  }
  const update = useUpdateCheck();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // No AnimatePresence of its own here: SettingsButton's one has to see these exit
  // animations, or closing skips them and the panel just vanishes.
  return createPortal(
    <motion.div
      key="backdrop"
      className="fixed inset-0 z-40 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.45)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
    >
      <motion.div
        key="modal"
        className="flex overflow-hidden rounded-[16px]"
        style={{
          boxShadow: 'var(--shadow-pop)',
          width: 640,
          height: 440,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
        }}
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        onClick={(e) => e.stopPropagation()}
      >
        <SettingsSidebar active={activeSection} onSelect={setActiveSection} />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 flex-shrink-0 h-[52px]"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <SectionTitle id={activeSection} />
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
              style={{ color: 'var(--text-4)' }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'var(--surface-3)';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-2)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-4)';
              }}
            >
              <CloseIcon />
            </button>
          </div>

          {/* Body */}
          <motion.div
            key={activeSection}
            className="flex-1 overflow-y-auto px-6 py-4"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <SectionBody id={activeSection} update={update} />
          </motion.div>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

function SectionBody({ id, update }: { id: string; update: UpdateCheck }) {
  switch (id) {
    case 'general':
      return <GeneralSection />;
    case 'account':
      return <AccountSection />;
    case 'plan':
      return <PlanSection />;
    case 'planning':
      return <PlanningSection />;
    case 'appearance':
      return <AppearanceSection />;
    case 'update':
      return <UpdateSection update={update} />;
    case 'shortcuts':
      return <ShortcutsSection />;
    case 'data':
      return <DataSection />;
    case 'integrations':
      return <IntegrationsSection />;
    default:
      return null;
  }
}
