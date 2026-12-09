import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  ClipboardCopy,
  Disc3,
  Home,
  Layers,
  Move,
  Palette,
  Power,
  Settings,
  ShieldAlert,
  Smartphone,
  Tablet,
  Tv,
  X,
} from 'lucide-react';
import {
  AndroidDeviceType,
  AndroidOverlayConfig,
  detectAndroidDeviceType,
  getAndroidOverlayConfig,
} from '../android/androidBridge';
import { ClipboardModule } from '../components/ClipboardModule';
import { EqualizerBars } from '../components/EqualizerBars';
import { HomeModule } from '../components/HomeModule';
import { MediaModule } from '../components/MediaModule';
import { NotificationsModule } from '../components/NotificationsModule';
import { PersonalizationModule } from '../components/PersonalizationModule';
import { SystemModule } from '../components/SystemModule';
import { VisioEyesLogo } from '../components/VisioEyesLogo';
import {
  ClipboardItem,
  DockItemId,
  EphemeralBanner,
  MediaState,
  SystemInfo,
  VisioNotification,
  VisioSettings,
  WeatherInfo,
} from '../types';

type MobileTabId = DockItemId | 'settings';

export const MobileTvView: React.FC = () => {
  const isFloatingPopup =
    typeof window !== 'undefined' &&
    (Boolean(window.VisioAndroid?.isFloatingPanelMode?.()) ||
      new URLSearchParams(window.location.search).get('floating') === '1');
  const [deviceType, setDeviceType] = useState<AndroidDeviceType>(() => detectAndroidDeviceType());
  const [settings, setSettings] = useState<VisioSettings | null>(null);
  const [activeTab, setActiveTab] = useState<MobileTabId>('home');
  const [overlayCfg, setOverlayCfg] = useState<AndroidOverlayConfig>(() => getAndroidOverlayConfig());
  const [notchOpen, setNotchOpen] = useState(true);
  const [media, setMedia] = useState<MediaState | null>(null);
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [notifications, setNotifications] = useState<VisioNotification[]>([]);
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>([]);
  const [banner, setBanner] = useState<EphemeralBanner | null>(null);
  const [notifPulse, setNotifPulse] = useState<'none' | 'normal' | 'important'>('none');
  const [eyeGaze, setEyeGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  );

  const pulseTimerRef = useRef<number | null>(null);

  const stopPulse = useCallback(() => {
    setNotifPulse('none');
    if (pulseTimerRef.current) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (notchOpen) stopPulse();
  }, [notchOpen, stopPulse]);

  useEffect(() => {
    const onResize = () => setDeviceType(detectAndroidDeviceType());
    const onFocus = () => setOverlayCfg(getAndroidOverlayConfig());
    window.addEventListener('resize', onResize);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 10000);
    return () => clearInterval(t);
  }, []);

  const loadWeather = useCallback(async (force = false) => {
    setWeatherLoading(true);
    try {
      const w = await window.visioAPI.getWeather(force);
      if (w) setWeather(w);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const handleGrantLocation = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const updated = await window.visioAPI.setLocationPermission('granted');
      setSettings(updated);
      const w = await window.visioAPI.getWeather(true);
      if (w) setWeather(w);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    void window.visioAPI.getSettings().then((s) => {
      setSettings(s);
      if (s.system.locationPermission === 'granted') void loadWeather(false);
    });
    void window.visioAPI.getMediaState().then(setMedia);
    void window.visioAPI.getSystemInfo().then(setSystem);
    void window.visioAPI.getNotifications().then((r) => setNotifications(r.items));
    void window.visioAPI.getClipboardItems().then(setClipboardItems);

    const unsubs = [
      window.visioAPI.onSettingsUpdated(setSettings),
      window.visioAPI.onMediaUpdated(setMedia),
      window.visioAPI.onSystemUpdated(setSystem),
      window.visioAPI.onNotificationsUpdated((r) => setNotifications(r.items)),
      window.visioAPI.onClipboardUpdated(setClipboardItems),
      window.visioAPI.onBannerEvent((b) => {
        setBanner(b);
        if (!notchOpen && b.kind === 'notification') {
          setNotifPulse(b.priority === 'important' ? 'important' : 'normal');
          if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
          pulseTimerRef.current = window.setTimeout(stopPulse, Math.max(2600, b.durationMs));
        }
        window.setTimeout(() => setBanner(null), b.durationMs);
      }),
    ];

    return () => {
      unsubs.forEach((u) => u());
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, [loadWeather, notchOpen, stopPulse]);

  // Eyes follow pointer/touch smoothly across the screen
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const gx = Math.tanh((e.clientX - window.innerWidth / 2) / (window.innerWidth * 0.35));
    const gy = Math.tanh((e.clientY - 56) / (window.innerHeight * 0.35));
    setEyeGaze({ x: gx, y: gy });
  };

  if (!settings || !media) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#090A0D] text-white">
        <VisioEyesLogo size="lg" animated />
      </div>
    );
  }

  const theme = settings.personalization.theme;
  const eyeStyle = settings.personalization.eyeStyle;
  const dockConfig = settings.personalization.dockItems;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const isTV = deviceType === 'tv';
  const isTablet = deviceType === 'tablet';
  const isPhone = deviceType === 'phone';

  const patchSettings = (partial: Partial<VisioSettings>) => {
    void window.visioAPI.updateSettings(partial).then(setSettings);
  };

  const updateOverlayPos = (next: Partial<AndroidOverlayConfig>) => {
    const merged = { ...overlayCfg, ...next };
    setOverlayCfg(merged);
    window.VisioAndroid?.setOverlayPosition?.(
      merged.xPct,
      merged.yPct,
      merged.widthDp,
      merged.heightDp
    );
  };

  const toggleFloatingNotch = (enabled: boolean) => {
    window.VisioAndroid?.setOverlayEnabled?.(enabled);
    setOverlayCfg((cur) => ({
      ...cur,
      notchEnabled: enabled,
      canDrawOverlays: window.VisioAndroid?.canDrawOverlays?.() ?? cur.canDrawOverlays,
    }));
  };

  const toggleAndroidStartup = (enabled: boolean) => {
    window.VisioAndroid?.setAutoStart?.(enabled);
    setOverlayCfg((cur) => ({ ...cur, autoStart: enabled }));
  };

  const toggleReplaceStatusBar = (enabled: boolean) => {
    window.VisioAndroid?.setReplaceStatusBar?.(enabled);
    setOverlayCfg((cur) => ({ ...cur, replaceStatusBar: enabled }));
  };

  const dockButtons: Array<{
    id: MobileTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    ...(
      [
        { id: 'home', label: 'Inicio', icon: Home },
        { id: 'media', label: 'Multimedia', icon: Disc3 },
        { id: 'system', label: 'Sistema', icon: Activity },
        { id: 'notifications', label: 'Alertas', icon: Bell, badge: unreadCount },
        { id: 'clipboard', label: 'Portapapeles', icon: ClipboardCopy },
        { id: 'personalization', label: 'Personalizar', icon: Palette },
      ] as Array<{ id: DockItemId; label: string; icon: React.FC<{ className?: string }>; badge?: number }>
    ).filter((b) => dockConfig[b.id]),
    { id: 'settings', label: 'Configuración', icon: Settings },
  ];

  const pulseClass =
    notifPulse === 'important'
      ? 'visio-notif-pulse-important'
      : notifPulse === 'normal'
        ? 'visio-notif-pulse'
        : '';

  return (
    <div
      onPointerMove={handlePointerMove}
      style={{ backgroundColor: theme.layerColor, color: theme.textColor }}
      className="flex h-full w-full flex-col justify-between overflow-hidden"
    >
      {/* Top Interactive Dynamic Island Notch (or compact floating header when inside floating popup) */}
      {isFloatingPopup ? (
        <header className="flex w-full items-center justify-between border-b border-white/10 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <VisioEyesLogo eyeStyle={eyeStyle} heightPx={24} animated gaze={eyeGaze} />
            <span className="text-xs font-bold tracking-[0.18em]">VISIO</span>
            <span className="text-[11px] tabular-nums opacity-55">{clock}</span>
          </div>
          <button
            type="button"
            onClick={() => window.VisioAndroid?.closeFloatingPanel?.()}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
            title="Cerrar ventana flotante"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
      ) : (
        <header
          className={`flex w-full flex-col items-center ${
            isTV ? 'px-12 pt-8 pb-4' : isTablet ? 'px-8 pt-6 pb-3' : 'px-4 pt-5 pb-2'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              stopPulse();
              setNotchOpen((v) => !v);
            }}
            style={{ backgroundColor: theme.cardColor }}
            className={`visio-spring relative flex items-center justify-between gap-4 overflow-hidden rounded-full border border-white/15 px-5 shadow-[0_14px_38px_rgba(0,0,0,0.65)] outline-none focus-visible:ring-2 focus-visible:ring-[#35D6C5] ${pulseClass} ${
              isTV ? 'h-16 min-w-[340px]' : isTablet ? 'h-13 min-w-[260px]' : 'h-12 min-w-[220px]'
            }`}
          >
            {notifPulse !== 'none' && (
              <div className="visio-notif-prism-bar pointer-events-none absolute inset-x-0 top-0 h-[3px]" />
            )}

            <div className="flex items-center gap-2 text-xs opacity-70">
              {isTV ? (
                <Tv className="h-4 w-4" style={{ color: theme.accentColor }} />
              ) : isTablet ? (
                <Tablet className="h-4 w-4" style={{ color: theme.accentColor }} />
              ) : (
                <Smartphone className="h-4 w-4" style={{ color: theme.accentColor }} />
              )}
              <span className="font-semibold tracking-wider">VISIO</span>
            </div>

            <VisioEyesLogo
              eyeStyle={eyeStyle}
              heightPx={isTV ? 48 : isTablet ? 38 : 34}
              animated
              gaze={eyeGaze}
            />

            <div className="flex items-center gap-2">
              {media.isPlaying ? (
                <EqualizerBars active compact />
              ) : (
                <span className="text-xs font-semibold tabular-nums opacity-75">{clock}</span>
              )}
            </div>
          </button>

          {/* Ephemeral banner when collapsed */}
          {!notchOpen && banner && (
            <div
              onClick={() => {
                stopPulse();
                setNotchOpen(true);
                if (banner.kind === 'notification') setActiveTab('notifications');
              }}
              style={{ backgroundColor: theme.cardColor }}
              className="mt-3 flex max-w-md cursor-pointer items-center gap-3 rounded-2xl border border-white/15 px-4 py-2.5 shadow-xl visio-fade-up"
            >
              <Bell className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{banner.title}</p>
                <p className="truncate text-[11px] opacity-65">{banner.subtitle}</p>
              </div>
            </div>
          )}
        </header>
      )}

      {/* Main Responsive Content */}
      <main
        className={`visio-scroll mx-auto flex-1 w-full overflow-y-auto ${
          isTV
            ? 'max-w-5xl px-12 py-4'
            : isTablet
              ? 'max-w-3xl px-8 py-3'
              : 'max-w-lg px-4 py-2'
        }`}
      >
        {notchOpen ? (
          <div
            style={{ backgroundColor: `${theme.cardColor}AA` }}
            className={`rounded-3xl border border-white/10 backdrop-blur-xl ${
              isTV ? 'p-6' : isTablet ? 'p-5' : 'p-4'
            }`}
          >
            {activeTab === 'home' && (
              <div className={isPhone ? '[&_.grid-cols-3]:grid-cols-1 [&_.grid-cols-12]:grid-cols-1 [&_.col-span-4]:col-span-1' : ''}>
                <HomeModule
                  system={system}
                  media={media}
                  settings={settings}
                  weather={weather}
                  weatherLoading={weatherLoading}
                  onRefreshWeather={() => void loadWeather(true)}
                  onGrantLocation={() => void handleGrantLocation()}
                />
              </div>
            )}
            {activeTab === 'media' && <MediaModule media={media} />}
            {activeTab === 'system' && (
              <div className={isPhone ? '[&_.grid-cols-3]:grid-cols-2' : ''}>
                <SystemModule system={system} />
              </div>
            )}
            {activeTab === 'notifications' && (
              <NotificationsModule items={notifications} accessStatus="Allowed" />
            )}
            {activeTab === 'clipboard' && (
              <ClipboardModule items={clipboardItems} settings={settings} />
            )}
            {activeTab === 'personalization' && (
              <div className={isPhone ? '[&_.grid-cols-5]:grid-cols-2 [&_.grid-cols-4]:grid-cols-2' : ''}>
                <PersonalizationModule settings={settings} onUpdate={patchSettings} />
              </div>
            )}
            {activeTab === 'settings' && (
              <div className="space-y-4 visio-fade-up">
                <div>
                  <h2 className="text-base font-semibold">Configuración de Barra Superior y Notch · v1.5.0</h2>
                  <p className="mt-0.5 text-xs opacity-60">
                    Compatible con Android 13, 14, 15 y 16 (y Android TV). Reemplaza la barra superior con batería, cobertura, reloj y notificaciones, o usa el Notch flotante en cualquier parte del escritorio.
                  </p>
                </div>

                {/* Permission banner if overlay permission not yet granted */}
                {!overlayCfg.canDrawOverlays && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: `${theme.accentColor}1E`,
                      borderColor: `${theme.accentColor}66`,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert className="h-5 w-5 shrink-0" style={{ color: theme.accentColor }} />
                      <div>
                        <p className="text-xs font-semibold">Permiso de superposición requerido</p>
                        <p className="text-[11px] opacity-70">
                          Concede &quot;Mostrar sobre otras aplicaciones&quot; para mantener VISIO flotando.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.VisioAndroid?.requestOverlayPermission?.()}
                      style={{ backgroundColor: theme.accentColor }}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#090A0D]"
                    >
                      Conceder permiso
                    </button>
                  </div>
                )}

                {/* Notification Listener permission banner */}
                {!overlayCfg.hasNotificationAccess && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
                    style={{
                      backgroundColor: `${theme.accentColor}14`,
                      borderColor: `${theme.accentColor}50`,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <Bell className="h-5 w-5 shrink-0" style={{ color: theme.accentColor }} />
                      <div>
                        <p className="text-xs font-semibold">Acceso a notificaciones del sistema</p>
                        <p className="text-[11px] opacity-70">
                          Activa VISIO para mostrar tus notificaciones reales en la barra superior y en Alertas.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => window.VisioAndroid?.openAppDetailsSettings?.()}
                        className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-medium"
                        title="En Android 13-16 activa primero 'Permitir ajustes restringidos' en Info de la app"
                      >
                        Ajustes restringidos
                      </button>
                      <button
                        type="button"
                        onClick={() => window.VisioAndroid?.requestNotificationAccess?.()}
                        style={{ backgroundColor: theme.accentColor }}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#090A0D]"
                      >
                        Permitir notificaciones
                      </button>
                    </div>
                  </div>
                )}

                {/* Toggles: Notch Flotante + Reemplazar Barra Superior + Inicio con Android */}
                <div className="space-y-2.5">
                  <div
                    style={{ backgroundColor: theme.cardColor }}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Layers className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
                      <div>
                        <p className="text-xs font-semibold">Activar Notch flotante</p>
                        <p className="text-[11px] opacity-60">
                          Permanece flotando sobre el escritorio y otras apps al cerrar esta ventana.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFloatingNotch(!overlayCfg.notchEnabled)}
                      className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                      style={{
                        backgroundColor: overlayCfg.notchEnabled ? theme.accentColor : '#292D35',
                      }}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          overlayCfg.notchEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    style={{ backgroundColor: theme.cardColor }}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
                      <div>
                        <p className="text-xs font-semibold">Reemplazar barra superior del sistema</p>
                        <p className="text-[11px] opacity-60">
                          Cubre la barra superior con reloj, notificaciones, cobertura, Wi-Fi, Bluetooth, batería y ojos VISIO (Android 14+).
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleReplaceStatusBar(!overlayCfg.replaceStatusBar)}
                      className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                      style={{
                        backgroundColor: overlayCfg.replaceStatusBar ? theme.accentColor : '#292D35',
                      }}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          overlayCfg.replaceStatusBar ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    style={{ backgroundColor: theme.cardColor }}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Power className="h-4 w-4 shrink-0" style={{ color: theme.accentColor }} />
                      <div>
                        <p className="text-xs font-semibold">Iniciar con el sistema operativo</p>
                        <p className="text-[11px] opacity-60">
                          Inicia la cápsula flotante VISIO automáticamente al encender Android / Android TV.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleAndroidStartup(!overlayCfg.autoStart)}
                      className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                      style={{
                        backgroundColor: overlayCfg.autoStart ? theme.accentColor : '#292D35',
                      }}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          overlayCfg.autoStart ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Position anywhere on the desktop */}
                <div
                  style={{ backgroundColor: theme.cardColor }}
                  className="space-y-3 rounded-2xl border border-white/10 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <Move className="h-4 w-4" style={{ color: theme.accentColor }} />
                    <p className="text-xs font-semibold">Ubicación en cualquier parte del escritorio</p>
                  </div>
                  <p className="text-[11px] opacity-60">
                    Elige una posición rápida, ajusta con precisión X/Y o arrastra directamente el Notch flotante con tu dedo.
                  </p>

                  {/* 6 Quick Presets */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { label: 'Arriba Izq.', x: 4, y: 2 },
                      { label: 'Arriba Centro', x: 50, y: 2 },
                      { label: 'Arriba Der.', x: 96, y: 2 },
                      { label: 'Abajo Izq.', x: 4, y: 94 },
                      { label: 'Centro', x: 50, y: 50 },
                      { label: 'Abajo Der.', x: 96, y: 94 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => updateOverlayPos({ xPct: p.x, yPct: p.y })}
                        className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-medium transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-[#35D6C5]"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Fine X / Y / Width / Height Sliders */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="opacity-75">Posición X</span>
                        <span className="font-semibold tabular-nums">{overlayCfg.xPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={overlayCfg.xPct}
                        onChange={(e) => updateOverlayPos({ xPct: Number(e.target.value) })}
                        className="visio-range w-full"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="opacity-75">Posición Y</span>
                        <span className="font-semibold tabular-nums">{overlayCfg.yPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={overlayCfg.yPct}
                        onChange={(e) => updateOverlayPos({ yPct: Number(e.target.value) })}
                        className="visio-range w-full"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="opacity-75">Anchura</span>
                        <span className="font-semibold tabular-nums">{overlayCfg.widthDp} dp</span>
                      </div>
                      <input
                        type="range"
                        min={120}
                        max={280}
                        step={4}
                        value={overlayCfg.widthDp}
                        onChange={(e) => updateOverlayPos({ widthDp: Number(e.target.value) })}
                        className="visio-range w-full"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="opacity-75">Altura</span>
                        <span className="font-semibold tabular-nums">{overlayCfg.heightDp} dp</span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={64}
                        step={2}
                        value={overlayCfg.heightDp}
                        onChange={(e) => updateOverlayPos({ heightDp: Number(e.target.value) })}
                        className="visio-range w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Minimize settings window leaving Notch floating */}
                <button
                  type="button"
                  onClick={() => {
                    if (overlayCfg.notchEnabled) {
                      window.VisioAndroid?.setOverlayEnabled?.(true);
                    }
                    window.VisioAndroid?.minimizeToFloating?.();
                  }}
                  style={{ backgroundColor: theme.accentColor }}
                  className="w-full rounded-2xl py-2.5 text-xs font-semibold text-[#090A0D] shadow-lg transition hover:brightness-110"
                >
                  Minimizar ventana y dejar VISIO flotando
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center opacity-55">
            <p className={isTV ? 'text-base' : 'text-xs'}>
              {isTV
                ? 'Presiona OK en el Notch superior para abrir VISIO'
                : 'Toca la cápsula superior de VISIO para expandir'}
            </p>
          </div>
        )}
      </main>

      {/* Bottom Horizontal Pill Dock (Touch & Android TV D-Pad Friendly) */}
      <footer
        className={`flex w-full justify-center ${
          isTV ? 'px-12 pb-8 pt-4' : isTablet ? 'px-6 pb-6 pt-3' : 'px-3 pb-5 pt-2'
        }`}
      >
        <nav
          style={{ backgroundColor: theme.cardColor }}
          className={`inline-flex items-center gap-1.5 rounded-full border border-white/12 shadow-2xl ${
            isTV ? 'px-4 py-2.5' : 'px-2.5 py-2'
          }`}
        >
          {dockButtons.map((btn) => {
            const Icon = btn.icon;
            const active = activeTab === btn.id && notchOpen;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  stopPulse();
                  setNotchOpen(true);
                  setActiveTab(btn.id);
                }}
                title={btn.label}
                style={
                  active
                    ? { backgroundColor: theme.textColor, color: theme.layerColor }
                    : undefined
                }
                className={`relative flex items-center justify-center gap-2 rounded-full outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#35D6C5] ${
                  isTV
                    ? 'h-12 px-4 text-sm font-medium'
                    : isTablet
                      ? 'h-11 w-11'
                      : 'h-10 w-10'
                } ${active ? 'scale-105 shadow-md' : 'opacity-65 hover:bg-white/10 hover:opacity-100'}`}
              >
                <Icon className={isTV ? 'h-5 w-5' : 'h-4 w-4'} />
                {isTV && <span>{btn.label}</span>}
                {btn.badge && btn.badge > 0 && !active ? (
                  <span
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    {btn.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </footer>
    </div>
  );
};
