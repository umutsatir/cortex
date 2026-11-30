import { useT } from '../../../hooks/useT';
import { ClockIcon } from '../../ui/icons';
import { DetailRow } from './DetailRow';

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Parses the draft, saves it and normalises the text. */
  onSave: () => void;
}

export function EstimateRow({ value, onChange, onSave }: Props) {
  const t = useT();
  return (
    <DetailRow icon={<ClockIcon size={13} />} label={t('Estimated')}>
      <input
        className="text-[13px] bg-transparent outline-none border-b border-transparent w-28 transition-colors text-(--text-2)"
        placeholder={t('e.g. 1h 30m')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onSave}
        onFocus={(e) => {
          (e.target as HTMLInputElement).style.borderBottomColor = 'var(--accent)';
        }}
        onMouseEnter={(e) => {
          if (document.activeElement !== e.target)
            (e.target as HTMLInputElement).style.borderBottomColor = 'var(--border)';
        }}
        onMouseLeave={(e) => {
          if (document.activeElement !== e.target)
            (e.target as HTMLInputElement).style.borderBottomColor = 'transparent';
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            onSave();
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
    </DetailRow>
  );
}
