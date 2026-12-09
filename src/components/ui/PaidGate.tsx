import { PAID_FEATURES, type PaidFeature } from '../../lib/plans';
import { openSettings } from '../../lib/appEvents';
import { usePaidFeature } from '../../hooks/usePaidFeature';
import { useT } from '../../hooks/useT';
import { ProBadge } from './ProBadge';

interface Props {
  feature: PaidFeature;
  children: React.ReactNode;
  /** Shown instead of `children` on a plan without the feature; defaults to a short pitch. */
  fallback?: React.ReactNode;
}

/** Renders a paid feature's UI only on a plan that includes it. */
export function PaidGate({ feature, children, fallback }: Props) {
  const allowed = usePaidFeature(feature);
  if (allowed) return <>{children}</>;
  return <>{fallback ?? <LockedFeature feature={feature} />}</>;
}

/** What a free plan sees in place of a paid feature: what it does and where to get it. */
export function LockedFeature({ feature }: { feature: PaidFeature }) {
  const t = useT();
  const { label, pitch } = PAID_FEATURES[feature];
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[13px] text-(--text-2)">
          {t(label)}
          <ProBadge />
        </div>
        <div className="text-[11px] mt-0.5 text-(--text-4)">{t(pitch)}</div>
      </div>
      <button
        onClick={() => openSettings('plan')}
        className="text-[12px] font-medium text-(--accent-hover) hover:underline flex-shrink-0"
      >
        {t('See plans')}
      </button>
    </div>
  );
}
