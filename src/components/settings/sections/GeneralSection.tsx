import { startOfWeek } from 'date-fns';
import {
  useGeneralStore,
  type Lang,
  type TimeFormat,
  type WeekStart,
  type DateFormat,
} from '../../../store/generalStore';
import { useTaskStore } from '../../../store/taskStore';
import { useT } from '../../../hooks/useT';
import type { AppView } from '../../../types';
import { SettingRow } from '../controls/SettingRow';
import { SegmentedControl } from '../controls/SegmentedControl';

export function GeneralSection() {
  const {
    language,
    weekStartsOn,
    defaultView,
    timeFormat,
    dateFormat,
    setLanguage,
    setDefaultView,
    setTimeFormat,
    setDateFormat,
  } = useGeneralStore();
  const setWeekStartsOn = useGeneralStore((s) => s.setWeekStartsOn);
  const t = useT();

  function handleWeekStart(v: WeekStart) {
    setWeekStartsOn(v);
    useTaskStore.setState({ currentWeekStart: startOfWeek(new Date(), { weekStartsOn: v }) });
  }
  function handleDefaultView(v: AppView) {
    setDefaultView(v);
    useTaskStore.setState({ currentView: v });
  }

  return (
    <div>
      <SettingRow label={t('Language')}>
        <SegmentedControl<Lang>
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'en', label: 'English' },
            { value: 'tr', label: 'Türkçe' },
          ]}
        />
      </SettingRow>

      <SettingRow label={t('Start of week')}>
        <SegmentedControl<number>
          value={weekStartsOn}
          onChange={(v) => handleWeekStart(v as WeekStart)}
          options={[
            { value: 1, label: t('Monday') },
            { value: 0, label: t('Sunday') },
          ]}
        />
      </SettingRow>

      <SettingRow label={t('Default view')}>
        <SegmentedControl<AppView>
          value={defaultView}
          onChange={handleDefaultView}
          options={[
            { value: 'main', label: t('Week') },
            { value: 'month', label: t('Month') },
            { value: 'today', label: t('Focus') },
          ]}
        />
      </SettingRow>

      <SettingRow label={t('Time format')}>
        <SegmentedControl<TimeFormat>
          value={timeFormat}
          onChange={setTimeFormat}
          options={[
            { value: '24h', label: '24h' },
            { value: '12h', label: '12h' },
          ]}
        />
      </SettingRow>

      <SettingRow label={t('Date format')}>
        <SegmentedControl<DateFormat>
          value={dateFormat}
          onChange={setDateFormat}
          options={[
            { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY' },
            { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY' },
            { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD' },
          ]}
        />
      </SettingRow>
    </div>
  );
}
