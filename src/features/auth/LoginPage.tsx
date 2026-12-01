import { useState } from 'react';
import { Mail } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { LogoMark } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/store/AuthProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { EmailAuthForm } from './EmailAuthForm';
import { GoogleIcon } from './GoogleIcon';

export function LoginPage() {
  const { status, login } = useAuth();
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const hasError = params.has('error');
  const errorCode = params.get('error') ?? '';
  // If Google OAuth is unavailable or errors out, email + password is the
  // fallback — defaulting this open when the redirect came back with an
  // error saves a click back to the method that's actually working.
  const [showEmailForm, setShowEmailForm] = useState(hasError);

  if (status === 'authenticated') return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <LogoMark size={44} />
          <div>
            <p className="text-lg font-bold tracking-[0.18em]">ORBITA</p>
            <p className="text-sm text-muted">{t('auth.login.tagline')}</p>
          </div>
        </div>

        <div className="card space-y-5 p-6 shadow-pop sm:p-8">
          <div className="text-center">
            <h1 className="text-base font-semibold">{t('auth.login.title')}</h1>
            <p className="mt-1 text-sm text-muted">{t('auth.login.subtitle')}</p>
          </div>

          {hasError && (() => {
            const errorKey = `auth.login.errors.${errorCode}`;
            const resolved = t(errorKey);
            return (
              <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                {resolved === errorKey ? t('auth.login.errors.default') : resolved}
              </div>
            );
          })()}

          {status === 'loading' ? (
            <div className="grid h-10 place-items-center text-sm text-muted">{t('auth.login.checkingSession')}</div>
          ) : showEmailForm ? (
            <EmailAuthForm onBack={() => setShowEmailForm(false)} />
          ) : (
            <div className="space-y-2.5">
              <Button variant="secondary" className="w-full" onClick={login}>
                <GoogleIcon />
                {t('auth.login.continueWithGoogle')}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setShowEmailForm(true)}>
                <Mail className="size-4" />
                {t('auth.login.continueWithEmail')}
              </Button>
            </div>
          )}

          <p className="text-center text-xs text-muted">
            {t('auth.login.disclaimer')}
          </p>
        </div>
      </div>
    </div>
  );
}
