export type NotchState = 'compact' | 'expanded' | 'panel';

export type HorizontalAlign = 'left' | 'center' | 'right';

export type NotificationCategory = 'messaging' | 'system' | 'media' | 'productivity' | 'other';

export type NotificationPriority = 'normal' | 'important';

export type ClipboardItemType = 'text' | 'link' | 'image';

export type DockItemId =
  | 'home'
  | 'media'
  | 'system'
  | 'notifications'
  | 'clipboard'
  | 'personalization';

export type EyeStyleId =
  | 'visio'
  | 'human-blue'
  | 'human-green'
  | 'human-amber'
  | 'human-brown'
  | 'human-violet'
  | 'reptile-emerald'
  | 'reptile-crimson'
  | 'feline-gold'
  | 'eagle-fierce'
  | 'car-audi'
  | 'car-bmw'
  | 'car-mercedes'
  | 'car-tesla'
  | 'car-ferrari'
  | 'car-lamborghini'
  | 'face-happy'
  | 'face-cool'
  | 'face-surprised'
  | 'face-love'
  | 'face-cheeky'
  | 'face-sleepy'
  | 'animal-cat'
  | 'animal-dog'
  | 'animal-fox'
  | 'animal-panda'
  | 'animal-owl'
  | 'animal-frog';

export interface ThemeSettings {
  presetId: string;
  layerColor: string;
  textColor: string;
  cardColor: string;
  accentColor: string;
}

export interface WeatherInfo {
  city: string;
  country: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  condition: string;
  isDay: boolean;
  updatedAt: number;
}

export interface VisioSettings {
  appearance: {
    compactWidth: number;
    compactHeight: number;
    expandedWidth: number;
    panelWidth: number;
    topOffset: number;
    horizontalAlign: HorizontalAlign;
    horizontalOffset: number;
    opacity: number;
    monitorId: string;
    logoStyle: 'color' | 'mono';
  };
  triggers: {
    openOnClick: boolean;
    openOnHover: boolean;
    collapseOnMouseLeave: boolean;
    hoverDelayMs: number;
    hoverCloseDelayMs: number;
    autoExpandNotifications: boolean;
    autoExpandSystemEvents: boolean;
    autoExpandClipboard: boolean;
    shortcut: string;
    showSplash: boolean;
    hideInFullscreen: boolean;
    hideBehindMaximized: boolean;
  };
  notifications: {
    enabled: boolean;
    displayDurationSec: number;
    mutedApps: string[];
    categories: Record<NotificationCategory, boolean>;
  };
  clipboard: {
    enabled: boolean;
    historyEnabled: boolean;
    maxItems: number;
    notifyOnCopy: boolean;
    protectSensitive: boolean;
    excludedApps: string[];
  };
  system: {
    pollIntervalMs: number;
    lowBatteryAlertPercent: number;
    launchAtStartup: boolean;
    startupPromptAnswered: boolean;
    locationPermission: 'prompt' | 'granted' | 'denied';
  };
  personalization: {
    theme: ThemeSettings;
    eyeStyle: EyeStyleId;
    dockItems: Record<DockItemId, boolean>;
  };
}

export interface MediaState {
  hasSession: boolean;
  title: string;
  artist: string;
  album: string;
  appId: string;
  appName: string;
  isPlaying: boolean;
  playbackStatus: string;
  positionSec: number;
  durationSec: number;
  canSeek: boolean;
  thumbnail: string | null;
  volume: number;
  isMuted: boolean;
}

export interface SystemInfo {
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramPercent: number;
  cpuTempC: number | null;
  gpuPercent: number | null;
  battery: {
    hasBattery: boolean;
    percent: number;
    isCharging: boolean;
  };
  disk: {
    letter: string;
    freeGb: number;
    totalGb: number;
    usedPercent: number;
  };
  network: {
    connected: boolean;
    type: string;
    ssid: string;
    signal: number;
    downloadKbps: number;
    uploadKbps: number;
  };
  bluetooth?: {
    available: boolean;
    enabled: boolean;
  };
}

export interface VisioNotification {
  id: string;
  appName: string;
  appUserModelId?: string;
  title: string;
  body: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  timestamp: number;
  read: boolean;
}

export interface ClipboardItem {
  id: string;
  type: ClipboardItemType;
  content: string;
  preview: string;
  sourceApp: string;
  timestamp: number;
}

export interface MonitorInfo {
  id: string;
  label: string;
  isPrimary: boolean;
  width: number;
  height: number;
}

export interface EphemeralBanner {
  id: string;
  kind: 'notification' | 'clipboard' | 'system' | 'media';
  title: string;
  subtitle: string;
  badge?: string;
  appUserModelId?: string;
  priority?: NotificationPriority;
  durationMs: number;
}

export interface VisioAPI {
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

  setStartupPermission: (enabled: boolean) => Promise<VisioSettings>;
  setLocationPermission: (status: 'granted' | 'denied') => Promise<VisioSettings>;
  getWeather: (force?: boolean) => Promise<WeatherInfo | null>;

  getSettings: () => Promise<VisioSettings>;
  updateSettings: (partial: Partial<VisioSettings>) => Promise<VisioSettings>;
  resetSettings: () => Promise<VisioSettings>;
  getMonitors: () => Promise<MonitorInfo[]>;

  getMediaState: () => Promise<MediaState>;
  mediaAction: (action: 'play_pause' | 'next' | 'previous' | 'set_volume' | 'toggle_mute' | 'seek', value?: number) => Promise<boolean>;

  getSystemInfo: () => Promise<SystemInfo | null>;

  getNotifications: () => Promise<{ items: VisioNotification[]; accessStatus: string }>;
  markAllNotificationsRead: () => Promise<VisioNotification[]>;
  clearNotifications: () => Promise<VisioNotification[]>;
  muteApp: (appName: string) => Promise<VisioSettings>;
  unmuteApp: (appName: string) => Promise<VisioSettings>;
  openNotificationApp: (appName: string, appUserModelId?: string) => Promise<boolean>;
  sendTestNotification: (priority?: 'normal' | 'important') => Promise<void>;

  getClipboardItems: () => Promise<ClipboardItem[]>;
  copyClipboardItem: (id: string) => Promise<boolean>;
  deleteClipboardItem: (id: string) => Promise<ClipboardItem[]>;
  clearClipboard: () => Promise<ClipboardItem[]>;

  onSettingsUpdated: (cb: (settings: VisioSettings) => void) => () => void;
  onMediaUpdated: (cb: (media: MediaState) => void) => () => void;
  onSystemUpdated: (cb: (sys: SystemInfo) => void) => () => void;
  onNotificationsUpdated: (cb: (data: { items: VisioNotification[]; accessStatus: string }) => void) => () => void;
  onClipboardUpdated: (cb: (items: ClipboardItem[]) => void) => () => void;
  onBannerEvent: (cb: (banner: EphemeralBanner) => void) => () => void;
  onForceNotchState: (cb: (state: NotchState | 'toggle') => void) => () => void;
  onEyeGaze: (cb: (gaze: { x: number; y: number }) => void) => () => void;
}

declare global {
  interface Window {
    visioAPI: VisioAPI;
  }
}
