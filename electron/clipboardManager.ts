import crypto from 'node:crypto';
import { clipboard, nativeImage } from 'electron';
import { ClipboardItem, ClipboardItemType, VisioSettings } from './types';
import { WindowsBridge } from './winBridge';

const URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
const SENSITIVE_PATTERNS = [
  /^(?:sk|pk)_(?:live|test)_[a-zA-Z0-9]{16,}$/, // Stripe-like keys
  /^gh[pousr]_[a-zA-Z0-9]{20,}$/, // GitHub tokens
  /^AIza[0-9A-Za-z\-_]{35}$/, // Google API keys
  /^eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}$/, // JWT
  /^(?:\d[ -]*?){13,19}$/, // Credit card numbers
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

function looksLikePassword(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 8 || trimmed.length > 64 || /\s/.test(trimmed)) {
    return false;
  }
  if (URL_REGEX.test(trimmed)) return false;
  let classes = 0;
  if (/[a-z]/.test(trimmed)) classes++;
  if (/[A-Z]/.test(trimmed)) classes++;
  if (/\d/.test(trimmed)) classes++;
  if (/[^a-zA-Z0-9]/.test(trimmed)) classes++;
  // High-entropy password heuristic: all 4 character classes and no path separators
  if (classes >= 4 && !trimmed.includes('\\') && !trimmed.includes('/')) {
    return true;
  }
  return false;
}

export class ClipboardManager {
  private items: ClipboardItem[] = [];
  private lastHash = '';
  private timer: NodeJS.Timeout | null = null;
  private ignoreNext = false;

  constructor(
    private getSettings: () => VisioSettings,
    private bridge: WindowsBridge,
    private onItemsChanged: (items: ClipboardItem[], newItem?: ClipboardItem, blockedReason?: string) => void
  ) {}

  public start(): void {
    this.seedCurrentHash();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      void this.checkClipboard();
    }, 750);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public getItems(): ClipboardItem[] {
    return this.items;
  }

  public copyItem(id: string): boolean {
    const item = this.items.find((i) => i.id === id);
    if (!item) return false;
    this.ignoreNext = true;
    if (item.type === 'image') {
      const img = nativeImage.createFromDataURL(item.content);
      clipboard.writeImage(img);
    } else {
      clipboard.writeText(item.content);
    }
    this.seedCurrentHash();
    return true;
  }

  public deleteItem(id: string): ClipboardItem[] {
    this.items = this.items.filter((i) => i.id !== id);
    this.onItemsChanged(this.items);
    return this.items;
  }

  public clear(): ClipboardItem[] {
    this.items = [];
    this.onItemsChanged(this.items);
    return this.items;
  }

  private seedCurrentHash(): void {
    try {
      const text = clipboard.readText();
      if (text) {
        this.lastHash = this.hash('text:' + text);
        return;
      }
      const img = clipboard.readImage();
      if (!img.isEmpty()) {
        this.lastHash = this.hash('img:' + img.toDataURL().slice(0, 4096));
      }
    } catch {
      // ignore
    }
  }

  private hash(input: string): string {
    return crypto.createHash('sha1').update(input).digest('hex');
  }

  private async checkClipboard(): Promise<void> {
    const settings = this.getSettings();
    if (!settings.clipboard.enabled) return;

    try {
      let type: ClipboardItemType | null = null;
      let content = '';
      let preview = '';
      let currentHash = '';

      const text = clipboard.readText();
      if (text && text.trim().length > 0) {
        currentHash = this.hash('text:' + text);
        if (currentHash === this.lastHash) return;
        const trimmed = text.trim();
        type = URL_REGEX.test(trimmed) ? 'link' : 'text';
        content = text;
        preview = trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed;
      } else {
        const img = clipboard.readImage();
        if (!img.isEmpty()) {
          const resized = img.getSize().width > 480 ? img.resize({ width: 480 }) : img;
          const dataUrl = resized.toDataURL();
          currentHash = this.hash('img:' + dataUrl.slice(0, 4096));
          if (currentHash === this.lastHash) return;
          type = 'image';
          content = dataUrl;
          const size = img.getSize();
          preview = `Imagen (${size.width}×${size.height} px)`;
        }
      }

      if (!type || !currentHash) return;
      this.lastHash = currentHash;

      if (this.ignoreNext) {
        this.ignoreNext = false;
        return;
      }

      // Privacy & exclusion checks
      const fg = await this.bridge.getForegroundApp();
      const sourceApp = fg?.processName || 'Windows';

      if (fg?.clipboardPrivacyExcluded) {
        this.onItemsChanged(this.items, undefined, 'Contenido privado omitido');
        return;
      }

      const lowerProc = sourceApp.toLowerCase();
      const excluded = settings.clipboard.excludedApps.some(
        (appName) => appName.trim() && lowerProc.includes(appName.trim().toLowerCase())
      );
      if (excluded) {
        this.onItemsChanged(this.items, undefined, `App protegida (${sourceApp})`);
        return;
      }

      if (settings.clipboard.protectSensitive && type === 'text') {
        const isSensitive =
          SENSITIVE_PATTERNS.some((rx) => rx.test(content.trim())) ||
          looksLikePassword(content);
        if (isSensitive) {
          this.onItemsChanged(this.items, undefined, 'Dato sensible protegido');
          return;
        }
      }

      const newItem: ClipboardItem = {
        id: crypto.randomUUID(),
        type,
        content,
        preview,
        sourceApp,
        timestamp: Date.now(),
      };

      if (settings.clipboard.historyEnabled) {
        // Deduplicate existing identical text/link
        this.items = [
          newItem,
          ...this.items.filter((i) => !(i.type === newItem.type && i.content === newItem.content)),
        ].slice(0, settings.clipboard.maxItems);
      }

      this.onItemsChanged(this.items, newItem);
    } catch {
      // Clipboard may be locked temporarily by another app
    }
  }
}
