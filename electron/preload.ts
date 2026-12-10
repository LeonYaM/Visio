import { contextBridge, ipcRenderer } from 'electron';
import {
  ClipboardItem,
  EphemeralBanner,
  MediaState,
  MonitorInfo,
  NotchState,
  SystemInfo,
  VisioNotification,
  VisioSettings,
  WeatherInfo,
} from './types';

export interface VisioAPI {
  // Window & Notch interaction
  setIgnoreMouseEvents: (ignore: boolean) => void;
  openSettings: () => void;
  closeSettings: () => void;
  openExternal: (url: string) => void;
  openBatterySettings: () => void;
  openWifiSettings: () => void;
  openBluetoothSettings: () => void;
  toggleWifi: () => Promise<boolean>;
  toggleBluetooth: () => Promise<boolean>;
  quitApp: () => void;

  // Startup & Weather
  setStartupPermission: (enabled: boolean) => Promise<VisioSettings>;
  setLocationPermission: (status: 'granted' | 'denied') => Promise<VisioSettings>;
  getWeather: (force?: boolean) => Promise<WeatherInfo | null>;

  // Settings & Monitors
  getSettings: () => Promise<VisioSettings>;
  updateSettings: (partial: Partial<VisioSettings>) => Promise<VisioSettings>;
  resetSettings: () => Promise<VisioSettings>;
  getMonitors: () => Promise<MonitorInfo[]>;

  // Media
  getMediaState: () => Promise<MediaState>;
  mediaAction: (action: 'play_pause' | 'next' | 'previous' | 'set_volume' | 'toggle_mute' | 'seek', value?: number) => Promise<boolean>;

  // System Info
  getSystemInfo: () => Promise<SystemInfo | null>;

  // Notifications
  getNotifications: () => Promise<{ items: VisioNotification[]; accessStatus: string }>;
  markAllNotificationsRead: () => Promise<VisioNotification[]>;
  clearNotifications: () => Promise<VisioNotification[]>;
  muteApp: (appName: string) => Promise<VisioSettings>;
  unmuteApp: (appName: string) => Promise<VisioSettings>;
  openNotificationApp: (appName: string, appUserModelId?: string) => Promise<boolean>;
  sendTestNotification: (priority?: 'normal' | 'important') => Promise<void>;

  // Clipboard
  getClipboardItems: () => Promise<ClipboardItem[]>;
  copyClipboardItem: (id: string) => Promise<boolean>;
  deleteClipboardItem: (id: string) => Promise<ClipboardItem[]>;
  clearClipboard: () => Promise<ClipboardItem[]>;

  // Event subscriptions
  onSettingsUpdated: (cb: (settings: VisioSettings) => void) => () => void;
  onMediaUpdated: (cb: (media: MediaState) => void) => () => void;
  onSystemUpdated: (cb: (sys: SystemInfo) => void) => () => void;
  onNotificationsUpdated: (cb: (data: { items: VisioNotification[]; accessStatus: string }) => void) => () => void;
  onClipboardUpdated: (cb: (items: ClipboardItem[]) => void) => () => void;
  onBannerEvent: (cb: (banner: EphemeralBanner) => void) => () => void;
  onForceNotchState: (cb: (state: NotchState | 'toggle') => void) => () => void;
  onEyeGaze: (cb: (gaze: { x: number; y: number }) => void) => () => void;
}

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api: VisioAPI = {
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send('notch:set-ignore-mouse', ignore),
  openSettings: () => ipcRenderer.send('app:open-settings'),
  closeSettings: () => ipcRenderer.send('app:close-settings'),
  openExternal: (url) => ipcRenderer.send('app:open-external', url),
  openBatterySettings: () => ipcRenderer.send('app:open-battery-settings'),
  openWifiSettings: () => ipcRenderer.send('app:open-wifi-settings'),
  openBluetoothSettings: () => ipcRenderer.send('app:open-bluetooth-settings'),
  toggleWifi: () => ipcRenderer.invoke('connectivity:toggle-wifi'),
  toggleBluetooth: () => ipcRenderer.invoke('connectivity:toggle-bluetooth'),
  quitApp: () => ipcRenderer.send('app:quit'),

  setStartupPermission: (enabled) => ipcRenderer.invoke('system:set-startup', enabled),
  setLocationPermission: (status) => ipcRenderer.invoke('weather:set-permission', status),
  getWeather: (force = false) => ipcRenderer.invoke('weather:get', force),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  getMonitors: () => ipcRenderer.invoke('monitors:get'),

  getMediaState: () => ipcRenderer.invoke('media:get'),
  mediaAction: (action, value) => ipcRenderer.invoke('media:action', action, value),

  getSystemInfo: () => ipcRenderer.invoke('system:get'),

  getNotifications: () => ipcRenderer.invoke('notifications:get'),
  markAllNotificationsRead: () => ipcRenderer.invoke('notifications:mark-read'),
  clearNotifications: () => ipcRenderer.invoke('notifications:clear'),
  muteApp: (appName) => ipcRenderer.invoke('notifications:mute-app', appName),
  unmuteApp: (appName) => ipcRenderer.invoke('notifications:unmute-app', appName),
  openNotificationApp: (appName, appUserModelId) => ipcRenderer.invoke('notifications:open-app', appName, appUserModelId),
  sendTestNotification: (priority = 'normal') => ipcRenderer.invoke('notifications:test', priority),

  getClipboardItems: () => ipcRenderer.invoke('clipboard:get'),
  copyClipboardItem: (id) => ipcRenderer.invoke('clipboard:copy', id),
  deleteClipboardItem: (id) => ipcRenderer.invoke('clipboard:delete', id),
  clearClipboard: () => ipcRenderer.invoke('clipboard:clear'),

  onSettingsUpdated: (cb) => subscribe('event:settings', cb),
  onMediaUpdated: (cb) => subscribe('event:media', cb),
  onSystemUpdated: (cb) => subscribe('event:system', cb),
  onNotificationsUpdated: (cb) => subscribe('event:notifications', cb),
  onClipboardUpdated: (cb) => subscribe('event:clipboard', cb),
  onBannerEvent: (cb) => subscribe('event:banner', cb),
  onForceNotchState: (cb) => subscribe('event:notch-state', cb),
  onEyeGaze: (cb) => subscribe('event:eye-gaze', cb),
};

contextBridge.exposeInMainWorld('visioAPI', api);
