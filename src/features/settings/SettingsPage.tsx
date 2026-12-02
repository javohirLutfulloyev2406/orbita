import { useRef, useState, type ReactNode } from 'react';
import { Download, HardDrive, LogOut, MonitorDown, RefreshCcw, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented, Select, Switch } from '@/components/ui/Field';
import { PageHeader } from '@/components/shared/PageHeader';
import { CategorySelect } from '@/components/shared/pickers';
import { TIME_BLOCKS } from '@/constants';
import { useSettings } from '@/store/SettingsProvider';
import { useData } from '@/store/DataProvider';
import { useAuth } from '@/store/AuthProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { dataService } from '@/services/dataService';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav, tTimeBlockLabel } from '@/i18n/labels';
import type { DateFormat, Language, TimeBlock } from '@/types';
import { formatDate, today } from '@/utils/date';
import { exportToFile } from './exportFile';

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="card grid gap-6 p-5 sm:p-6 md:grid-cols-[220px_1fr]">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const { settings, update, replace } = useSettings();
  const { data, actions } = useData();
  const { user, logout } = useAuth();
  const { confirm, toast } = useUI();
  const { available, installed, install } = useInstallPrompt();
  const { t, tPlural } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(settings.displayName);
  const n = settings.notificationPreferences;
  const counts = [
    tPlural('insights.settings.yourData.countTasks', data.tasks.length),
    tPlural('insights.settings.yourData.countGoals', data.goals.length),
    tPlural('insights.settings.yourData.countHabits', data.habits.length),
    tPlural('insights.settings.yourData.countJournalItems', data.journal.length + data.reflections.length),
  ].join(' · ');

  const onImport = async (file?: File) => {
    if (!file) return;
    if (!(await confirm({ title: t('insights.settings.yourData.importConfirmTitle'), body: t('insights.settings.yourData.importConfirmBody'), confirmLabel: t('insights.settings.yourData.importConfirmLabel'), danger: true }))) return;
    try {
      const s = await dataService.importBundle(await file.text());
      replace(s);
      await actions.reloadAll();
      toast(t('insights.settings.yourData.toastImported'));
    } catch (e) {
      toast(e instanceof Error ? e.message : t('insights.settings.yourData.importFailed'), 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={tNav(t, 'settings')} subtitle={t('insights.settings.pageSubtitle')} />
      <div className="space-y-5">
        <Section title={t('insights.settings.account.title')} description={t('insights.settings.account.description')}>
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-deep text-sm font-semibold text-white">
              {user?.pictureUrl ? <img src={user.pictureUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : (user?.displayName || user?.email || '?')[0]}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.displayName || t('insights.settings.account.fallbackName')}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <Field label={t('insights.settings.account.displayNameLabel')} htmlFor="s-name" hint={t('insights.settings.account.displayNameHint')}>
            <Input id="s-name" value={name} placeholder={t('insights.settings.account.displayNamePlaceholder')} onChange={(e) => setName(e.target.value)} onBlur={() => update({ displayName: name.trim() })} />
          </Field>
          <Button variant="secondary" onClick={() => logout()}><LogOut />{t('insights.settings.account.logout')}</Button>
        </Section>

        <Section title={t('insights.settings.appearance.title')}>
          <Field label={t('insights.settings.appearance.theme')}>
            <Segmented value={settings.theme} onChange={(theme) => update({ theme })} options={[{ value: 'light', label: t('insights.settings.appearance.light') }, { value: 'dark', label: t('insights.settings.appearance.dark') }, { value: 'system', label: t('insights.settings.appearance.system') }]} />
          </Field>
          <Field label="Language" htmlFor="s-lang">
            <Select id="s-lang" value={settings.language} onChange={(e) => update({ language: e.target.value as Language })} className="sm:w-64">
              <option value="en">English</option>
              <option value="ru">Русский</option>
            </Select>
          </Field>
        </Section>

        <Section title={t('insights.settings.dateTime.title')}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('insights.settings.dateTime.weekStartsOn')} htmlFor="s-week">
              <Select id="s-week" value={settings.weekStartsOn} onChange={(e) => update({ weekStartsOn: Number(e.target.value) as 0 | 1 })}>
                <option value={1}>{t('insights.settings.dateTime.monday')}</option><option value={0}>{t('insights.settings.dateTime.sunday')}</option>
              </Select>
            </Field>
            <Field label={t('insights.settings.dateTime.dateFormat')} htmlFor="s-date">
              <Select id="s-date" value={settings.dateFormat} onChange={(e) => update({ dateFormat: e.target.value as DateFormat })}>
                {(['DD.MM.YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as DateFormat[]).map((f) => <option key={f} value={f}>{formatDate(today(), f)}</option>)}
              </Select>
            </Field>
            <Field label={t('insights.settings.dateTime.timeFormat')} htmlFor="s-time">
              <Select id="s-time" value={settings.timeFormat} onChange={(e) => update({ timeFormat: e.target.value as '24h' | '12h' })}>
                <option value="24h">{t('insights.settings.dateTime.format24')}</option><option value="12h">{t('insights.settings.dateTime.format12')}</option>
              </Select>
            </Field>
          </div>
        </Section>

        <Section title={t('insights.settings.prompts.title')} description={t('insights.settings.prompts.description')}>
          <div className="divide-y divide-line">
            <Switch label={t('insights.settings.prompts.morningLabel')} description={t('insights.settings.prompts.morningDescription')} checked={n.morningPrompt} onChange={(v) => update({ notificationPreferences: { ...n, morningPrompt: v } })} />
            <Switch label={t('insights.settings.prompts.eveningLabel')} description={t('insights.settings.prompts.eveningDescription')} checked={n.eveningReflection} onChange={(v) => update({ notificationPreferences: { ...n, eveningReflection: v } })} />
            <Switch label={t('insights.settings.prompts.overdueLabel')} description={t('insights.settings.prompts.overdueDescription')} checked={n.overdueReminders} onChange={(v) => update({ notificationPreferences: { ...n, overdueReminders: v } })} />
            <Switch label={t('insights.settings.prompts.habitsLabel')} description={t('insights.settings.prompts.habitsDescription')} checked={n.habitReminders} onChange={(v) => update({ notificationPreferences: { ...n, habitReminders: v } })} />
          </div>
          <Field label={t('insights.settings.prompts.eveningStartsAt', { hour: settings.eveningStartsAt })} htmlFor="s-evening">
            <input id="s-evening" type="range" min={15} max={22} value={settings.eveningStartsAt} onChange={(e) => update({ eveningStartsAt: Number(e.target.value) })} className="w-full accent-[rgb(var(--primary))] sm:w-64" />
          </Field>
        </Section>

        <Section title={t('insights.settings.planningDefaults.title')} description={t('insights.settings.planningDefaults.description')}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('insights.settings.planningDefaults.timeOfDay')} htmlFor="s-block">
              <Select id="s-block" value={settings.defaultTimeBlock} onChange={(e) => update({ defaultTimeBlock: e.target.value as TimeBlock })}>
                {TIME_BLOCKS.map((b) => <option key={b.id} value={b.id}>{tTimeBlockLabel(t, b.id)}</option>)}
              </Select>
            </Field>
            <Field label={t('insights.settings.planningDefaults.category')} htmlFor="s-cat"><CategorySelect id="s-cat" value={settings.defaultCategory} onChange={(c) => update({ defaultCategory: c })} /></Field>
            <Field label={t('insights.settings.planningDefaults.estimatedTime')} htmlFor="s-dur">
              <Select id="s-dur" value={settings.defaultDuration} onChange={(e) => update({ defaultDuration: Number(e.target.value) })}>
                {[0, 15, 30, 45, 60].map((m) => <option key={m} value={m}>{m ? t('insights.settings.planningDefaults.minutes', { m }) : t('insights.settings.planningDefaults.noEstimate')}</option>)}
              </Select>
            </Field>
          </div>
        </Section>

        <Section title={t('insights.settings.install.title')} description={t('insights.settings.install.description')}>
          {installed ? <p className="text-sm">{t('insights.settings.install.installed')}</p> : available ? (
            <Button onClick={async () => { if (await install()) toast(t('insights.settings.install.toastInstalled')); }}><MonitorDown />{t('insights.settings.install.installButton')}</Button>
          ) : (
            <p className="text-sm text-muted">{t('insights.settings.install.chromeIntro')} <span className="font-medium text-ink">{t('insights.settings.install.chromeMenuPath')}</span>{t('insights.settings.install.chromeOutro')} {t('insights.settings.install.androidIntro')} <span className="font-medium text-ink">{t('insights.settings.install.androidPath')}</span>{t('insights.settings.install.androidOutro')} {t('insights.settings.install.buildNote')}<code className="rounded bg-surface-2 px-1">npm run build</code>{t('insights.settings.install.buildJoin')}<code className="rounded bg-surface-2 px-1">npm run preview</code>{t('insights.settings.install.buildEnd')}</p>
          )}
        </Section>

        <Section title={t('insights.settings.yourData.title')} description={t('insights.settings.yourData.description')}>
          <p className="flex items-center gap-2 text-sm text-muted"><HardDrive className="size-4" />{counts}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={async () => { await exportToFile(); toast(t('insights.settings.yourData.toastExported')); }}><Download />{t('insights.settings.yourData.exportButton')}</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload />{t('insights.settings.yourData.importButton')}</Button>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={async () => {
              if (await confirm({ title: t('insights.settings.yourData.resetConfirmTitle'), body: t('insights.settings.yourData.resetConfirmBody'), confirmLabel: t('insights.settings.yourData.resetConfirmLabel'), danger: true })) {
                try {
                  await dataService.resetToDemo(settings.weekStartsOn); await actions.reloadAll(); toast(t('insights.settings.yourData.toastReset'));
                } catch (e) {
                  toast(e instanceof Error ? e.message : t('insights.settings.yourData.importFailed'), 'error');
                }
              }
            }}><RefreshCcw />{t('insights.settings.yourData.resetButton')}</Button>
            <Button variant="danger" onClick={async () => {
              if (await confirm({ title: t('insights.settings.yourData.clearConfirmTitle'), body: t('insights.settings.yourData.clearConfirmBody'), confirmLabel: t('insights.settings.yourData.clearConfirmLabel'), danger: true })) {
                try {
                  await dataService.clearAll(); await actions.reloadAll(); toast(t('insights.settings.yourData.toastCleared'));
                } catch (e) {
                  toast(e instanceof Error ? e.message : t('insights.settings.yourData.importFailed'), 'error');
                }
              }
            }}><Trash2 />{t('insights.settings.yourData.clearButton')}</Button>
          </div>
        </Section>

        <p className="pb-4 text-center text-xs text-muted">{t('insights.settings.footer')}</p>
      </div>
    </div>
  );
}
