import {
  ClipboardItem,
  EphemeralBanner,
  MediaState,
  SystemInfo,
  VisioAPI,
  VisioNotification,
  VisioSettings,
  WeatherInfo,
} from '../types';

export type AndroidDeviceType = 'phone' | 'tablet' | 'tv';

export interface AndroidOverlayConfig {
  notchEnabled: boolean;
  replaceStatusBar: boolean;
  autoStart: boolean;
  xPct: number;
  yPct: number;
  widthDp: number;
  heightDp: number;
  canDrawOverlays: boolean;
  hasNotificationAccess: boolean;
}

interface NativeAndroidBridge {
  getDeviceType?: () => string;
  getSystemInfoJson?: () => string;
  getVolumePercent?: () => number;
  mediaAction?: (action: string, value: number) => boolean;
  openBatterySettings?: () => void;
  openWifiSettings?: () => void;
  openBluetoothSettings?: () => void;
  openExternal?: (url: string) => void;
  getClipboardText?: () => string;
  copyText?: (text: string) => boolean;
  canDrawOverlays?: () => boolean;
  requestOverlayPermission?: () => void;
  requestNotificationAccess?: () => void;
  openAppDetailsSettings?: () => void;
  getSystemNotificationsJson?: () => string;
  getOverlayConfigJson?: () => string;
  setOverlayEnabled?: (enabled: boolean) => boolean;
  setReplaceStatusBar?: (enabled: boolean) => boolean;
  setAutoStart?: (enabled: boolean) => boolean;
  setOverlayPosition?: (xPct: number, yPct: number, widthDp: number, heightDp: number) => boolean;
  syncOverlayAppearance?: (eyeStyle: string, layerColor: string, textColor: string, accentColor: string) => void;
  minimizeToFloating?: () => void;
  isFloatingPanelMode?: () => boolean;
  closeFloatingPanel?: () => void;
  fetchHttpsText?: (url: string) => string;
}

export function getAndroidOverlayConfig(): AndroidOverlayConfig {
  try {
    const raw = window.VisioAndroid?.getOverlayConfigJson?.();
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        notchEnabled: Boolean(parsed.notchEnabled ?? true),
        replaceStatusBar: Boolean(parsed.replaceStatusBar ?? true),
        autoStart: Boolean(parsed.autoStart ?? true),
        xPct: Number(parsed.xPct ?? 50),
        yPct: Number(parsed.yPct ?? 2),
        widthDp: Number(parsed.widthDp ?? 168),
        heightDp: Number(parsed.heightDp ?? 38),
        canDrawOverlays: Boolean(parsed.canDrawOverlays ?? false),
        hasNotificationAccess: Boolean(parsed.hasNotificationAccess ?? false),
      };
    }
  } catch {
    // ignore
  }
  return {
    notchEnabled: true,
    replaceStatusBar: true,
    autoStart: true,
    xPct: 50,
    yPct: 2,
    widthDp: 168,
    heightDp: 38,
    canDrawOverlays: false,
    hasNotificationAccess: false,
  };
}

declare global {
  interface Window {
    VisioAndroid?: NativeAndroidBridge;
  }
}

const SETTINGS_KEY = 'visio_android_settings_v1';
const CLIPBOARD_KEY = 'visio_android_clipboard_v1';

const DEFAULT_ANDROID_SETTINGS: VisioSettings = {
  appearance: {
    compactWidth: 180,
    compactHeight: 40,
    expandedWidth: 400,
    panelWidth: 560,
    topOffset: 10,
    horizontalAlign: 'center',
    horizontalOffset: 0,
    opacity: 0.95,
    monitorId: 'primary',
    logoStyle: 'color',
  },
  triggers: {
    openOnClick: true,
    openOnHover: true,
    collapseOnMouseLeave: true,
    hoverDelayMs: 140,
    hoverCloseDelayMs: 360,
    autoExpandNotifications: true,
    autoExpandSystemEvents: true,
    autoExpandClipboard: true,
    shortcut: 'Alt+Space',
    showSplash: true,
    hideInFullscreen: true,
    hideBehindMaximized: true,
  },
  notifications: {
    enabled: true,
    displayDurationSec: 5,
    mutedApps: [],
    categories: {
      messaging: true,
      system: true,
      media: true,
      productivity: true,
      other: true,
    },
  },
  clipboard: {
    enabled: true,
    historyEnabled: true,
    maxItems: 30,
    notifyOnCopy: true,
    protectSensitive: true,
    excludedApps: ['keepass', '1password', 'bitwarden'],
  },
  system: {
    pollIntervalMs: 3000,
    lowBatteryAlertPercent: 20,
    launchAtStartup: true,
    startupPromptAnswered: true,
    locationPermission: 'prompt',
  },
  personalization: {
    theme: {
      presetId: 'obsidian',
      layerColor: '#090A0D',
      textColor: '#FFFFFF',
      cardColor: '#17191F',
      accentColor: '#438AFF',
    },
    eyeStyle: 'visio',
    dockItems: {
      home: true,
      media: true,
      system: true,
      notifications: true,
      clipboard: true,
      personalization: true,
    },
  },
};

