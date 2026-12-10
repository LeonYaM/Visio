import { spawn, ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { app } from 'electron';
import { MediaState, SystemInfo } from './types';

interface PendingRequest {
  resolve: (data: any) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

export interface ForegroundAppInfo {
  processName: string;
  windowTitle: string;
  clipboardPrivacyExcluded: boolean;
}

export interface WindowsNotifPollResult {
  accessStatus: string;
  notifications: Array<{
    winId: number;
    appName: string;
    appUserModelId?: string;
    title: string;
    body: string;
    timestamp: number;
  }>;
}

export interface FullscreenStateInfo {
  isFullscreen: boolean;
  isMaximized: boolean;
  processName: string;
  reason: string;
}

export class WindowsBridge {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private ready = false;
  private disposed = false;
  private nextId = 1;
  private pending = new Map<number, PendingRequest>();

  public start(): void {
    if (this.disposed || this.proc) return;

    const scriptPath = app.isPackaged
      ? path.join(process.resourcesPath, 'app.asar.unpacked', 'native', 'visio-win-bridge.ps1')
      : path.join(app.getAppPath(), 'native', 'visio-win-bridge.ps1');

    const fallbackScriptPath = path.join(app.getAppPath(), 'native', 'visio-win-bridge.ps1');
    const resolvedScript = require('node:fs').existsSync(scriptPath) ? scriptPath : fallbackScriptPath;

    this.proc = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-WindowStyle',
        'Hidden',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        resolvedScript,
      ],
      {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      }
    );

    const rl = readline.createInterface({ input: this.proc.stdout });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) return;
      try {
        const msg = JSON.parse(trimmed);
        if (msg.type === 'ready') {
          this.ready = true;
          return;
        }
        if (typeof msg.id === 'number' && this.pending.has(msg.id)) {
          const req = this.pending.get(msg.id)!;
          this.pending.delete(msg.id);
          clearTimeout(req.timer);
          if (msg.ok) {
            req.resolve(msg.data);
          } else {
            req.reject(new Error(msg.error || 'Bridge error'));
          }
        }
      } catch {
        // Ignore malformed stdout lines
      }
    });

    this.proc.on('exit', () => {
      this.ready = false;
      this.proc = null;
      for (const [, req] of this.pending) {
        clearTimeout(req.timer);
        req.reject(new Error('Windows bridge exited'));
      }
      this.pending.clear();

      if (!this.disposed) {
        setTimeout(() => this.start(), 2500);
      }
    });
  }

  public stop(): void {
    this.disposed = true;
    if (this.proc) {
      try {
        this.proc.kill();
      } catch {
        // ignore
      }
      this.proc = null;
    }
  }

  private request<T>(cmd: string, extra: Record<string, any> = {}, timeoutMs = 4500): Promise<T | null> {
    if (!this.proc || !this.ready || this.proc.stdin.destroyed) {
      return Promise.resolve(null);
    }

    const id = this.nextId++;
    return new Promise<T | null>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve(null);
      }, timeoutMs);

      this.pending.set(id, {
        resolve: (data) => resolve(data as T),
        reject: () => resolve(null),
        timer,
      });

      try {
        this.proc!.stdin.write(JSON.stringify({ id, cmd, ...extra }) + '\n', 'utf-8');
      } catch {
        clearTimeout(timer);
        this.pending.delete(id);
        resolve(null);
      }
    });
  }

  public async getMediaStatus(): Promise<MediaState | null> {
    return this.request<MediaState>('media_status');
  }

  public async mediaAction(action: 'play_pause' | 'next' | 'previous' | 'set_volume' | 'toggle_mute' | 'seek', value?: number): Promise<boolean> {
    const res = await this.request<{ ok: boolean }>('media_action', { action, value });
    return Boolean(res?.ok);
  }

  public async getSystemInfo(): Promise<SystemInfo | null> {
    return this.request<SystemInfo>('system_info', {}, 6000);
  }

  public async pollWindowsNotifications(): Promise<WindowsNotifPollResult | null> {
    return this.request<WindowsNotifPollResult>('notifications_poll', {}, 5000);
  }

  public async getForegroundApp(): Promise<ForegroundAppInfo | null> {
    return this.request<ForegroundAppInfo>('foreground_app', {}, 2000);
  }

  public async getFullscreenState(): Promise<FullscreenStateInfo | null> {
    return this.request<FullscreenStateInfo>('fullscreen_state', {}, 1500);
  }

  public async configureOverlayWindow(hwnd: number): Promise<boolean> {
    const res = await this.request<{ ok: boolean }>('configure_overlay', { hwnd }, 2500);
    return Boolean(res?.ok);
  }

  public async toggleWifi(): Promise<boolean> {
    const res = await this.request<{ ok: boolean }>('toggle_wifi', {}, 3000);
    return Boolean(res?.ok);
  }

  public async toggleBluetooth(): Promise<boolean> {
    const res = await this.request<{ ok: boolean }>('toggle_bluetooth', {}, 3000);
    return Boolean(res?.ok);
  }

  public async focusOrLaunchApp(appName: string, appUserModelId?: string): Promise<boolean> {
    const res = await this.request<{ ok: boolean }>('focus_app', { appName, appUserModelId: appUserModelId || '' }, 4000);
    return Boolean(res?.ok);
  }
}
