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
import type { DateFormat, TimeBlock } from '@/types';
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
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(settings.displayName);
  const n = settings.notificationPreferences;
  const counts = `${data.tasks.length} tasks · ${data.goals.length} goals · ${data.habits.length} habits · ${data.journal.length + data.reflections.length} journal items`;

  const onImport = async (file?: File) => {
    if (!file) return;
    if (!(await confirm({ title: 'Replace all data with this backup?', body: 'Everything currently in ORBITA is replaced by the file’s contents. Use this to bring data from an older local-only install into this one.', confirmLabel: 'Import and replace', danger: true }))) return;
    try {
      const s = await dataService.importBundle(await file.text());
      replace(s);
      await actions.reloadAll();
      toast('Backup imported');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Import failed.', 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" subtitle="Your data is synced to your account; preferences below stay on this browser." />
      <div className="space-y-5">
        <Section title="Account" description="ORBITA links your data to this account — it's never shared.">
          <div className="flex items-center gap-3">
            <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-deep text-sm font-semibold text-white">
              {user?.pictureUrl ? <img src={user.pictureUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : (user?.displayName || user?.email || '?')[0]}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.displayName || 'Your account'}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <Field label="Display name" htmlFor="s-name" hint="Shown in greetings around ORBITA — separate from your Google account name.">
            <Input id="s-name" value={name} placeholder="Your name" onChange={(e) => setName(e.target.value)} onBlur={() => update({ displayName: name.trim() })} />
          </Field>
          <Button variant="secondary" onClick={() => logout()}><LogOut />Log out</Button>
        </Section>

        <Section title="Appearance">
          <Field label="Theme">
            <Segmented value={settings.theme} onChange={(theme) => update({ theme })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Match system' }]} />
          </Field>
          <Field label="Language" htmlFor="s-lang" hint="More languages are planned for a later release.">
            <Select id="s-lang" value={settings.language} onChange={() => undefined} className="sm:w-64"><option value="en">English</option></Select>
          </Field>
        </Section>

        <Section title="Date & time">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Week starts on" htmlFor="s-week">
              <Select id="s-week" value={settings.weekStartsOn} onChange={(e) => update({ weekStartsOn: Number(e.target.value) as 0 | 1 })}>
                <option value={1}>Monday</option><option value={0}>Sunday</option>
              </Select>
            </Field>
            <Field label="Date format" htmlFor="s-date">
              <Select id="s-date" value={settings.dateFormat} onChange={(e) => update({ dateFormat: e.target.value as DateFormat })}>
                {(['DD.MM.YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as DateFormat[]).map((f) => <option key={f} value={f}>{formatDate(today(), f)}</option>)}
              </Select>
            </Field>
            <Field label="Time format" htmlFor="s-time">
              <Select id="s-time" value={settings.timeFormat} onChange={(e) => update({ timeFormat: e.target.value as '24h' | '12h' })}>
                <option value="24h">24-hour (14:30)</option><option value="12h">12-hour (2:30 PM)</option>
              </Select>
            </Field>
          </div>
        </Section>

        <Section title="Prompts" description="Shown inside ORBITA when you open it — morning planning, evening reflection. No push notifications.">
          <div className="divide-y divide-line">
            <Switch label="Morning planning prompt" description="Suggest choosing a main focus in the morning." checked={n.morningPrompt} onChange={(v) => update({ notificationPreferences: { ...n, morningPrompt: v } })} />
            <Switch label="Evening reflection prompt" description="Suggest a short reflection in the evening." checked={n.eveningReflection} onChange={(v) => update({ notificationPreferences: { ...n, eveningReflection: v } })} />
            <Switch label="Open tasks from earlier days" description="Show tasks still open from previous days." checked={n.overdueReminders} onChange={(v) => update({ notificationPreferences: { ...n, overdueReminders: v } })} />
            <Switch label="Habit check-ins" description="Show how many habits are left for today." checked={n.habitReminders} onChange={(v) => update({ notificationPreferences: { ...n, habitReminders: v } })} />
          </div>
          <Field label={`Evening starts at ${settings.eveningStartsAt}:00`} htmlFor="s-evening">
            <input id="s-evening" type="range" min={15} max={22} value={settings.eveningStartsAt} onChange={(e) => update({ eveningStartsAt: Number(e.target.value) })} className="w-full accent-[rgb(var(--primary))] sm:w-64" />
          </Field>
        </Section>

        <Section title="Planning defaults" description="Used for new tasks and quick-add.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Time of day" htmlFor="s-block">
              <Select id="s-block" value={settings.defaultTimeBlock} onChange={(e) => update({ defaultTimeBlock: e.target.value as TimeBlock })}>
                {TIME_BLOCKS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </Select>
            </Field>
            <Field label="Category" htmlFor="s-cat"><CategorySelect id="s-cat" value={settings.defaultCategory} onChange={(c) => update({ defaultCategory: c })} /></Field>
            <Field label="Estimated time" htmlFor="s-dur">
              <Select id="s-dur" value={settings.defaultDuration} onChange={(e) => update({ defaultDuration: Number(e.target.value) })}>
                {[0, 15, 30, 45, 60].map((m) => <option key={m} value={m}>{m ? `${m} min` : 'No estimate'}</option>)}
              </Select>
            </Field>
          </div>
        </Section>

        <Section title="Install app" description="Use ORBITA like a native app from your taskbar, dock or home screen.">
          {installed ? <p className="text-sm">ORBITA is running as an installed app.</p> : available ? (
            <Button onClick={async () => { if (await install()) toast('ORBITA installed'); }}><MonitorDown />Install ORBITA</Button>
          ) : (
            <p className="text-sm text-muted">In Chrome, open the menu (⋮) and choose <span className="font-medium text-ink">Cast, save and share → Install page as app</span>, or click the install icon at the right end of the address bar. On Android, choose <span className="font-medium text-ink">Add to Home screen</span>. Install works on the production build (<code className="rounded bg-surface-2 px-1">npm run build</code> + <code className="rounded bg-surface-2 px-1">npm run preview</code>).</p>
          )}
        </Section>

        <Section title="Your data" description="Synced through the ORBITA API. Export regularly as a backup, or to move data between installs.">
          <p className="flex items-center gap-2 text-sm text-muted"><HardDrive className="size-4" />{counts}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={async () => { await exportToFile(); toast('Backup downloaded'); }}><Download />Export backup (JSON)</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload />Import backup</Button>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={async () => {
              if (await confirm({ title: 'Reset to demo data?', body: 'All your current tasks, goals, habits, journal entries and activities are replaced with the sample data.', confirmLabel: 'Reset to demo', danger: true })) {
                await dataService.resetToDemo(settings.weekStartsOn); await actions.reloadAll(); toast('Demo data restored');
              }
            }}><RefreshCcw />Reset to demo data</Button>
            <Button variant="danger" onClick={async () => {
              if (await confirm({ title: 'Start fresh?', body: 'This permanently deletes everything in ORBITA on this device, including the demo data. Export a backup first if you want to keep anything.', confirmLabel: 'Delete everything', danger: true })) {
                await dataService.clearAll(); await actions.reloadAll(); toast('All data cleared — a clean start');
              }
            }}><Trash2 />Clear all data</Button>
          </div>
        </Section>

        <p className="pb-4 text-center text-xs text-muted">ORBITA 0.1 · Your Life. Your Direction.</p>
      </div>
    </div>
  );
}
