import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { SettingRow } from '../controls/SettingRow';
import { SegmentedControl } from '../controls/SegmentedControl';
import { HourSelect } from '../controls/HourSelect';

export function PlanningSection() {
  const {
    workStart,
    workEnd,
    breakMinutes,
    setBreakMinutes,
    warmUp,
    setWarmUp,
    notifyEnabled,
    notifyLead,
    showMenuBar,
    setWorkHours,
    setNotifyEnabled,
    setNotifyLead,
    setShowMenuBar,
    weeklyReview,
    setWeeklyReview,
    weeklyReviewHour,
    setWeeklyReviewHour,
    weekStartsOn,
  } = useGeneralStore();
  const t = useT();
  const onOff = [
    { value: true, label: t('On') },
    { value: false, label: t('Off') },
  ];

  return (
    <div>
      <SettingRow label={t('Work hours')} hint={t('“Plan my day” fills free time inside these hours.')}>
        <div className="flex items-center gap-1.5">
          <HourSelect
            value={workStart / 60}
            max={22}
            onChange={(h) => setWorkHours(h * 60, Math.max(workEnd, (h + 1) * 60))}
          />
          <span className="text-[12px] text-(--text-4)">–</span>
          <HourSelect
            value={Math.min(23, workEnd / 60)}
            min={workStart / 60 + 1}
            onChange={(h) => setWorkHours(workStart, h * 60)}
          />
        </div>
      </SettingRow>

      <SettingRow label={t('Break between tasks')} hint={t('“Plan my day” leaves this much free time between tasks.')}>
        <SegmentedControl<number>
          value={breakMinutes}
          onChange={setBreakMinutes}
          options={[
            { value: 0, label: t('None') },
            { value: 10, label: `10 ${t('min')}` },
            { value: 15, label: `15 ${t('min')}` },
            { value: 30, label: `30 ${t('min')}` },
          ]}
        />
      </SettingRow>

      <SettingRow
        label={t('Start with a warm-up')}
        hint={t('A short task (up to 30 min) first, then the most important one.')}
      >
        <SegmentedControl<boolean> value={warmUp} onChange={setWarmUp} options={onOff} />
      </SettingRow>

      <SettingRow label={t('Timebox reminders')} hint={t('A macOS notification before each timebox starts.')}>
        <SegmentedControl<boolean> value={notifyEnabled} onChange={setNotifyEnabled} options={onOff} />
      </SettingRow>

      {notifyEnabled && (
        <SettingRow label={t('Notify me')}>
          <SegmentedControl<number>
            value={notifyLead || 5}
            onChange={setNotifyLead}
            options={[
              { value: 5, label: `5 ${t('min')}` },
              { value: 10, label: `10 ${t('min')}` },
              { value: 15, label: `15 ${t('min')}` },
            ]}
          />
        </SettingRow>
      )}

      <SettingRow
        label={t('Weekly review')}
        hint={t(
          weekStartsOn === 1
            ? 'On Sunday evening: a notification and a look back at your week, to plan the next one.'
            : 'On Saturday evening: a notification and a look back at your week, to plan the next one.',
        )}
      >
        <SegmentedControl<boolean> value={weeklyReview} onChange={setWeeklyReview} options={onOff} />
      </SettingRow>

      {weeklyReview && (
        <SettingRow label={t('Review time')}>
          <HourSelect value={weeklyReviewHour} min={12} max={23} onChange={setWeeklyReviewHour} />
        </SettingRow>
      )}

      <SettingRow label={t('Show in menu bar')} hint={t('Shows the current or next timebox next to the clock.')}>
        <SegmentedControl<boolean> value={showMenuBar} onChange={setShowMenuBar} options={onOff} />
      </SettingRow>
    </div>
  );
}
