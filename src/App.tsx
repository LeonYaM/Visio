import React from 'react';
import { NotchView } from './views/NotchView';
import { SettingsView } from './views/SettingsView';
import { SplashView } from './views/SplashView';

export const App: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') || 'notch';

  if (view === 'settings') {
    return <SettingsView />;
  }
  if (view === 'splash') {
    return <SplashView />;
  }
  return <NotchView />;
};
