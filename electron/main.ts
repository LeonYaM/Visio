import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  shell,
  Tray,
} from 'electron';
import { ClipboardManager } from './clipboardManager';
import { SettingsStore } from './store';
import {
  EphemeralBanner,
  MediaState,
  MonitorInfo,
  NotchState,
  NotificationCategory,
  NotificationPriority,
  SystemInfo,
  VisioNotification,
  VisioSettings,
  WeatherInfo,
} from './types';
import { WindowsBridge } from './winBridge';

const isDev = !app.isPackaged && Boolean(process.env.VITE_DEV_SERVER_URL || process.argv.includes('--dev'));
const DEV_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

const EMPTY_MEDIA: MediaState = {
  hasSession: false,
  title: '',
  artist: '',
  album: '',
  appId: '',
  appName: '',
  isPlaying: false,
  playbackStatus: 'Closed',
  positionSec: 0,
  durationSec: 0,
  canSeek: false,
  thumbnail: null,
  volume: 50,
  isMuted: false,
};

let store: SettingsStore;
let bridge: WindowsBridge;
let clipboardManager: ClipboardManager;

let notchWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

let currentMedia: MediaState = { ...EMPTY_MEDIA };
let currentSystem: SystemInfo | null = null;
let currentWeather: WeatherInfo | null = null;
let notifications: VisioNotification[] = [];
let notifAccessStatus = 'Unspecified';

let mediaTimer: NodeJS.Timeout | null = null;
let systemTimer: NodeJS.Timeout | null = null;
let notifTimer: NodeJS.Timeout | null = null;
let fullscreenTimer: NodeJS.Timeout | null = null;
let topEdgeTimer: NodeJS.Timeout | null = null;
let eyeGazeTimer: NodeJS.Timeout | null = null;
let peekLeaveTimer: NodeJS.Timeout | null = null;
let lastCursorX = -9999;
let lastCursorY = -9999;
let hiddenByFullscreen = false;
let maximizedActive = false;
let hiddenBehindMaximized = false;
let peekingFromTopEdge = false;
let notchHoverActive = false;

let lastTrackSignature = '';
let lastBatteryCharging: boolean | null = null;
let lowBatteryAlerted = false;
let lastWifiConnected: boolean | null = null;

function resolveAssetPath(...segments: string[]): string {
  const candidates = [
    path.join(process.resourcesPath || '', 'app.asar.unpacked', ...segments),
    path.join(app.getAppPath(), ...segments),
    path.join(process.resourcesPath || '', ...segments),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[1];
}

function getAppIconPath(): string {
  const ico = resolveAssetPath('assets', 'icons', 'visio.ico');
  if (fs.existsSync(ico)) return ico;
  return resolveAssetPath('assets', 'icons', 'visio-256.png');
}

function getTrayIcon(): Electron.NativeImage {
  const trayPng = resolveAssetPath('assets', 'icons', 'visio-tray.png');
  if (fs.existsSync(trayPng)) {
    return nativeImage.createFromPath(trayPng).resize({ width: 16, height: 16 });
  }
  return nativeImage.createFromPath(getAppIconPath()).resize({ width: 16, height: 16 });
}

function getWindowUrl(view: 'notch' | 'settings' | 'splash'): string {
  if (isDev) {
    return `${DEV_URL}/?view=${view}`;
  }
  const indexHtml = path.join(app.getAppPath(), 'dist', 'index.html');
  return `file://${indexHtml.replace(/\\/g, '/')}?view=${view}`;
}

function broadcast(channel: string, payload: unknown): void {
  for (const win of [notchWindow, settingsWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload);
    }
  }
}

function sendBanner(banner: Omit<EphemeralBanner, 'id'>): void {
  if (!notchWindow || notchWindow.isDestroyed() || hiddenByFullscreen) return;
  // If tucked behind a maximized window, briefly surface VISIO for the banner unless user disabled auto-expand
  if (hiddenBehindMaximized) {
    peekingFromTopEdge = true;
    hiddenBehindMaximized = false;
    notchWindow.setAlwaysOnTop(true, 'screen-saver');
    notchWindow.showInactive();
  }
  notchWindow.webContents.send('event:banner', {
    id: crypto.randomUUID(),
    ...banner,
  });
}

