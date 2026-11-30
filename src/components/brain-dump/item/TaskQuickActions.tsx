import { useT } from '../../../hooks/useT';
import type { Label } from '../../../store/labelStore';
import type { Priority } from '../../../types';
import { PriorityFlag } from './PriorityFlag';

interface Props {
  label: Label | null;
  priority: Priority | null;
  /** Hovered and not being dragged: the actions fade in over the meta row. */
  active: boolean;
  /** Open the pickers anchored to the pressed button. */
  onOpenLabel: (anchor: HTMLElement) => void;
  onOpenPriority: (anchor: HTMLElement) => void;
}

/** Label and priority buttons shown on hover, in the meta row's place. */
export function TaskQuickActions({ label, priority, active, onOpenLabel, onOpenPriority }: Props) {
  const t = useT();
  return (
    <div
      className="[grid-area:1/1] flex items-center gap-1 pt-1 transition-[opacity,translate] duration-200"
      style={{
        opacity: active ? 1 : 0,
        translate: active ? '0 0' : '0 -3px',
        pointerEvents: active ? undefined : 'none',
      }}
      aria-hidden={!active}
    >
      {/* Only the buttons keep the pointer from dnd-kit: this row spans the card's full width,
          and the empty space around them must still pick the card up. */}
      <button
        tabIndex={active ? 0 : -1}
        className="cx-press flex items-center gap-1.5 text-[11px] rounded-md px-1.5 py-0.5 -ml-1.5 hover:bg-[var(--surface-hover)]"
        style={{ color: label ? label.color : 'var(--ink-secondary)' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onOpenLabel(e.currentTarget);
        }}
      >
        <span
          className="w-2 h-2 rounded-full inline-block border"
          style={{
            background: label ? label.color : 'transparent',
            borderColor: label ? label.color : 'var(--border-strong)',
          }}
        />
        {label ? label.name : t('Select Label')}
      </button>

      <button
        tabIndex={active ? 0 : -1}
        className="cx-press flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-[var(--surface-hover)]"
        title={t('Priority')}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onOpenPriority(e.currentTarget);
        }}
      >
        <PriorityFlag priority={priority} strokeWidth="1.2" />
      </button>
    </div>
  );
}
