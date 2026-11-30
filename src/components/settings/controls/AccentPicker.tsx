import { motion, AnimatePresence } from 'framer-motion';
import { ACCENT_PRESETS } from '../../../store/themeStore';

interface Props {
  value: string;
  onChange: (id: string) => void;
}

/** Row of accent swatches; the selection ring slides between them. */
export function AccentPicker({ value, onChange }: Props) {
  return (
    <div className="flex gap-4 flex-wrap">
      {ACCENT_PRESETS.map((preset, i) => {
        const active = value === preset.id;
        return (
          <motion.button
            key={preset.id}
            onClick={() => onChange(preset.id)}
            title={preset.label}
            className="flex flex-col items-center gap-1.5 group"
            // Swatches arrive one after another when the tab opens.
            initial={{ opacity: 0, y: 8, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 26, delay: 0.04 + i * 0.035 }}
            whileTap={{ scale: 0.88 }}
          >
            <span className="relative w-8 h-8 flex items-center justify-center">
              {active && (
                // The selection ring slides to the new color and takes it on.
                <motion.span
                  layoutId="accent-ring"
                  className="absolute -inset-[4px] rounded-full"
                  initial={false}
                  animate={{ borderColor: preset.color }}
                  style={{ border: `2px solid ${preset.color}` }}
                  transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                />
              )}
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:scale-110"
                style={{ background: preset.color }}
              >
                <AnimatePresence initial={false}>{active && <SwatchCheck key="check" />}</AnimatePresence>
              </span>
            </span>
            <span
              className="text-[10px] transition-colors duration-200"
              style={{ color: active ? 'var(--accent-hover)' : 'var(--ink-secondary)', fontWeight: active ? 600 : 400 }}
            >
              {preset.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** White check that pops in and draws itself on the selected swatch. */
function SwatchCheck() {
  return (
    <motion.svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      initial={{ scale: 0, rotate: -30, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      exit={{ scale: 0, opacity: 0, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 600, damping: 20, delay: 0.06 }}
    >
      <motion.path
        d="M2.5 6l3 3 4-5"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.22, delay: 0.1, ease: 'easeOut' }}
      />
    </motion.svg>
  );
}
