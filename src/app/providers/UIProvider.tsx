import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Overlay';
import { ERROR_EVENT } from '@/store/DataProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/utils/cn';

type Tone = 'success' | 'info' | 'error';
interface Toast { id: number; message: string; tone: Tone; action?: { label: string; onClick: () => void } }
interface ConfirmOpts { title: string; body?: string; confirmLabel?: string; danger?: boolean }

interface UICtx {
  toast: (message: string, tone?: Tone, action?: Toast['action']) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}
const Ctx = createContext<UICtx | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmState, setConfirmState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((message: string, tone: Tone = 'success', action?: Toast['action']) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, message, tone, action }]);
    window.setTimeout(() => dismiss(id), action ? 6000 : 3200);
  }, [dismiss]);

  const confirm = useCallback((opts: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirmState({ ...opts, resolve })), []);
  const closeConfirm = (v: boolean) => { confirmState?.resolve(v); setConfirmState(null); };

  useEffect(() => {
    const onErr = (e: Event) => toast((e as CustomEvent<string>).detail, 'error');
    window.addEventListener(ERROR_EVENT, onErr);
    // DataProvider's run() re-throws so a caller with its own try/catch still
    // sees the failure, but most callers (plain `await actions.X(); toast(...)`)
    // have none — that rejection would otherwise surface as an "Uncaught (in
    // promise)" console warning even though the user was already told via the
    // toast above. Only suppress rejections run() itself tagged; anything else
    // stays visible, since it's a real, unreported bug.
    const onUnhandledRejection = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof Error && (e.reason as Error & { orbitaHandled?: boolean }).orbitaHandled) e.preventDefault();
    };
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener(ERROR_EVENT, onErr);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, [toast]);

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <Modal open={!!confirmState} onClose={() => closeConfirm(false)} title={confirmState?.title ?? ''} size="sm"
        footer={<>
          <Button variant="secondary" onClick={() => closeConfirm(false)}>{t('common.actions.cancel')}</Button>
          <Button variant={confirmState?.danger ? 'danger' : 'primary'} onClick={() => closeConfirm(true)} data-autofocus>
            {confirmState?.confirmLabel ?? t('common.actions.confirm')}
          </Button>
        </>}>
        {confirmState?.body && <p className="text-sm text-muted">{confirmState.body}</p>}
      </Modal>
      {createPortal(
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
          {toasts.map((item) => (
            <div key={item.id} className="anim-up pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-navy px-4 py-3 text-sm text-white shadow-pop dark:bg-surface-2 dark:text-ink">
              {item.tone === 'success' && <CheckCircle2 className="size-4 shrink-0 text-success" />}
              {item.tone === 'info' && <Info className="size-4 shrink-0 text-[rgb(196,180,255)]" />}
              {item.tone === 'error' && <AlertCircle className="size-4 shrink-0 text-danger" />}
              <span className="flex-1">{item.message}</span>
              {item.action && (
                <button className={cn('font-semibold text-[rgb(196,180,255)] hover:underline')} onClick={() => { item.action!.onClick(); dismiss(item.id); }}>
                  {item.action.label}
                </button>
              )}
              <button aria-label={t('common.actions.dismiss')} onClick={() => dismiss(item.id)} className="opacity-60 hover:opacity-100"><X className="size-4" /></button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  );
}

export function useUI() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useUI must be used inside UIProvider');
  return c;
}
