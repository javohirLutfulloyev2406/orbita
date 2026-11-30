import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; });

/** Chrome's install prompt, captured so Settings can offer an Install button. */
export function useInstallPrompt() {
  const [available, setAvailable] = useState(!!deferred);
  const installed = window.matchMedia('(display-mode: standalone)').matches;
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; setAvailable(true); };
    const done = () => { deferred = null; setAvailable(false); };
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done); };
  }, []);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    setAvailable(false);
    return outcome === 'accepted';
  };
  return { available, installed, install };
}
