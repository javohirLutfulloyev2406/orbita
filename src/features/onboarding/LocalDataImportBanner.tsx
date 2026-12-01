import { useEffect, useState } from 'react';
import { Database, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SCHEMA_VERSION } from '@/constants';
import { useAuth } from '@/store/AuthProvider';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useUI } from '@/app/providers/UIProvider';
import { dataService } from '@/services/dataService';
import { readLegacyLocalData } from '@/services/legacyLocalData';
import { settingsService } from '@/services/settingsService';
import type { OrbitaData } from '@/types';

function handledKey(userId: string) {
  return `orbita:importHandled:${userId}`;
}

/**
 * Offers a one-time import of data left in this browser by a pre-backend,
 * local-only install. Shown only when: this account has never been offered
 * the import before (per-user, per-device flag), the account currently has
 * no data of its own (never overwrites real data), and legacy data actually
 * exists. Dismissing counts as "handled" too — it's never offered again.
 */
export function LocalDataImportBanner() {
  const { user } = useAuth();
  const { data, actions } = useData();
  const { replace } = useSettings();
  const { toast, confirm } = useUI();
  const [legacy, setLegacy] = useState<OrbitaData | null>(null);
  const accountItemCount = Object.values(data).reduce((n, collection) => n + collection.length, 0);

  useEffect(() => {
    if (!user) return;
    if (accountItemCount > 0) return;
    if (localStorage.getItem(handledKey(user.id))) return;
    setLegacy(readLegacyLocalData());
  }, [user, accountItemCount]);

  if (!user || !legacy) return null;

  const dismiss = () => {
    localStorage.setItem(handledKey(user.id), new Date().toISOString());
    setLegacy(null);
  };

  const doImport = async () => {
    if (!(await confirm({
      title: 'Import your previous local data?',
      body: 'This brings in tasks, goals, habits and journal entries saved in this browser before you signed in, and adds them to your account.',
      confirmLabel: 'Import',
    }))) return;
    // Re-check right before writing: the account may no longer be empty if
    // something was created between this banner appearing and this click.
    const stillEmpty = Object.values(data).every((collection) => collection.length === 0);
    if (!stillEmpty) {
      toast('Your account now has data of its own, so this import was cancelled to avoid overwriting it.', 'error');
      dismiss();
      return;
    }
    try {
      const bundle = JSON.stringify({
        app: 'ORBITA', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(),
        data: legacy, settings: settingsService.get(),
      });
      const settings = await dataService.importBundle(bundle);
      replace(settings);
      await actions.reloadAll();
      toast('Previous local data imported');
      dismiss();
    } catch (e) {
      // Don't dismiss on failure — the legacy data is untouched, so offer the
      // import again next time instead of silently giving up on it forever.
      toast(e instanceof Error ? e.message : 'Import failed. You can try again.', 'error');
    }
  };

  return (
    <div className="card mb-5 flex items-start gap-3 border-primary/30 bg-primary-soft/40 p-4">
      <Database className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Data from before you signed in</p>
        <p className="mt-0.5 text-sm text-muted">
          This browser has ORBITA data from before you had an account. Import it into your account now, or dismiss to keep starting fresh.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={doImport}>Import it</Button>
          <Button size="sm" variant="secondary" onClick={dismiss}>Not now</Button>
        </div>
      </div>
      <button aria-label="Dismiss" className="shrink-0 text-muted opacity-60 hover:opacity-100" onClick={dismiss}><X className="size-4" /></button>
    </div>
  );
}
