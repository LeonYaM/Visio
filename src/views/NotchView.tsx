import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  ChevronUp,
  ClipboardCopy,
  Disc3,
  Home,
  Palette,
  Settings,
  Sparkles,
} from 'lucide-react';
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
  NotchState,
  SystemInfo,
  VisioNotification,
  VisioSettings,
  WeatherInfo,
} from '../types';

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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(9, 10, 13, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const NotchView: React.FC = () => {
  const [settings, setSettings] = useState<VisioSettings | null>(null);
  const [notchState, setNotchState] = useState<NotchState>('compact');
  const [activeTab, setActiveTab] = useState<DockItemId>('home');
  const [media, setMedia] = useState<MediaState>(EMPTY_MEDIA);
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [notifications, setNotifications] = useState<VisioNotification[]>([]);
  const [notifAccess, setNotifAccess] = useState<string>('Unspecified');
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>([]);
  const [banner, setBanner] = useState<EphemeralBanner | null>(null);
  const [eyeGaze, setEyeGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [notifPulse, setNotifPulse] = useState<'none' | 'normal' | 'important'>('none');
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  );

  const isHoveringRef = useRef(false);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const notifPulseTimerRef = useRef<number | null>(null);

  const stopNotificationPulse = useCallback(() => {
    setNotifPulse('none');
    if (notifPulseTimerRef.current) {
      window.clearTimeout(notifPulseTimerRef.current);
      notifPulseTimerRef.current = null;
    }
  }, []);

  // Automatically end the piercing notification animation and reset unread count as soon as the Notch panel opens
  useEffect(() => {
    if (notchState === 'panel') {
      stopNotificationPulse();
      if (notifications.some((n) => !n.read)) {
        void window.visioAPI.markAllNotificationsRead();
      }
    }
  }, [notchState, notifications, stopNotificationPulse]);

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
    document.title = '';
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    void window.visioAPI.getSettings().then((s) => {
      setSettings(s);
      if (s.system.locationPermission === 'granted') {
        void loadWeather(false);
      }
    });
    void window.visioAPI.getMediaState().then(setMedia);
    void window.visioAPI.getSystemInfo().then(setSystem);
    void window.visioAPI.getNotifications().then((res) => {
      setNotifications(res.items);
      setNotifAccess(res.accessStatus);
    });
    void window.visioAPI.getClipboardItems().then(setClipboardItems);

    const unsubs = [
      window.visioAPI.onSettingsUpdated((s) => {
        setSettings(s);
        if (s.system.locationPermission === 'granted') {
          void loadWeather(false);
        }
      }),
      window.visioAPI.onMediaUpdated(setMedia),
      window.visioAPI.onSystemUpdated(setSystem),
      window.visioAPI.onNotificationsUpdated((res) => {
        setNotifications(res.items);
        setNotifAccess(res.accessStatus);
      }),
      window.visioAPI.onClipboardUpdated(setClipboardItems),
      window.visioAPI.onBannerEvent((b) => {
        setBanner(b);
        setNotchState((cur) => {
          if (cur === 'panel') {
            return 'panel';
          }
          if (b.kind === 'notification') {
            setNotifPulse(b.priority === 'important' ? 'important' : 'normal');
            if (notifPulseTimerRef.current) window.clearTimeout(notifPulseTimerRef.current);
            notifPulseTimerRef.current = window.setTimeout(() => {
              setNotifPulse('none');
            }, Math.max(2600, b.durationMs));
          }
          return 'expanded';
        });
        if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => {
          setBanner(null);
          setNotchState((cur) => (cur === 'panel' ? 'panel' : 'compact'));
        }, b.durationMs);
      }),
      window.visioAPI.onEyeGaze((g) => {
        setEyeGaze(g);
      }),
      window.visioAPI.onForceNotchState((target) => {
        setBanner(null);
        if (target === 'toggle') {
          setNotchState((cur) => {
            if (cur === 'compact') {
              setActiveTab('home');
              return 'panel';
            }
            return 'compact';
          });
        } else if (target === 'expanded' || target === 'panel') {
          setActiveTab('home');
          setNotchState('panel');
        } else {
          setNotchState('compact');
        }
      }),
    ];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBanner(null);
        setNotchState('compact');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      unsubs.forEach((u) => u());
      window.removeEventListener('keydown', onKeyDown);
      if (hoverOpenTimerRef.current) window.clearTimeout(hoverOpenTimerRef.current);
      if (hoverCloseTimerRef.current) window.clearTimeout(hoverCloseTimerRef.current);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (notifPulseTimerRef.current) window.clearTimeout(notifPulseTimerRef.current);
    };
  }, [loadWeather]);

  const scheduleCollapseOnLeave = useCallback(() => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    const shouldCollapse = settings?.triggers.collapseOnMouseLeave ?? true;
    if (!shouldCollapse || banner) return;

    const closeDelay = Math.max(120, settings?.triggers.hoverCloseDelayMs ?? 360);
    hoverCloseTimerRef.current = window.setTimeout(() => {
      if (isHoveringRef.current) return;
      // Avoid collapsing while user is picking a color in native color input dialog
      const activeEl = document.activeElement as HTMLInputElement | null;
      if (activeEl && activeEl.tagName === 'INPUT' && activeEl.type === 'color') {
        return;
      }
      setNotchState('compact');
    }, closeDelay);
  }, [banner, settings?.triggers.collapseOnMouseLeave, settings?.triggers.hoverCloseDelayMs]);

  useEffect(() => {
    const onDocLeave = () => {
      if (isHoveringRef.current) {
        isHoveringRef.current = false;
        window.visioAPI.setIgnoreMouseEvents(true);
        if (hoverOpenTimerRef.current) {
          window.clearTimeout(hoverOpenTimerRef.current);
          hoverOpenTimerRef.current = null;
        }
        scheduleCollapseOnLeave();
      }
    };
    document.addEventListener('mouseleave', onDocLeave);
    return () => document.removeEventListener('mouseleave', onDocLeave);
  }, [scheduleCollapseOnLeave]);

  const handleMouseEnter = () => {
    isHoveringRef.current = true;
    window.visioAPI.setIgnoreMouseEvents(false);
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (notchState === 'compact' && (settings?.triggers.openOnHover ?? true)) {
      const delay = Math.max(0, settings?.triggers.hoverDelayMs ?? 140);
      if (hoverOpenTimerRef.current) window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = window.setTimeout(() => {
        if (!isHoveringRef.current) return;
        setBanner(null);
        setActiveTab('home');
        setNotchState('panel');
      }, delay);
    }
  };

  const handleMouseLeave = () => {
    isHoveringRef.current = false;
    window.visioAPI.setIgnoreMouseEvents(true);
    if (hoverOpenTimerRef.current) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (notchState !== 'compact') {
      scheduleCollapseOnLeave();
    }
  };

  const handleCompactOrBannerClick = () => {
    if (!settings?.triggers.openOnClick) return;
    if (notchState === 'compact') {
      setActiveTab('home');
      setNotchState('panel');
    } else if (notchState === 'expanded') {
      if (banner?.kind === 'notification') {
        if (banner.badge) {
          void window.visioAPI.openNotificationApp(banner.badge, banner.appUserModelId);
        }
        setActiveTab('notifications');
      } else if (banner?.kind === 'clipboard') setActiveTab('clipboard');
      else if (banner?.kind === 'system') setActiveTab('system');
      else if (banner?.kind === 'media') setActiveTab('media');
      else setActiveTab('home');
      setBanner(null);
      setNotchState('panel');
    }
  };

  const patchSettings = (partial: Partial<VisioSettings>) => {
    void window.visioAPI.updateSettings(partial).then(setSettings);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const compactW = settings?.appearance.compactWidth ?? 164;
  const compactH = settings?.appearance.compactHeight ?? 36;
  const expandedW = settings?.appearance.expandedWidth ?? 400;
  const panelW = Math.max(settings?.appearance.panelWidth ?? 560, 560);
  const opacity = settings?.appearance.opacity ?? 0.94;
  const logoVariant = settings?.appearance.logoStyle ?? 'color';
  const eyeStyle = settings?.personalization.eyeStyle ?? 'visio';
  const theme = settings?.personalization.theme ?? {
    presetId: 'obsidian',
    layerColor: '#090A0D',
    textColor: '#FFFFFF',
    cardColor: '#17191F',
    accentColor: '#438AFF',
  };
  const dockConfig = settings?.personalization.dockItems ?? {
    home: true,
    media: true,
    system: true,
    notifications: true,
    clipboard: true,
    personalization: true,
  };

  const panelHeight =
    activeTab === 'home'
      ? settings && !settings.system.startupPromptAnswered
        ? 368
        : 320
      : 356;

  const currentWidth =
    notchState === 'compact' ? compactW : notchState === 'expanded' ? expandedW : panelW;
  const currentHeight =
    notchState === 'compact' ? compactH : notchState === 'expanded' ? 78 : panelHeight;
  const currentRadius = notchState === 'compact' ? 9999 : 28;

  const allDockButtons: Array<{
    id: DockItemId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'media', label: 'Multimedia', icon: Disc3 },
    { id: 'system', label: 'Sistema', icon: Activity },
    { id: 'notifications', label: 'Notificaciones', icon: Bell, badge: unreadCount },
    { id: 'clipboard', label: 'Portapapeles', icon: ClipboardCopy },
    { id: 'personalization', label: 'Personalización', icon: Palette },
  ];

  const visibleDockButtons = allDockButtons.filter((b) => dockConfig[b.id]);

  const pulseClass =
    notifPulse === 'important'
      ? 'visio-notif-pulse-important'
      : notifPulse === 'normal'
        ? 'visio-notif-pulse'
        : '';

  return (
    <div className="pointer-events-none flex h-full w-full items-start justify-center bg-transparent pt-2">
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={notchState !== 'panel' ? handleCompactOrBannerClick : undefined}
        style={{
          width: `${currentWidth}px`,
          height: `${currentHeight}px`,
          borderRadius: `${currentRadius}px`,
          backgroundColor: hexToRgba(theme.layerColor, opacity),
          color: theme.textColor,
          borderColor:
            notifPulse !== 'none'
              ? undefined
              : banner?.priority === 'important'
                ? theme.accentColor
                : 'rgba(255, 255, 255, 0.13)',
        }}
        className={`visio-spring pointer-events-auto relative overflow-hidden border shadow-[0_20px_56px_rgba(0,0,0,0.72)] backdrop-blur-2xl ${pulseClass} ${
          notchState !== 'panel' ? 'cursor-pointer' : ''
        }`}
      >
        {/* Top optical hairline — turns into vibrant prismatic color sweep when notification loads */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 ${
            notifPulse !== 'none' ? 'h-[2.5px] visio-notif-prism-bar' : 'inset-x-10 h-[1px]'
          }`}
          style={
            notifPulse === 'none'
              ? {
                  background: `linear-gradient(to right, transparent, ${theme.accentColor}88, transparent)`,
                }
              : undefined
          }
        />

        {/* Piercing inner radial flash overlay during notification pulse */}
        {notifPulse !== 'none' && (
          <div
            className="pointer-events-none absolute inset-0 opacity-25 mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle at 18% 50%, #438AFF 0%, #35D6C5 30%, #A855F7 65%, #EC4899 100%)',
            }}
          />
        )}

        {/* ESTADO 1: COMPACTO */}
        {notchState === 'compact' && (
          <div className="flex h-full w-full items-center justify-between px-3.5">
            <div className="flex w-6 items-center justify-start">
              {media.hasSession && media.isPlaying ? (
                media.thumbnail ? (
                  <img
                    src={media.thumbnail}
                    alt=""
                    className="h-4 w-4 rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: theme.accentColor,
                      boxShadow: `0 0 8px ${theme.accentColor}`,
                    }}
                  />
                )
              ) : unreadCount > 0 ? (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: theme.accentColor,
                    boxShadow: `0 0 8px ${theme.accentColor}`,
                  }}
                />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-20" />
              )}
            </div>

            <VisioEyesLogo
              variant={logoVariant}
              eyeStyle={eyeStyle}
              heightPx={Math.max(24, Math.round(compactH - 4))}
              animated
              gaze={eyeGaze}
            />

            <div className="flex w-8 items-center justify-end">
              {media.hasSession && media.isPlaying ? (
                <EqualizerBars active compact />
              ) : (
                <span className="text-[10px] font-medium tabular-nums opacity-55">{clock}</span>
              )}
            </div>
          </div>
        )}

        {/* ESTADO 2: BANNER EFÍMERO AUTOMÁTICO */}
        {notchState === 'expanded' && banner && (
          <div className="relative flex h-full w-full items-center gap-3 px-4 visio-fade-up">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                banner.kind === 'notification' ? 'visio-notif-icon-beat' : ''
              }`}
              style={{
                backgroundColor: `${theme.accentColor}22`,
                borderColor: `${theme.accentColor}66`,
                color: theme.accentColor,
              }}
            >
              {banner.kind === 'notification' && <Bell className="h-4 w-4" />}
              {banner.kind === 'clipboard' && <ClipboardCopy className="h-4 w-4" />}
              {banner.kind === 'media' && <Disc3 className="h-4 w-4" />}
              {banner.kind === 'system' && <Sparkles className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {banner.badge && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider opacity-75">
                    {banner.badge}
                  </span>
                )}
                <span className="truncate text-xs font-semibold">{banner.title}</span>
              </div>
              <p className="mt-0.5 truncate text-[11px] opacity-65">{banner.subtitle}</p>
            </div>
          </div>
        )}

        {/* ESTADO INTERACTIVO: HOME + BARRA HORIZONTAL INFERIOR (SIN PESTAÑA PANEL) */}
        {notchState === 'panel' && settings && (
          <div className="flex h-full w-full flex-col justify-between p-4 visio-fade-up">
            {/* Contenido activo */}
            <div className="flex-1 overflow-hidden">
              {activeTab === 'home' && (
                <HomeModule
                  system={system}
                  media={media}
                  settings={settings}
                  weather={weather}
                  weatherLoading={weatherLoading}
                  onRefreshWeather={() => void loadWeather(true)}
                  onGrantLocation={() => void handleGrantLocation()}
                />
              )}
              {activeTab === 'media' && <MediaModule media={media} />}
              {activeTab === 'system' && <SystemModule system={system} />}
              {activeTab === 'notifications' && (
                <NotificationsModule items={notifications} accessStatus={notifAccess} />
              )}
              {activeTab === 'clipboard' && (
                <ClipboardModule items={clipboardItems} settings={settings} />
              )}
              {activeTab === 'personalization' && (
                <PersonalizationModule
                  settings={settings}
                  compact
                  onUpdate={patchSettings}
                />
              )}
            </div>

            {/* Barra inferior horizontal de opciones (Dock estilo píldora como en la imagen) */}
            <div className="mt-3 flex items-center justify-center">
              <div
                style={{ backgroundColor: theme.cardColor }}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1.5 shadow-lg"
              >
                {/* Mini ojos a la izquierda del dock */}
                <div className="mr-1 flex items-center pl-1 pr-1.5 opacity-95">
                  <VisioEyesLogo
                    variant={logoVariant}
                    eyeStyle={eyeStyle}
                    heightPx={22}
                    animated
                    gaze={eyeGaze}
                  />
                </div>

                {visibleDockButtons.map((btn) => {
                  const Icon = btn.icon;
                  const active = activeTab === btn.id;
                  return (
                    <button
                      key={btn.id}
                      onClick={() => setActiveTab(btn.id)}
                      title={btn.label}
                      style={
                        active
                          ? {
                              backgroundColor: theme.textColor,
                              color: theme.layerColor,
                            }
                          : undefined
                      }
                      className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 ${
                        active
                          ? 'scale-105 shadow-md'
                          : 'opacity-55 hover:bg-white/10 hover:opacity-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {btn.badge && btn.badge > 0 && !active ? (
                        <span
                          className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[8.5px] font-bold text-white"
                          style={{ backgroundColor: theme.accentColor }}
                        >
                          {btn.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}

                {/* Divisor vertical */}
                <span className="mx-1 h-4 w-[1px] bg-white/15" />

                {/* Abrir Configuración completa */}
                <button
                  onClick={() => window.visioAPI.openSettings()}
                  title="Configuración avanzada"
                  className="flex h-8 w-8 items-center justify-center rounded-full opacity-60 transition hover:bg-white/10 hover:opacity-100"
                >
                  <Settings className="h-4 w-4" />
                </button>

                {/* Contraer a modo compacto */}
                <button
                  onClick={() => setNotchState('compact')}
                  title="Contraer a modo compacto"
                  className="flex h-8 w-8 items-center justify-center rounded-full opacity-60 transition hover:bg-white/10 hover:opacity-100"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