function classifyNotification(appName: string, title: string, body: string): {
  category: NotificationCategory;
  priority: NotificationPriority;
} {
  const combined = `${appName} ${title} ${body}`.toLowerCase();

  let category: NotificationCategory = 'other';
  if (/whatsapp|telegram|discord|slack|teams|signal|messenger|correo|mail|outlook|gmail/.test(combined)) {
    category = 'messaging';
  } else if (/windows|seguridad|defender|sistema|batería|actualización|red|wi-fi|usb/.test(combined)) {
    category = 'system';
  } else if (/spotify|music|vlc|youtube|audio|reproducción/.test(combined)) {
    category = 'media';
  } else if (/calendario|recordatorio|tarea|notion|code|github|reunión|alarma/.test(combined)) {
    category = 'productivity';
  }

  const isImportant = /urgente|alerta|seguridad|crítico|error|llamada|batería baja|importante|vencimiento/.test(combined);
  return {
    category,
    priority: isImportant ? 'important' : 'normal',
  };
}

function getTargetDisplay(settings: VisioSettings): Electron.Display {
  const displays = screen.getAllDisplays();
  if (settings.appearance.monitorId !== 'primary') {
    const found = displays.find((d) => String(d.id) === settings.appearance.monitorId);
    if (found) return found;
  }
  return screen.getPrimaryDisplay();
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

async function fetchLiveWeather(force = false): Promise<WeatherInfo | null> {
  const settings = store.get();
  if (settings.system.locationPermission !== 'granted') {
    return null;
  }
  if (!force && currentWeather && Date.now() - currentWeather.updatedAt < 15 * 60 * 1000) {
    return currentWeather;
  }
  try {
    let lat: number | null = null;
    let lon: number | null = null;
    let city = 'Tu ubicación';
    let country = '';

    try {
      const geoRes = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(5000) });
      if (geoRes.ok) {
        const geo: any = await geoRes.json();
        if (geo && geo.success !== false && typeof geo.latitude === 'number') {
          lat = geo.latitude;
          lon = geo.longitude;
          city = geo.city || geo.region || 'Tu ubicación';
          country = geo.country_code || '';
        }
      }
    } catch {
      // fallback below
    }

    if (lat === null || lon === null) {
      const geoRes2 = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(5000) });
      if (geoRes2.ok) {
        const geo2: any = await geoRes2.json();
        if (typeof geo2.latitude === 'number' && typeof geo2.longitude === 'number') {
          lat = geo2.latitude;
          lon = geo2.longitude;
          city = geo2.city || geo2.region || 'Tu ubicación';
          country = geo2.country_code || '';
        }
      }
    }

    if (lat === null || lon === null) return currentWeather;

    const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=auto`;
    const wRes = await fetch(meteoUrl, { signal: AbortSignal.timeout(5000) });
    if (!wRes.ok) return currentWeather;
    const wJson: any = await wRes.json();
    const cur = wJson?.current;
    if (!cur) return currentWeather;

    const code = Number(cur.weather_code ?? 0);
    currentWeather = {
      city,
      country,
      temperatureC: Math.round(Number(cur.temperature_2m ?? 0)),
      feelsLikeC: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 0)),
      weatherCode: code,
      condition: mapWmoCodeToSpanish(code),
      isDay: Number(cur.is_day ?? 1) === 1,
      updatedAt: Date.now(),
    };
    return currentWeather;
  } catch {
    return currentWeather;
  }
}

function positionNotchWindow(): void {
  if (!notchWindow || notchWindow.isDestroyed()) return;
  const settings = store.get();
  const display = getTargetDisplay(settings);
  const winWidth = Math.max(settings.appearance.panelWidth + 64, 660);
  const winHeight = 480;

  let x = display.bounds.x + Math.round((display.bounds.width - winWidth) / 2);
  if (settings.appearance.horizontalAlign === 'left') {
    x = display.bounds.x + 24;
  } else if (settings.appearance.horizontalAlign === 'right') {
    x = display.bounds.x + display.bounds.width - winWidth - 24;
  }
  x += settings.appearance.horizontalOffset;

  const y = display.bounds.y + Math.max(0, settings.appearance.topOffset);
  notchWindow.setBounds({ x, y, width: winWidth, height: winHeight }, false);
}

function getNativeHwndNumber(win: BrowserWindow | null): number {
  if (!win || win.isDestroyed()) return 0;
  try {
    const buf = win.getNativeWindowHandle();
    if (buf.length >= 8) {
      return Number(buf.readBigInt64LE(0));
    }
    return buf.readInt32LE(0);
  } catch {
    return 0;
  }
}

function applyOverlayWin32Cleanup(win: BrowserWindow | null): void {
  const hwnd = getNativeHwndNumber(win);
  if (!hwnd) return;
  const run = () => {
    void bridge?.configureOverlayWindow(hwnd);
  };
  run();
  // Retry once after bridge is guaranteed ready
  setTimeout(run, 1200);
}

function createSplashWindow(): void {
  splashWindow = new BrowserWindow({
    width: 380,
    height: 280,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    thickFrame: false,
    hasShadow: false,
    alwaysOnTop: true,
    resizable: false,
    center: true,
    skipTaskbar: true,
    focusable: false,
    type: 'toolbar',
    show: false,
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  splashWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      applyOverlayWin32Cleanup(splashWindow);
      splashWindow.showInactive();
    }
  });

  // Safety fallback so splash can never linger on screen
  setTimeout(() => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.destroy();
    }
  }, 2800);

  splashWindow.loadURL(getWindowUrl('splash'));
  splashWindow.on('closed', () => {
    splashWindow = null;
  });
}

function createNotchWindow(): void {
  const settings = store.get();
  const display = getTargetDisplay(settings);
  const winWidth = Math.max(settings.appearance.panelWidth + 64, 660);
  const winHeight = 480;

  notchWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x: display.bounds.x + Math.round((display.bounds.width - winWidth) / 2),
    y: display.bounds.y + settings.appearance.topOffset,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    thickFrame: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    type: 'toolbar',
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  notchWindow.setAlwaysOnTop(true, 'screen-saver');
  notchWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  notchWindow.setIgnoreMouseEvents(true, { forward: true });
  notchWindow.loadURL(getWindowUrl('notch'));

  notchWindow.once('ready-to-show', () => {
    notchWindow?.setTitle('');
    positionNotchWindow();
    applyOverlayWin32Cleanup(notchWindow);
    notchWindow?.showInactive();
    if (splashWindow && !splashWindow.isDestroyed()) {
      setTimeout(() => {
        if (splashWindow && !splashWindow.isDestroyed()) {
          splashWindow.destroy();
        }
      }, 1100);
    }
  });

  notchWindow.on('closed', () => {
    notchWindow = null;
  });
}

function openSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 920,
    height: 660,
    minWidth: 760,
    minHeight: 540,
    title: 'Configuración – VISIO',
    backgroundColor: '#090A0D',
    autoHideMenuBar: true,
    show: false,
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  settingsWindow.once('ready-to-show', () => {
    settingsWindow?.show();
  });

  settingsWindow.loadURL(getWindowUrl('settings'));
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  const settings = store.get();
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'VISIO – Dynamic Island',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Mostrar / Expandir cápsula',
      click: () => {
        notchWindow?.showInactive();
        notchWindow?.webContents.send('event:notch-state', 'expanded');
      },
    },
    {
      label: 'Abrir panel completo',
      click: () => {
        notchWindow?.show();
        notchWindow?.webContents.send('event:notch-state', 'panel');
      },
    },
    {
      label: 'Contraer a modo compacto',
      click: () => {
        notchWindow?.webContents.send('event:notch-state', 'compact');
      },
    },
    { type: 'separator' },
    {
      label: 'Ocultar en pantalla completa (videos y juegos)',
      type: 'checkbox',
      checked: settings.triggers.hideInFullscreen,
      click: () => {
        const cur = store.get();
        const nextVal = !cur.triggers.hideInFullscreen;
        const updated = store.update({
          triggers: {
            ...cur.triggers,
            hideInFullscreen: nextVal,
          },
        });
        if (!nextVal && hiddenByFullscreen && notchWindow && !notchWindow.isDestroyed()) {
          hiddenByFullscreen = false;
          notchWindow.setAlwaysOnTop(true, 'screen-saver');
          notchWindow.showInactive();
        }
        broadcast('event:settings', updated);
        rebuildTrayMenu();
      },
    },
    {
      label: 'Esconder detrás de ventanas maximizadas',
      type: 'checkbox',
      checked: settings.triggers.hideBehindMaximized,
      click: () => {
        const cur = store.get();
        const nextVal = !cur.triggers.hideBehindMaximized;
        const updated = store.update({
          triggers: {
            ...cur.triggers,
            hideBehindMaximized: nextVal,
          },
        });
        if (!nextVal && hiddenBehindMaximized && notchWindow && !notchWindow.isDestroyed()) {
          hiddenBehindMaximized = false;
          peekingFromTopEdge = false;
          notchWindow.setAlwaysOnTop(true, 'screen-saver');
          notchWindow.showInactive();
        }
        broadcast('event:settings', updated);
        rebuildTrayMenu();
      },
    },
    {
      label: settings.clipboard.historyEnabled
        ? 'Pausar historial de portapapeles'
        : 'Reanudar historial de portapapeles',
      click: () => {
        const updated = store.update({
          clipboard: {
            ...store.get().clipboard,
            historyEnabled: !store.get().clipboard.historyEnabled,
          },
        });
        broadcast('event:settings', updated);
        rebuildTrayMenu();
      },
    },
    {
      label: 'Enviar notificación de prueba',
      click: () => {
        pushNotification({
          appName: 'VISIO',
          title: 'Notificación de prueba',
          body: 'VISIO está activo y supervisando tus eventos en tiempo real.',
          priority: 'normal',
          category: 'system',
        });
      },
    },
    { type: 'separator' },
    {
      label: 'Configuración...',
      click: () => openSettingsWindow(),
    },
    {
      label: 'Salir de VISIO',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function createTray(): void {
  tray = new Tray(getTrayIcon());
  tray.setToolTip('VISIO – Dynamic Island para Windows');
  rebuildTrayMenu();
  tray.on('click', () => {
    notchWindow?.webContents.send('event:notch-state', 'toggle');
  });
  tray.on('double-click', () => {
    openSettingsWindow();
  });
}

function registerGlobalShortcut(): void {
  globalShortcut.unregisterAll();
  const shortcut = store.get().triggers.shortcut;
  if (!shortcut || !shortcut.trim()) return;
  try {
    globalShortcut.register(shortcut, () => {
      if (notchWindow && !notchWindow.isDestroyed()) {
        notchWindow.webContents.send('event:notch-state', 'toggle');
      }
    });
  } catch {
    // Invalid or occupied shortcut
  }
}

function pushNotification(input: {
  appName: string;
  appUserModelId?: string;
  title: string;
  body: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
}): void {
  const settings = store.get();
  if (!settings.notifications.enabled) return;

  const isMuted = settings.notifications.mutedApps.some(
    (a) => a.toLowerCase() === input.appName.toLowerCase()
  );
  if (isMuted) return;

  const autoClass = classifyNotification(input.appName, input.title, input.body);
  const category = input.category ?? autoClass.category;
  const priority = input.priority ?? autoClass.priority;

  if (!settings.notifications.categories[category]) return;

  const item: VisioNotification = {
    id: crypto.randomUUID(),
    appName: input.appName,
    appUserModelId: input.appUserModelId,
    title: input.title,
    body: input.body,
    category,
    priority,
    timestamp: Date.now(),
    read: false,
  };

  notifications = [item, ...notifications].slice(0, 60);
  broadcast('event:notifications', { items: notifications, accessStatus: notifAccessStatus });

  if (settings.triggers.autoExpandNotifications) {
    sendBanner({
      kind: 'notification',
      title: item.title,
      subtitle: item.body || item.appName,
      badge: item.appName,
      appUserModelId: item.appUserModelId,
      priority: item.priority,
      durationMs: Math.max(2000, settings.notifications.displayDurationSec * 1000),
    });
  }
}

function startPollingLoops(): void {
  // Media polling (every 1.5s)
  const pollMedia = async () => {
    const data = await bridge.getMediaStatus();
    if (!data) return;
    currentMedia = data;
    broadcast('event:media', currentMedia);

    const sig = data.hasSession ? `${data.title}|${data.artist}` : '';
    if (sig && sig !== lastTrackSignature && data.isPlaying) {
      lastTrackSignature = sig;
      if (store.get().triggers.autoExpandSystemEvents) {
        sendBanner({
          kind: 'media',
          title: data.title,
          subtitle: data.artist || data.appName,
          badge: data.appName || 'Multimedia',
          durationMs: 3600,
        });
      }
    } else if (!sig) {
      lastTrackSignature = '';
    }
  };

  // System info polling
  const pollSystem = async () => {
    const info = await bridge.getSystemInfo();
    if (!info) return;
    currentSystem = info;
    broadcast('event:system', info);

    const settings = store.get();
    if (settings.triggers.autoExpandSystemEvents) {
      // Battery state change event
      if (info.battery.hasBattery) {
        if (lastBatteryCharging !== null && lastBatteryCharging !== info.battery.isCharging) {
          sendBanner({
            kind: 'system',
            title: info.battery.isCharging ? 'Cargador conectado' : 'Usando batería',
            subtitle: `Nivel actual: ${info.battery.percent}%`,
            badge: 'Energía',
            durationMs: 3500,
          });
        }
        lastBatteryCharging = info.battery.isCharging;

        if (!info.battery.isCharging && info.battery.percent <= settings.system.lowBatteryAlertPercent && !lowBatteryAlerted) {
          lowBatteryAlerted = true;
          pushNotification({
            appName: 'Sistema',
            title: `Batería baja (${info.battery.percent}%)`,
            body: 'Conecta el cargador para evitar interrupciones.',
            category: 'system',
            priority: 'important',
          });
        } else if (info.battery.percent > settings.system.lowBatteryAlertPercent + 5 || info.battery.isCharging) {
          lowBatteryAlerted = false;
        }
      }

      // Network state change event
      if (lastWifiConnected !== null && lastWifiConnected !== info.network.connected) {
        sendBanner({
          kind: 'system',
          title: info.network.connected ? 'Conexión restaurada' : 'Sin conexión a Internet',
          subtitle: info.network.connected
            ? `${info.network.type}${info.network.ssid ? ` · ${info.network.ssid}` : ''}`
            : 'Verifica tu red Wi-Fi o Ethernet',
          badge: 'Red',
          priority: info.network.connected ? 'normal' : 'important',
          durationMs: 4000,
        });
      }
      lastWifiConnected = info.network.connected;
    }
  };

  // Windows Notifications polling
  const pollNotifications = async () => {
    const res = await bridge.pollWindowsNotifications();
    if (!res) return;
    if (res.accessStatus !== notifAccessStatus) {
      notifAccessStatus = res.accessStatus;
      broadcast('event:notifications', { items: notifications, accessStatus: notifAccessStatus });
    }
    for (const n of res.notifications) {
      pushNotification({
        appName: n.appName,
        appUserModelId: n.appUserModelId,
        title: n.title,
        body: n.body,
      });
    }
  };

  setTimeout(() => {
    void pollMedia();
    void pollSystem();
    void pollNotifications();
  }, 1200);

  mediaTimer = setInterval(() => void pollMedia(), 1500);
  systemTimer = setInterval(() => void pollSystem(), Math.max(1500, store.get().system.pollIntervalMs));
  notifTimer = setInterval(() => void pollNotifications(), 2500);

  // Fullscreen video / game & maximized window auto-hide check (every 650ms)
  const hideBehindWindow = () => {
    if (!notchWindow || notchWindow.isDestroyed()) return;
    notchWindow.webContents.send('event:notch-state', 'compact');
    notchWindow.hide();
    notchWindow.setAlwaysOnTop(false);
  };

  const restoreSuspendedTop = () => {
    if (!notchWindow || notchWindow.isDestroyed()) return;
    notchWindow.setAlwaysOnTop(true, 'screen-saver');
    notchWindow.showInactive();
  };

  const pollFullscreen = async () => {
    if (!notchWindow || notchWindow.isDestroyed()) return;
    const settings = store.get();
    const hideFs = settings.triggers.hideInFullscreen;
    const hideMax = settings.triggers.hideBehindMaximized;

    const fsState = await bridge.getFullscreenState();
    if (!fsState) return;

    // 1. Exclusive fullscreen games / fullscreen videos
    if (hideFs && fsState.isFullscreen) {
      if (!hiddenByFullscreen) {
        hiddenByFullscreen = true;
        hiddenBehindMaximized = false;
        peekingFromTopEdge = false;
        hideBehindWindow();
      }
      return;
    } else if (hiddenByFullscreen) {
      hiddenByFullscreen = false;
      if (!(hideMax && fsState.isMaximized)) {
        restoreSuspendedTop();
      }
    }

    // 2. Maximized desktop window: tuck VISIO behind it until cursor brushes top edge
    maximizedActive = Boolean(fsState.isMaximized);
    if (hideMax && maximizedActive) {
      if (!hiddenBehindMaximized && !peekingFromTopEdge && !notchHoverActive) {
        hiddenBehindMaximized = true;
        hideBehindWindow();
      }
    } else {
      if (peekLeaveTimer) {
        clearTimeout(peekLeaveTimer);
        peekLeaveTimer = null;
      }
      if (hiddenBehindMaximized || peekingFromTopEdge) {
        hiddenBehindMaximized = false;
        peekingFromTopEdge = false;
        restoreSuspendedTop();
      }
    }
  };
  fullscreenTimer = setInterval(() => void pollFullscreen(), 650);

  // Fast 100ms top-edge mouse peek detector (0% CPU via native Electron screen.getCursorScreenPoint)
  const pollTopEdgePeek = () => {
    if (!notchWindow || notchWindow.isDestroyed()) return;
    if (hiddenByFullscreen) return;
    const settings = store.get();
    if (!settings.triggers.hideBehindMaximized || !maximizedActive) return;

    const cursor = screen.getCursorScreenPoint();
    const display = getTargetDisplay(settings);
    const inMonitorX =
      cursor.x >= display.bounds.x && cursor.x <= display.bounds.x + display.bounds.width;
    const touchingTopEdge = inMonitorX && cursor.y <= display.bounds.y + 4;
    const nearTopEdge = inMonitorX && cursor.y <= display.bounds.y + 14;

    if (hiddenBehindMaximized && touchingTopEdge) {
      if (peekLeaveTimer) {
        clearTimeout(peekLeaveTimer);
        peekLeaveTimer = null;
      }
      hiddenBehindMaximized = false;
      peekingFromTopEdge = true;
      restoreSuspendedTop();
      return;
    }

    if (peekingFromTopEdge) {
      if (nearTopEdge || notchHoverActive) {
        if (peekLeaveTimer) {
          clearTimeout(peekLeaveTimer);
          peekLeaveTimer = null;
        }
      } else if (!peekLeaveTimer) {
        const delay = Math.max(250, settings.triggers.hoverCloseDelayMs ?? 360) + 120;
        peekLeaveTimer = setTimeout(() => {
          peekLeaveTimer = null;
          if (!notchHoverActive && maximizedActive && store.get().triggers.hideBehindMaximized) {
            peekingFromTopEdge = false;
            hiddenBehindMaximized = true;
            hideBehindWindow();
          }
        }, delay);
      }
    }
  };
  topEdgeTimer = setInterval(pollTopEdgePeek, 100);

  // Smooth global eye-tracking gaze stream (~22 fps, only emits when cursor moves & VISIO is visible)
  const pollEyeGaze = () => {
    if (!notchWindow || notchWindow.isDestroyed() || !notchWindow.isVisible()) return;
    const cursor = screen.getCursorScreenPoint();
    if (Math.abs(cursor.x - lastCursorX) < 3 && Math.abs(cursor.y - lastCursorY) < 3) {
      return;
    }
    lastCursorX = cursor.x;
    lastCursorY = cursor.y;

    const bounds = notchWindow.getBounds();
    const centerX = bounds.x + bounds.width / 2;
    const centerY = bounds.y + 24;
    const gx = Math.tanh((cursor.x - centerX) / 420);
    const gy = Math.tanh((cursor.y - centerY) / 300);

    notchWindow.webContents.send('event:eye-gaze', {
      x: Math.round(gx * 100) / 100,
      y: Math.round(gy * 100) / 100,
    });
  };
  eyeGazeTimer = setInterval(pollEyeGaze, 45);
}

function restartSystemTimer(): void {
  if (systemTimer) clearInterval(systemTimer);
  systemTimer = setInterval(async () => {
    const info = await bridge.getSystemInfo();
    if (info) {
      currentSystem = info;
      broadcast('event:system', info);
    }
  }, Math.max(1500, store.get().system.pollIntervalMs));
}

function registerIpcHandlers(): void {
  ipcMain.on('notch:set-ignore-mouse', (_event, ignore: boolean) => {
    notchHoverActive = !ignore;
    if (notchWindow && !notchWindow.isDestroyed()) {
      notchWindow.setIgnoreMouseEvents(ignore, { forward: true });
    }
  });

  ipcMain.on('app:open-settings', () => openSettingsWindow());
  ipcMain.on('app:close-settings', () => settingsWindow?.close());
  ipcMain.on('app:open-external', (_event, url: string) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
  });
  ipcMain.on('app:open-battery-settings', () => {
    void shell.openExternal('ms-settings:batterysaver').catch(() => {
      void shell.openExternal('ms-settings:powersleep');
    });
  });
  ipcMain.on('app:open-wifi-settings', () => {
    void shell.openExternal('ms-settings:network-wifi');
  });
  ipcMain.on('app:open-bluetooth-settings', () => {
    void shell.openExternal('ms-settings:bluetooth');
  });
  ipcMain.handle('connectivity:toggle-wifi', async () => {
    const ok = await bridge.toggleWifi();
    const info = await bridge.getSystemInfo();
    if (info) {
      currentSystem = info;
      broadcast('event:system', info);
    }
    if (!ok) {
      void shell.openExternal('ms-settings:network-wifi');
    }
    return ok;
  });
  ipcMain.handle('connectivity:toggle-bluetooth', async () => {
    const ok = await bridge.toggleBluetooth();
    const info = await bridge.getSystemInfo();
    if (info) {
      currentSystem = info;
      broadcast('event:system', info);
    }
    if (!ok) {
      void shell.openExternal('ms-settings:bluetooth');
    }
    return ok;
  });
  ipcMain.on('app:quit', () => app.quit());

  ipcMain.handle('system:set-startup', (_event, enabled: boolean) => {
    try {
      app.setLoginItemSettings({
        openAtLogin: enabled,
        path: process.execPath,
      });
    } catch {
      // Ignore if restricted by OS policy
    }
    const cur = store.get();
    const updated = store.update({
      system: {
        ...cur.system,
        launchAtStartup: enabled,
        startupPromptAnswered: true,
      },
    });
    broadcast('event:settings', updated);
    return updated;
  });

  ipcMain.handle('weather:set-permission', async (_event, status: 'granted' | 'denied') => {
    const cur = store.get();
    const updated = store.update({
      system: {
        ...cur.system,
        locationPermission: status,
      },
    });
    if (status === 'granted') {
      await fetchLiveWeather(true);
    } else {
      currentWeather = null;
    }
    broadcast('event:settings', updated);
    return updated;
  });

  ipcMain.handle('weather:get', async (_event, force = false) => {
    return fetchLiveWeather(force);
  });

  ipcMain.handle('settings:get', () => store.get());
  ipcMain.handle('settings:update', (_event, partial: Partial<VisioSettings>) => {
    const prevPoll = store.get().system.pollIntervalMs;
    const prevShortcut = store.get().triggers.shortcut;
    const updated = store.update(partial);
    positionNotchWindow();
    if (updated.triggers.shortcut !== prevShortcut) {
      registerGlobalShortcut();
    }
    if (updated.system.pollIntervalMs !== prevPoll) {
      restartSystemTimer();
    }
    rebuildTrayMenu();
    broadcast('event:settings', updated);
    return updated;
  });

  ipcMain.handle('settings:reset', () => {
    const reset = store.reset();
    positionNotchWindow();
    registerGlobalShortcut();
    restartSystemTimer();
    rebuildTrayMenu();
    broadcast('event:settings', reset);
    return reset;
  });

  ipcMain.handle('monitors:get', (): MonitorInfo[] => {
    const primaryId = screen.getPrimaryDisplay().id;
    return screen.getAllDisplays().map((d, idx) => ({
      id: String(d.id),
      label: `Pantalla ${idx + 1}${d.id === primaryId ? ' (Principal)' : ''} · ${d.bounds.width}×${d.bounds.height}`,
      isPrimary: d.id === primaryId,
      width: d.bounds.width,
      height: d.bounds.height,
    }));
  });

  ipcMain.handle('media:get', () => currentMedia);
  ipcMain.handle('media:action', async (_event, action, value) => {
    const ok = await bridge.mediaAction(action, value);
    const updated = await bridge.getMediaStatus();
    if (updated) {
      currentMedia = updated;
      broadcast('event:media', currentMedia);
    }
    return ok;
  });

  ipcMain.handle('system:get', () => currentSystem);

  ipcMain.handle('notifications:get', () => ({
    items: notifications,
    accessStatus: notifAccessStatus,
  }));

  ipcMain.handle('notifications:mark-read', () => {
    notifications = notifications.map((n) => ({ ...n, read: true }));
    broadcast('event:notifications', { items: notifications, accessStatus: notifAccessStatus });
    return notifications;
  });

  ipcMain.handle('notifications:clear', () => {
    notifications = [];
    broadcast('event:notifications', { items: notifications, accessStatus: notifAccessStatus });
    return notifications;
  });

  ipcMain.handle('notifications:mute-app', (_event, appName: string) => {
    const cur = store.get();
    const muted = Array.from(new Set([...cur.notifications.mutedApps, appName]));
    const updated = store.update({
      notifications: { ...cur.notifications, mutedApps: muted },
    });
    broadcast('event:settings', updated);
    return updated;
  });

  ipcMain.handle('notifications:unmute-app', (_event, appName: string) => {
    const cur = store.get();
    const muted = cur.notifications.mutedApps.filter((a) => a !== appName);
    const updated = store.update({
      notifications: { ...cur.notifications, mutedApps: muted },
    });
    broadcast('event:settings', updated);
    return updated;
  });

  ipcMain.handle('notifications:open-app', async (_event, appName: string, appUserModelId?: string) => {
    if (!appName && !appUserModelId) return false;
    if (appName.toLowerCase().includes('visio')) {
      openSettingsWindow();
      return true;
    }
    return bridge.focusOrLaunchApp(appName, appUserModelId);
  });

  ipcMain.handle('notifications:test', (_event, priority: NotificationPriority = 'normal') => {
    pushNotification({
      appName: priority === 'important' ? 'Seguridad VISIO' : 'VISIO',
      title: priority === 'important' ? 'Alerta importante de prueba' : 'Notificación inteligente',
      body:
        priority === 'important'
          ? 'Así se muestran las alertas prioritarias en la isla dinámica.'
          : 'Las notificaciones aparecen con animaciones fluidas sin interrumpir tu flujo.',
      category: 'system',
      priority,
    });
  });

  ipcMain.handle('clipboard:get', () => clipboardManager.getItems());
  ipcMain.handle('clipboard:copy', (_event, id: string) => clipboardManager.copyItem(id));
  ipcMain.handle('clipboard:delete', (_event, id: string) => clipboardManager.deleteItem(id));
  ipcMain.handle('clipboard:clear', () => clipboardManager.clear());
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    openSettingsWindow();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.visio.dynamicisland');

    store = new SettingsStore();
    bridge = new WindowsBridge();
    bridge.start();

    clipboardManager = new ClipboardManager(
      () => store.get(),
      bridge,
      (items, newItem, blockedReason) => {
        broadcast('event:clipboard', items);
        const settings = store.get();
        if (blockedReason && settings.clipboard.notifyOnCopy && settings.triggers.autoExpandClipboard) {
          sendBanner({
            kind: 'clipboard',
            title: 'Privacidad protegida',
            subtitle: blockedReason,
            badge: 'Portapapeles',
            durationMs: 2600,
          });
        } else if (newItem && settings.clipboard.notifyOnCopy && settings.triggers.autoExpandClipboard) {
          const kindLabel =
            newItem.type === 'link' ? 'Enlace copiado' : newItem.type === 'image' ? 'Imagen copiada' : 'Texto copiado';
          sendBanner({
            kind: 'clipboard',
            title: kindLabel,
            subtitle: newItem.preview,
            badge: newItem.sourceApp,
            durationMs: 2800,
          });
        }
      }
    );
    clipboardManager.start();

    registerIpcHandlers();

    if (store.get().triggers.showSplash) {
      createSplashWindow();
    }
    createNotchWindow();
    createTray();
    registerGlobalShortcut();
    startPollingLoops();

    // Reposition notch when display configuration changes
    screen.on('display-metrics-changed', () => positionNotchWindow());
    screen.on('display-added', () => positionNotchWindow());
    screen.on('display-removed', () => positionNotchWindow());
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (mediaTimer) clearInterval(mediaTimer);
    if (systemTimer) clearInterval(systemTimer);
    if (notifTimer) clearInterval(notifTimer);
    if (fullscreenTimer) clearInterval(fullscreenTimer);
    if (topEdgeTimer) clearInterval(topEdgeTimer);
    if (eyeGazeTimer) clearInterval(eyeGazeTimer);
    if (peekLeaveTimer) clearTimeout(peekLeaveTimer);
    clipboardManager?.stop();
    bridge?.stop();
  });

  app.on('window-all-closed', () => {
    // Keep running in system tray
  });
}
