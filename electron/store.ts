import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { VisioSettings } from './types';

export const DEFAULT_SETTINGS: VisioSettings = {
  appearance: {
    compactWidth: 164,
    compactHeight: 36,
    expandedWidth: 400,
    panelWidth: 540,
    topOffset: 10,
    horizontalAlign: 'center',
    horizontalOffset: 0,
    opacity: 0.94,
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
    maxItems: 40,
    notifyOnCopy: true,
    protectSensitive: true,
    excludedApps: [
      'keepass',
      'keepassxc',
      '1password',
      'bitwarden',
      'lastpass',
      'dashlane',
      'enpass',
      'credentialuibroker',
    ],
  },
  system: {
    pollIntervalMs: 3000,
    lowBatteryAlertPercent: 20,
    launchAtStartup: false,
    startupPromptAnswered: false,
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
    const srcVal = (source as any)[key];
    const tgtVal = result[key];
    if (
      srcVal &&
      typeof srcVal === 'object' &&
      !Array.isArray(srcVal) &&
      tgtVal &&
      typeof tgtVal === 'object' &&
      !Array.isArray(tgtVal)
    ) {
      result[key] = deepMerge(tgtVal, srcVal);
    } else if (srcVal !== undefined) {
      result[key] = srcVal;
    }
  }
  return result as T;
}

export class SettingsStore {
  private filePath: string;
  private settings: VisioSettings;

  constructor() {
    const userData = app.getPath('userData');
    fs.mkdirSync(userData, { recursive: true });
    this.filePath = path.join(userData, 'visio-settings.json');
    this.settings = this.load();
  }

  private load(): VisioSettings {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        return deepMerge(DEFAULT_SETTINGS, parsed);
      }
    } catch {
      // Fallback to defaults if corrupted
    }
    return structuredClone(DEFAULT_SETTINGS);
  }

  public get(): VisioSettings {
    return this.settings;
  }

  public update(partial: Partial<VisioSettings>): VisioSettings {
    this.settings = deepMerge(this.settings, partial);
    this.save();
    return this.settings;
  }

  public reset(): VisioSettings {
    this.settings = structuredClone(DEFAULT_SETTINGS);
    this.save();
    return this.settings;
  }

  private save(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.settings, null, 2), 'utf-8');
    } catch {
      // Ignore disk write errors
    }
  }
}
