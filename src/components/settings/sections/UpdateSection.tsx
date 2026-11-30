import { useT } from '../../../hooks/useT';
import type { UpdateCheck } from '../../../hooks/useUpdateCheck';

/** The check lives in the panel (not here), so its state survives switching sections. */
export function UpdateSection({ update }: { update: UpdateCheck }) {
  const { status, version, checkForUpdate, installUpdate } = update;
  const t = useT();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between py-3 border-b border-(--border-subtle)">
        <div>
          <div className="text-[13px] text-(--text-2)">{t('Current version')}</div>
          <div className="text-[11px] mt-0.5 text-(--text-4)">
            {version && status === 'available'
              ? `v${version} ${t('available')}`
              : status === 'none'
                ? t('You are up to date')
                : ''}
          </div>
        </div>
        {status === 'available' ? (
          <button
            onClick={installUpdate}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium transition-colors bg-(--accent-strong) text-(--on-accent)"
          >
            {t('Install update')}
          </button>
        ) : (
          <button
            onClick={checkForUpdate}
            disabled={status === 'checking' || status === 'installing'}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium transition-colors disabled:opacity-50 bg-(--surface-3) text-(--text-2)"
            style={{ border: '1px solid var(--border)' }}
          >
            {status === 'checking'
              ? t('Checking…')
              : status === 'installing'
                ? t('Installing…')
                : t('Check for updates')}
          </button>
        )}
      </div>
    </div>
  );
}
