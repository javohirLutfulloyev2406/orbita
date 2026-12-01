import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '@/store/AuthProvider';
import { SettingsProvider } from '@/store/SettingsProvider';
import { UIProvider } from './providers/UIProvider';
import { router } from './router';

/**
 * Provider order: auth (gate everything below it) → settings (theme) → UI
 * (toasts/confirm). DataProvider and FormsProvider live inside AppLayout —
 * they're only mounted once a session is confirmed, so an unauthenticated
 * visitor never triggers a wave of 401s against the API.
 */
export function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <UIProvider>
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </UIProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
