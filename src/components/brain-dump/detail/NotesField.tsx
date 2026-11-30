import { useT } from '../../../hooks/useT';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
}

export function NotesField({ value, onChange, onSave }: Props) {
  const t = useT();
  return (
    <div className="mt-4 pb-4">
      <div className="text-[12px] font-medium mb-2 text-(--text-2)">{t('Notes')}</div>
      <textarea
        className="w-full text-[13px] rounded-xl px-3 py-2.5 outline-none transition-all resize-none text-(--text-2)"
        style={{ background: 'var(--surface-2)' }}
        rows={4}
        placeholder={t('Add any notes to this task…')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onSave}
        onFocus={(e) => {
          (e.target as HTMLTextAreaElement).style.background = 'var(--surface)';
          (e.target as HTMLTextAreaElement).style.outline = `1px solid var(--accent)`;
        }}
        onMouseLeave={(e) => {
          if (document.activeElement !== e.target) {
            (e.target as HTMLTextAreaElement).style.background = 'var(--surface-2)';
            (e.target as HTMLTextAreaElement).style.outline = 'none';
          }
        }}
      />
    </div>
  );
}
