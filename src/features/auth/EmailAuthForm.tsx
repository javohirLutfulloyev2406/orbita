import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useAuth } from '@/store/AuthProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { StorageError } from '@/services/storage';

type Mode = 'login' | 'register';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The fallback sign-in path when Google OAuth is unavailable or returns an
 * error — same account model, same session cookie, same CSRF-aware request()
 * helper as the Google flow (see AuthProvider.register/loginWithPassword).
 */
export function EmailAuthForm({ onBack }: { onBack: () => void }) {
  const { register, loginWithPassword } = useAuth();
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    if (!EMAIL_RE.test(email.trim())) return t('auth.emailForm.errors.invalidEmail');
    if (password.length < 8) return t('auth.emailForm.errors.passwordTooShort');
    if (mode === 'register' && password !== confirmPassword) return t('auth.emailForm.errors.passwordMismatch');
    return null;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        await register(email.trim(), password, confirmPassword);
      } else {
        await loginWithPassword(email.trim(), password);
      }
      // Success flips AuthProvider's status to 'authenticated' — LoginPage
      // redirects away on its own once that happens, nothing to do here.
    } catch (err) {
      setError(err instanceof StorageError ? err.message : t('auth.emailForm.errors.generic'));
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode((m) => (m === 'login' ? 'register' : 'login'));
    setError(null);
    setConfirmPassword('');
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field label={t('auth.emailForm.emailLabel')} htmlFor="auth-email">
        <Input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('auth.emailForm.emailPlaceholder')}
          disabled={loading}
        />
      </Field>

      <Field label={t('auth.emailForm.passwordLabel')} htmlFor="auth-password">
        <div className="relative">
          <Input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-10"
            disabled={loading}
          />
          <button
            type="button"
            aria-label={showPassword ? t('auth.emailForm.hidePassword') : t('auth.emailForm.showPassword')}
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted hover:text-ink"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      {mode === 'register' && (
        <Field label={t('auth.emailForm.confirmPasswordLabel')} htmlFor="auth-confirm-password">
          <Input
            id="auth-confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading}
          />
        </Field>
      )}

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </div>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? t('auth.emailForm.submitLoading') : mode === 'register' ? t('auth.emailForm.submitRegister') : t('auth.emailForm.submitLogin')}
      </Button>

      <div className="flex items-center justify-between text-xs">
        <button type="button" className="font-medium text-primary hover:underline" onClick={switchMode} disabled={loading}>
          {mode === 'login' ? t('auth.emailForm.switchToRegister') : t('auth.emailForm.switchToLogin')}
        </button>
        <button type="button" className="text-muted hover:text-ink" onClick={onBack} disabled={loading}>
          {t('auth.emailForm.back')}
        </button>
      </div>
    </form>
  );
}
