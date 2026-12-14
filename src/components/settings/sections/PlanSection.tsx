import { format, parseISO } from 'date-fns';
import { activePlan, PAID_FEATURES, type PaidFeature } from '../../../lib/plans';
import { usePlanStore } from '../../../store/planStore';
import { useTaskStore } from '../../../store/taskStore';
import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { SettingRow } from '../controls/SettingRow';
import { SectionLabel } from '../controls/SectionLabel';
import { SmallButton } from '../controls/SmallButton';
import { ProBadge } from '../../ui/ProBadge';

export function PlanSection() {
  const t = useT();
  const entitlement = usePlanStore((s) => s.entitlement);
  const today = useTaskStore((s) => s.today);
  const dateFormat = useGeneralStore((s) => s.dateFormat);
  const plan = activePlan(entitlement, today);

  return (
    <div>
      <SettingRow
        label={t('Current plan')}
        hint={
          plan === 'free'
            ? t('Everything works on this device, without an account. Your data stays here.')
            : t('Paid until {date}').replace('{date}', format(parseISO(entitlement.paidUntil ?? today), dateFormat))
        }
      >
        <span className="text-[13px] font-medium text-(--ink)">{plan === 'free' ? t('Free') : t('Pro')}</span>
      </SettingRow>

      <SectionLabel className="mt-5 mb-1">{t('Cortex Pro')}</SectionLabel>
      {(Object.keys(PAID_FEATURES) as PaidFeature[]).map((feature) => (
        <SettingRow key={feature} label={t(PAID_FEATURES[feature].label)} hint={t(PAID_FEATURES[feature].pitch)}>
          <ProBadge />
        </SettingRow>
      ))}
      {plan === 'free' && (
        <SettingRow label={t('Upgrade to Pro')} hint={t('Coming soon.')}>
          <SmallButton onClick={() => undefined} disabled primary>
            {t('Upgrade')}
          </SmallButton>
        </SettingRow>
      )}
    </div>
  );
}
