import { useLabelStore } from '../../../store/labelStore';
import { useT } from '../../../hooks/useT';
import type { Task } from '../../../types';
import { DetailRow } from './DetailRow';

interface Props {
  task: Task;
  /** Open the label picker anchored to the pressed button. */
  onOpenPicker: (anchor: HTMLElement) => void;
}

export function LabelRow({ task, onOpenPicker }: Props) {
  const t = useT();
  const labels = useLabelStore((s) => s.labels);
  const currentLabel = labels.find((l) => l.id === task.label) ?? null;

  return (
    <DetailRow
      icon={
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
        </svg>
      }
      label={t('Label')}
    >
      <button
        className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors -ml-2"
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.background = 'var(--surface-2)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.background = 'transparent';
        }}
        onClick={(e) => onOpenPicker(e.currentTarget)}
      >
        {currentLabel ? (
          <>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: currentLabel.color }} />
            <span className="text-[13px] font-medium" style={{ color: currentLabel.color }}>
              {currentLabel.name}
            </span>
          </>
        ) : (
          <span className="text-[13px] text-(--text-4)">{t('Click to add')}</span>
        )}
      </button>
    </DetailRow>
  );
}
