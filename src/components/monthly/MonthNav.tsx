import { format, parseISO } from 'date-fns';
import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';
import { SettingsButton } from '../layout/SettingsButton';
import { TRAFFIC_LIGHTS_W } from '../../lib/layout';
import { IconButton, PanelToggle, PillButton, SearchButton, StatsButton, Toolbar, ViewSwitcher } from '../ui/Toolbar';
import { Chevron } from '../ui/icons';

export function MonthNav() {
  const monthCursor = useTaskStore((s) => s.monthCursor);
  const navigateMonth = useTaskStore((s) => s.navigateMonth);
  const showBrainDump = useTaskStore((s) => s.showBrainDump);
  const t = useT();
  const locale = useDateLocale();
  const isThisMonth = monthCursor === format(new Date(), 'yyyy-MM');

  return (
    <Toolbar paddingLeft={showBrainDump ? 12 : TRAFFIC_LIGHTS_W}>
      <PanelToggle side="left" />
      <span className="ml-1 text-[18px] font-semibold tracking-[-0.02em] truncate text-[var(--ink)]">
        {format(parseISO(`${monthCursor}-01`), 'MMMM yyyy', { locale })}
      </span>
      <div className="flex items-center gap-0.5 ml-1">
        <IconButton onClick={() => navigateMonth('prev')} size={26} title={t('Previous month')}>
          <Chevron dir="left" />
        </IconButton>
        <IconButton onClick={() => navigateMonth('next')} size={26} title={t('Next month')}>
          <Chevron dir="right" />
        </IconButton>
      </div>
      <PillButton onClick={() => navigateMonth('today')} active={isThisMonth}>
        {t('Today')}
      </PillButton>
      <div className="ml-auto flex items-center gap-1.5">
        <SearchButton />
        <StatsButton />
        <ViewSwitcher />
        <PanelToggle side="right" />
        <SettingsButton />
      </div>
    </Toolbar>
  );
}
