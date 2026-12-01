import { MoreHorizontal, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { CategoryBadge } from './pickers';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import type { Activity } from '@/types';

export function ActivityItem({ activity, showDate }: { activity: Activity; showDate?: boolean }) {
  const { actions } = useData();
  const { openActivity } = useForms();
  const { confirm, toast } = useUI();
  const fmt = useFormat();
  const { t } = useTranslation();
  return (
    <div className="group flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-surface-2/70">
      <span className="mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full bg-warning/15 text-warning"><Sparkles className="size-3" /></span>
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openActivity({ activity })}>
        <p className="text-sm font-medium">{activity.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <CategoryBadge id={activity.category} />
          {activity.duration ? <span>{fmt.duration(activity.duration)}</span> : null}
          {showDate && <span>{fmt.relativeDay(activity.date)}</span>}
        </div>
        {activity.description && <p className="mt-1 line-clamp-2 text-xs text-muted">{activity.description}</p>}
      </button>
      <Dropdown label={t('layout.activityItem.actionsAriaLabel')} trigger={(p) => <Button {...p} variant="ghost" size="icon-sm" className="sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"><MoreHorizontal /></Button>}
        items={[
          { label: t('common.actions.edit'), icon: <Pencil />, onSelect: () => openActivity({ activity }) },
          { label: t('common.actions.delete'), icon: <Trash2 />, danger: true, onSelect: async () => {
            if (await confirm({ title: t('layout.activityItem.deleteConfirmTitle'), confirmLabel: t('common.actions.delete'), danger: true })) { await actions.deleteActivity(activity.id); toast(t('layout.activityItem.deletedToast')); }
          } },
        ]} />
    </div>
  );
}
