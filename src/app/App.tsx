import { RouterProvider } from 'react-router-dom';
import { SettingsProvider } from '@/store/SettingsProvider';
import { DataProvider } from '@/store/DataProvider';
import { UIProvider } from './providers/UIProvider';
import { router } from './router';

/**
 * Provider order: settings (theme) → data → UI (toasts/confirm).
 * FormsProvider lives inside the router layout so forms can use navigation.
 */
export function App() {
  return (
    <SettingsProvider>
      <DataProvider>
        <UIProvider>
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </UIProvider>
      </DataProvider>
    </SettingsProvider>
  );
}