function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result: Record<string, any> = { ...target };
  for (const key of Object.keys(source)) {
    const sv = (source as any)[key];
    const tv = result[key];
    if (sv && typeof sv === 'object' && !Array.isArray(sv) && tv && typeof tv === 'object' && !Array.isArray(tv)) {
      result[key] = deepMerge(tv, sv);
    } else if (sv !== undefined) {
      result[key] = sv;
    }
  }
  return result as T;
}

export function detectAndroidDeviceType(): AndroidDeviceType {
  try {
    const nativeType = window.VisioAndroid?.getDeviceType?.();
    if (nativeType === 'tv' || nativeType === 'tablet' || nativeType === 'phone') {
      return nativeType;
    }
  } catch {
    // ignore
  }
  const ua = navigator.userAgent.toLowerCase();
  if (/tv|aftb|aftt|aftm|bravia|shield|googletv|android tv|smarttv/.test(ua)) {
    return 'tv';
  }
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const maxDim = Math.max(window.innerWidth, window.innerHeight);
  if (minDim >= 600 && maxDim >= 900) return 'tablet';
  return 'phone';
}

function mapWmoCodeToSpanish(code: number): string {
  if (code === 0) return 'Despejado';
  if (code <= 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Niebla';
  if (code >= 51 && code <= 57) return 'Llovizna';
  if (code >= 61 && code <= 67) return 'Lluvia';
  if (code >= 71 && code <= 77) return 'Nieve';
  if (code >= 80 && code <= 82) return 'Chubascos';
  if (code >= 95) return 'Tormenta';
  return 'Variable';
}

export function installAndroidVisioAPI(): void {
  if (typeof window === 'undefined' || window.visioAPI) return;

  let settings: VisioSettings = DEFAULT_ANDROID_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) settings = deepMerge(DEFAULT_ANDROID_SETTINGS, JSON.parse(raw));
  } catch {
    // ignore
  }

  let clipboardItems: ClipboardItem[] = [];
  try {
    const rawC = localStorage.getItem(CLIPBOARD_KEY);
    if (rawC) clipboardItems = JSON.parse(rawC);
  } catch {
    // ignore
  }

  let notifications: VisioNotification[] = [];
  let cachedWeather: WeatherInfo | null = null;
  let mediaState: MediaState = {
    hasSession: true,
    title: 'Control multimedia Android',
    artist: 'Controla tu reproductor activo',
    album: '',
    appId: 'android.media',
    appName: 'Android Media',
    isPlaying: false,
    playbackStatus: 'Paused',
    positionSec: 0,
    durationSec: 0,
    canSeek: false,
    thumbnail: null,
    volume: window.VisioAndroid?.getVolumePercent?.() ?? 65,
    isMuted: false,
  };

  const settingsSubs = new Set<(s: VisioSettings) => void>();
  const mediaSubs = new Set<(m: MediaState) => void>();
  const systemSubs = new Set<(sys: SystemInfo) => void>();
  const notifSubs = new Set<(d: { items: VisioNotification[]; accessStatus: string }) => void>();
  const clipSubs = new Set<(items: ClipboardItem[]) => void>();
  const bannerSubs = new Set<(b: EphemeralBanner) => void>();

  const saveSettings = () => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    try {
      window.VisioAndroid?.syncOverlayAppearance?.(
        settings.personalization.eyeStyle,
        settings.personalization.theme.layerColor,
        settings.personalization.theme.textColor,
        settings.personalization.theme.accentColor
      );
    } catch {
      // ignore
    }
    settingsSubs.forEach((cb) => cb(settings));
  };

  const saveClipboard = () => {
    try {
      localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(clipboardItems));
    } catch {
      // ignore
    }
    clipSubs.forEach((cb) => cb(clipboardItems));
  };

  const readSystemInfo = (): SystemInfo => {
    try {
      const json = window.VisioAndroid?.getSystemInfoJson?.();
      if (json) {
        return JSON.parse(json) as SystemInfo;
      }
    } catch {
      // fallback below
    }
    return {
      cpuPercent: 18,
      ramUsedGb: 3.2,
      ramTotalGb: 8.0,
      ramPercent: 40,
      cpuTempC: null,
      gpuPercent: null,
      battery: {
        hasBattery: detectAndroidDeviceType() !== 'tv',
        percent: 85,
        isCharging: false,
      },
      disk: {
        letter: 'Interno',
        freeGb: 42.5,
        totalGb: 128.0,
        usedPercent: 67,
      },
      network: {
        connected: navigator.onLine,
        type: 'Wi-Fi',
        ssid: navigator.onLine ? 'Conectado' : 'Sin red',
        signal: 100,
        downloadKbps: 0,
        uploadKbps: 0,
      },
    };
  };

  // Poll Android system info, notifications and clipboard periodically
  let lastClipText = '';
  const readAndroidNotifs = (): VisioNotification[] => {
    try {
      const raw = window.VisioAndroid?.getSystemNotificationsJson?.();
      if (raw) {
        const parsed = JSON.parse(raw) as VisioNotification[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return notifications;
  };

  setInterval(() => {
    const info = readSystemInfo();
    systemSubs.forEach((cb) => cb(info));

    const liveNotifs = readAndroidNotifs();
    if (liveNotifs !== notifications) {
      notifications = liveNotifs;
      notifSubs.forEach((cb) => cb({ items: notifications, accessStatus: 'Allowed' }));
    }

    if (settings.clipboard.enabled && settings.clipboard.historyEnabled) {
      const txt = window.VisioAndroid?.getClipboardText?.() || '';
      if (txt && txt.trim() && txt !== lastClipText) {
        lastClipText = txt;
        const trimmed = txt.trim();
        const isLink = /^https?:\/\//i.test(trimmed);
        const item: ClipboardItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: isLink ? 'link' : 'text',
          content: txt,
          preview: trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed,
          sourceApp: 'Android',
          timestamp: Date.now(),
        };
        clipboardItems = [
          item,
          ...clipboardItems.filter((i) => i.content !== item.content),
        ].slice(0, settings.clipboard.maxItems);
        saveClipboard();
      }
    }
  }, 3000);

  const fetchJsonSafe = async (url: string): Promise<any> => {
    try {
      const nativeText = window.VisioAndroid?.fetchHttpsText?.(url);
      if (nativeText && nativeText.trim().startsWith('{')) {
        return JSON.parse(nativeText);
      }
    } catch {
      // fallback to browser fetch
    }
    const res = await fetch(url);
    return res.json();
  };

  const fetchWeather = async (force = false): Promise<WeatherInfo | null> => {
    if (settings.system.locationPermission !== 'granted') return null;
    if (!force && cachedWeather && Date.now() - cachedWeather.updatedAt < 15 * 60 * 1000) {
      return cachedWeather;
    }
    try {
      const geo: any = await fetchJsonSafe('https://ipwho.is/');
      if (!geo || typeof geo.latitude !== 'number') return cachedWeather;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=auto`;
      const wJson: any = await fetchJsonSafe(url);
      const cur = wJson?.current;
      if (!cur) return cachedWeather;
      const code = Number(cur.weather_code ?? 0);
      cachedWeather = {
        city: geo.city || geo.region || 'Tu ubicación',
        country: geo.country_code || '',
        temperatureC: Math.round(Number(cur.temperature_2m ?? 0)),
        feelsLikeC: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0)),
        humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
        windKmh: Math.round(Number(cur.wind_speed_10m ?? 0)),
        weatherCode: code,
        condition: mapWmoCodeToSpanish(code),
        isDay: Number(cur.is_day ?? 1) === 1,
        updatedAt: Date.now(),
      };
      return cachedWeather;
    } catch {
      return cachedWeather;
    }
  };

  const api: VisioAPI = {
    setIgnoreMouseEvents: () => {},
    openSettings: () => {},
    closeSettings: () => {},
    openExternal: (url) => {
      if (window.VisioAndroid?.openExternal) {
        window.VisioAndroid.openExternal(url);
      } else {
        window.open(url, '_blank');
      }
    },
    openBatterySettings: () => {
      window.VisioAndroid?.openBatterySettings?.();
    },
    openWifiSettings: () => {
      window.VisioAndroid?.openWifiSettings?.();
    },
    openBluetoothSettings: () => {
      window.VisioAndroid?.openBluetoothSettings?.();
    },
    toggleWifi: async () => {
      window.VisioAndroid?.openWifiSettings?.();
      return true;
    },
    toggleBluetooth: async () => {
      window.VisioAndroid?.openBluetoothSettings?.();
      return true;
    },
    quitApp: () => {},

    setStartupPermission: async (enabled) => {
      settings = deepMerge(settings, {
        system: { ...settings.system, launchAtStartup: enabled, startupPromptAnswered: true },
      });
      saveSettings();
      return settings;
    },
    setLocationPermission: async (status) => {
      settings = deepMerge(settings, {
        system: { ...settings.system, locationPermission: status },
      });
      saveSettings();
      if (status === 'granted') await fetchWeather(true);
      return settings;
    },
    getWeather: (force = false) => fetchWeather(force),

    getSettings: async () => settings,
    updateSettings: async (partial) => {
      settings = deepMerge(settings, partial);
      saveSettings();
      return settings;
    },
    resetSettings: async () => {
      settings = structuredClone(DEFAULT_ANDROID_SETTINGS);
      saveSettings();
      return settings;
    },
    getMonitors: async () => [],

    getMediaState: async () => mediaState,
    mediaAction: async (action, value = 0) => {
      window.VisioAndroid?.mediaAction?.(action, value);
      if (action === 'play_pause') {
        mediaState = { ...mediaState, isPlaying: !mediaState.isPlaying };
      } else if (action === 'set_volume') {
        mediaState = { ...mediaState, volume: value, isMuted: value === 0 };
      } else if (action === 'toggle_mute') {
        mediaState = { ...mediaState, isMuted: !mediaState.isMuted };
      }
      mediaSubs.forEach((cb) => cb(mediaState));
      return true;
    },

    getSystemInfo: async () => readSystemInfo(),

    getNotifications: async () => ({ items: notifications, accessStatus: 'Allowed' }),
    markAllNotificationsRead: async () => {
      notifications = notifications.map((n) => ({ ...n, read: true }));
      notifSubs.forEach((cb) => cb({ items: notifications, accessStatus: 'Allowed' }));
      return notifications;
    },
    clearNotifications: async () => {
      notifications = [];
      notifSubs.forEach((cb) => cb({ items: notifications, accessStatus: 'Allowed' }));
      return notifications;
    },
    muteApp: async (appName) => {
      settings = deepMerge(settings, {
        notifications: {
          ...settings.notifications,
          mutedApps: Array.from(new Set([...settings.notifications.mutedApps, appName])),
        },
      });
      saveSettings();
      return settings;
    },
    unmuteApp: async (appName) => {
      settings = deepMerge(settings, {
        notifications: {
          ...settings.notifications,
          mutedApps: settings.notifications.mutedApps.filter((a) => a !== appName),
        },
      });
      saveSettings();
      return settings;
    },
    openNotificationApp: async () => false,
    sendTestNotification: async (priority = 'normal') => {
      const item: VisioNotification = {
        id: `${Date.now()}`,
        appName: priority === 'important' ? 'Seguridad VISIO' : 'VISIO',
        title: priority === 'important' ? 'Alerta importante' : 'Notificación inteligente',
        body: 'Pulsa o abre el Notch para detener la animación de alerta.',
        category: 'system',
        priority,
        timestamp: Date.now(),
        read: false,
      };
      notifications = [item, ...notifications].slice(0, 40);
      notifSubs.forEach((cb) => cb({ items: notifications, accessStatus: 'Allowed' }));
      bannerSubs.forEach((cb) =>
        cb({
          id: item.id,
          kind: 'notification',
          title: item.title,
          subtitle: item.body,
          badge: item.appName,
          priority: item.priority,
          durationMs: Math.max(2500, settings.notifications.displayDurationSec * 1000),
        })
      );
    },

    getClipboardItems: async () => clipboardItems,
    copyClipboardItem: async (id) => {
      const found = clipboardItems.find((i) => i.id === id);
      if (!found) return false;
      lastClipText = found.content;
      if (window.VisioAndroid?.copyText) {
        return window.VisioAndroid.copyText(found.content);
      }
      try {
        await navigator.clipboard.writeText(found.content);
        return true;
      } catch {
        return false;
      }
    },
    deleteClipboardItem: async (id) => {
      clipboardItems = clipboardItems.filter((i) => i.id !== id);
      saveClipboard();
      return clipboardItems;
    },
    clearClipboard: async () => {
      clipboardItems = [];
      saveClipboard();
      return clipboardItems;
    },

    onSettingsUpdated: (cb) => {
      settingsSubs.add(cb);
      return () => settingsSubs.delete(cb);
    },
    onMediaUpdated: (cb) => {
      mediaSubs.add(cb);
      return () => mediaSubs.delete(cb);
    },
    onSystemUpdated: (cb) => {
      systemSubs.add(cb);
      return () => systemSubs.delete(cb);
    },
    onNotificationsUpdated: (cb) => {
      notifSubs.add(cb);
      return () => notifSubs.delete(cb);
    },
    onClipboardUpdated: (cb) => {
      clipSubs.add(cb);
      return () => clipSubs.delete(cb);
    },
    onBannerEvent: (cb) => {
      bannerSubs.add(cb);
      return () => bannerSubs.delete(cb);
    },
    onForceNotchState: () => () => {},
    onEyeGaze: () => () => {},
  };

  window.visioAPI = api;
}
