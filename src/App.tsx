import React from 'react';
import { installAndroidVisioAPI } from './android/androidBridge';
import { MobileTvView } from './views/MobileTvView';
import { NotchView } from './views/NotchView';
import { SettingsView } from './views/SettingsView';
import { SplashView } from './views/SplashView';

const isElectronEnv = typeof window !== 'undefined' && Boolean(window.visioAPI);
if (!isElectronEnv) {
  installAndroidVisioAPI();
}

export const App: React.FC = () => {
  if (!isElectronEnv) {
    return <MobileTvView />;
  }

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
