import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  ClipboardCopy,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { PersonalizationModule } from '../components/PersonalizationModule';
import { VisioEyesLogo } from '../components/VisioEyesLogo';
import {
  HorizontalAlign,
  MonitorInfo,
  NotificationCategory,
  VisioSettings,
} from '../types';

type SectionId = 'personalization' | 'appearance' | 'triggers' | 'notifications' | 'clipboard' | 'system';

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  messaging: 'Mensajería y correo',
  system: 'Sistema y seguridad',
  media: 'Multimedia',
  productivity: 'Productividad y calendario',
  other: 'Otras aplicaciones',
};

const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 px-4 py-3">
    <div>
      <p className="text-sm font-medium text-white">{label}</p>
      {description && <p className="mt-0.5 text-xs text-white/45">{description}</p>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-gradient-to-r from-[#438AFF] to-[#35D6C5]' : 'bg-[#292D35]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, unit = 'px', onChange }) => (
  <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 px-4 py-3">
    <div className="mb-2 flex items-center justify-between text-xs">
      <span className="font-medium text-white/85">{label}</span>
      <span className="font-semibold tabular-nums text-[#35D6C5]">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="visio-range w-full"
    />
  </div>
);

export const SettingsView: React.FC = () => {
  const [section, setSection] = useState<SectionId>('personalization');
  const [settings, setSettings] = useState<VisioSettings | null>(null);
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [newMutedApp, setNewMutedApp] = useState('');
  const [newExcludedApp, setNewExcludedApp] = useState('');

  useEffect(() => {
    void window.visioAPI.getSettings().then(setSettings);
    void window.visioAPI.getMonitors().then(setMonitors);
    const unsub = window.visioAPI.onSettingsUpdated(setSettings);
    return () => unsub();
  }, []);

  if (!settings) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#090A0D] text-sm text-white/50">
        Cargando configuración de VISIO...
      </div>
    );
  }

  const patch = (partial: Partial<VisioSettings>) => {
    void window.visioAPI.updateSettings(partial).then(setSettings);
  };

  const navItems: Array<{ id: SectionId; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'personalization', label: 'Personalización y Ojos', icon: Palette },
    { id: 'appearance', label: 'Posición y Dimensiones', icon: Monitor },
    { id: 'triggers', label: 'Apertura y Atajos', icon: Sliders },
    { id: 'notifications', label: 'Notificaciones', icon: Bell },
    { id: 'clipboard', label: 'Portapapeles y Privacidad', icon: ClipboardCopy },
    { id: 'system', label: 'Sistema y Permisos', icon: Activity },
  ];

  return (
    <div className="flex h-full w-full bg-[#090A0D] text-white">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#292D35]/80 bg-[#0D0F14] p-5">
        <div className="flex items-center gap-3 pb-6">
          <VisioEyesLogo
            variant="color"
            eyeStyle={settings.personalization.eyeStyle}
            size="sm"
            animated
            withBadge
          />
          <div>
            <h1 className="text-base font-bold tracking-[0.18em] text-white">VISIO</h1>
            <p className="text-[11px] text-white/45">Dynamic Island · v1.6.0</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-[#438AFF]/20 to-[#35D6C5]/15 text-white ring-1 ring-[#438AFF]/40'
                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#35D6C5]' : 'text-white/45'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#292D35]/70 pt-4">
          <button
            onClick={() => void window.visioAPI.resetSettings().then(setSettings)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#292D35] bg-[#17191F] px-3 py-2 text-xs font-medium text-white/75 transition hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar valores
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="visio-scroll flex-1 overflow-y-auto p-7">
        {section === 'personalization' && (
          <div className="mx-auto max-w-2xl space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Personalización, Temas y Ojos Animados</h2>
              <p className="mt-1 text-xs text-white/50">
                Elige entre 10 estilos de ojos animados, personaliza los colores de capa, fuentes y recuadros, y configura las opciones de la barra inferior.
              </p>
            </div>
            <PersonalizationModule settings={settings} onUpdate={patch} />
          </div>
        )}

        {section === 'appearance' && (
          <div className="mx-auto max-w-2xl space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Apariencia y Posición del Notch</h2>
              <p className="mt-1 text-xs text-white/50">
                Ajusta el tamaño, posición, monitor y estilo visual de la cápsula VISIO en tiempo real.
              </p>
            </div>

            {/* Monitor selector */}
            <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
              <label className="block text-xs font-medium text-white/85">Monitor activo</label>
              <select
                value={settings.appearance.monitorId}
                onChange={(e) =>
                  patch({
                    appearance: { ...settings.appearance, monitorId: e.target.value },
                  })
                }
                className="mt-2 w-full rounded-lg border border-[#292D35] bg-[#090A0D] px-3 py-2 text-xs text-white outline-none focus:border-[#438AFF]"
              >
                <option value="primary">Monitor principal (automático)</option>
                {monitors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Alignment + Logo Style */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
                <span className="block text-xs font-medium text-white/85">Posición horizontal</span>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {(['left', 'center', 'right'] as HorizontalAlign[]).map((align) => (
                    <button
                      key={align}
                      onClick={() =>
                        patch({
                          appearance: { ...settings.appearance, horizontalAlign: align },
                        })
                      }
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        settings.appearance.horizontalAlign === align
                          ? 'bg-gradient-to-r from-[#438AFF] to-[#35D6C5] text-[#090A0D]'
                          : 'bg-[#090A0D] text-white/60 hover:text-white'
                      }`}
                    >
                      {align === 'left' ? 'Izquierda' : align === 'center' ? 'Centro' : 'Derecha'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
                <span className="block text-xs font-medium text-white/85">Estilo del logotipo</span>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {(['color', 'mono'] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() =>
                        patch({
                          appearance: { ...settings.appearance, logoStyle: style },
                        })
                      }
                      className={`rounded-lg py-1.5 text-xs font-medium transition ${
                        settings.appearance.logoStyle === style
                          ? 'bg-gradient-to-r from-[#438AFF] to-[#35D6C5] text-[#090A0D]'
                          : 'bg-[#090A0D] text-white/60 hover:text-white'
                      }`}
                    >
                      {style === 'color' ? 'Identidad' : 'Monocromático'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <SliderRow
                label="Anchura compacta"
                value={settings.appearance.compactWidth}
                min={120}
                max={260}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, compactWidth: v } })
                }
              />
              <SliderRow
                label="Altura compacta"
                value={settings.appearance.compactHeight}
                min={28}
                max={52}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, compactHeight: v } })
                }
              />
              <SliderRow
                label="Anchura expandida"
                value={settings.appearance.expandedWidth}
                min={340}
                max={520}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, expandedWidth: v } })
                }
              />
              <SliderRow
                label="Anchura del panel completo"
                value={settings.appearance.panelWidth}
                min={480}
                max={640}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, panelWidth: v } })
                }
              />
              <SliderRow
                label="Separación del borde superior"
                value={settings.appearance.topOffset}
                min={0}
                max={64}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, topOffset: v } })
                }
              />
              <SliderRow
                label="Desplazamiento horizontal"
                value={settings.appearance.horizontalOffset}
                min={-300}
                max={300}
                step={5}
                onChange={(v) =>
                  patch({ appearance: { ...settings.appearance, horizontalOffset: v } })
                }
              />
            </div>

            <SliderRow
              label="Opacidad de la cápsula"
              value={Math.round(settings.appearance.opacity * 100)}
              min={65}
              max={100}
              unit="%"
              onChange={(v) =>
                patch({ appearance: { ...settings.appearance, opacity: v / 100 } })
              }
            />
          </div>
        )}

        {section === 'triggers' && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Comportamiento de Apertura</h2>
              <p className="mt-1 text-xs text-white/50">
                Configura cómo responde VISIO a tus interacciones y a los eventos de Windows.
              </p>
            </div>

            <ToggleRow
              label="Abrir al hacer clic"
              description="Haz clic en la cápsula para alternar entre Compacto, Expandido y Panel completo."
              checked={settings.triggers.openOnClick}
              onChange={(v) => patch({ triggers: { ...settings.triggers, openOnClick: v } })}
            />
            <ToggleRow
              label="Expandir al pasar el cursor (Hover)"
              description="Amplía automáticamente la cápsula al situar el puntero sobre ella."
              checked={settings.triggers.openOnHover}
              onChange={(v) => patch({ triggers: { ...settings.triggers, openOnHover: v } })}
            />
            <ToggleRow
              label="Minimizar automáticamente al alejar el cursor"
              description="Contrae VISIO a su cápsula compacta cuando retiras el mouse de la zona."
              checked={settings.triggers.collapseOnMouseLeave}
              onChange={(v) =>
                patch({ triggers: { ...settings.triggers, collapseOnMouseLeave: v } })
              }
            />
            {settings.triggers.openOnHover && (
              <SliderRow
                label="Retardo de apertura con cursor"
                value={settings.triggers.hoverDelayMs}
                min={0}
                max={600}
                step={20}
                unit=" ms"
                onChange={(v) => patch({ triggers: { ...settings.triggers, hoverDelayMs: v } })}
              />
            )}
            {settings.triggers.collapseOnMouseLeave && (
              <SliderRow
                label="Retardo al minimizar tras alejar el cursor"
                value={settings.triggers.hoverCloseDelayMs}
                min={120}
                max={1200}
                step={40}
                unit=" ms"
                onChange={(v) =>
                  patch({ triggers: { ...settings.triggers, hoverCloseDelayMs: v } })
                }
              />
            )}
            <ToggleRow
              label="Notificaciones automáticas"
              description="Expande VISIO brevemente cuando llega una notificación."
              checked={settings.triggers.autoExpandNotifications}
              onChange={(v) =>
                patch({ triggers: { ...settings.triggers, autoExpandNotifications: v } })
              }
            />
            <ToggleRow
              label="Eventos del sistema y multimedia"
              description="Muestra cambios de canción, conexión de cargador o cambios de red."
              checked={settings.triggers.autoExpandSystemEvents}
              onChange={(v) =>
                patch({ triggers: { ...settings.triggers, autoExpandSystemEvents: v } })
              }
            />
            <ToggleRow
              label="Aviso al copiar al portapapeles"
              description="Expande una confirmación rápida cada vez que copias texto, enlaces o imágenes."
              checked={settings.triggers.autoExpandClipboard}
              onChange={(v) =>
                patch({ triggers: { ...settings.triggers, autoExpandClipboard: v } })
              }
            />
            <ToggleRow
              label="Esconder detrás de ventanas maximizadas"
              description="Mantiene VISIO suspendida en el escritorio, la esconde detrás cuando maximizas una ventana y la muestra al rozar con el mouse el borde superior."
              checked={settings.triggers.hideBehindMaximized}
              onChange={(v) =>
                patch({ triggers: { ...settings.triggers, hideBehindMaximized: v } })
              }
            />
            <ToggleRow
              label="Ocultar automáticamente en pantalla completa"
              description="Esconde VISIO sin cerrarse al ver videos en pantalla completa (web o apps) y al ejecutar videojuegos."
              checked={settings.triggers.hideInFullscreen}
              onChange={(v) => patch({ triggers: { ...settings.triggers, hideInFullscreen: v } })}
            />
            <ToggleRow
              label="Mostrar pantalla de inicio"
              description="Presenta el logotipo animado de VISIO al abrir la aplicación."
              checked={settings.triggers.showSplash}
              onChange={(v) => patch({ triggers: { ...settings.triggers, showSplash: v } })}
            />

            <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
              <label className="block text-sm font-medium text-white">Combinación de teclado global</label>
              <p className="mt-0.5 text-xs text-white/45">
                Abre o contrae el panel completo desde cualquier ventana de Windows.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Alt+Space', 'Ctrl+Shift+V', 'Ctrl+Alt+V', 'Alt+Shift+V'].map((combo) => (
                  <button
                    key={combo}
                    onClick={() => patch({ triggers: { ...settings.triggers, shortcut: combo } })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      settings.triggers.shortcut === combo
                        ? 'bg-gradient-to-r from-[#438AFF] to-[#35D6C5] text-[#090A0D]'
                        : 'border border-[#292D35] bg-[#090A0D] text-white/70 hover:text-white'
                    }`}
                  >
                    {combo}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'notifications' && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Notificaciones Inteligentes</h2>
                <p className="mt-1 text-xs text-white/50">
                  Filtra categorías, silencia aplicaciones y personaliza la duración de los avisos.
                </p>
              </div>
              <button
                onClick={() => void window.visioAPI.sendTestNotification('normal')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#438AFF] to-[#35D6C5] px-3 py-2 text-xs font-semibold text-[#090A0D]"
              >
                <Sparkles className="h-3.5 w-3.5" /> Probar aviso
              </button>
            </div>

            <ToggleRow
              label="Activar notificaciones en VISIO"
              description="Muestra alertas inteligentes respetando los permisos de Windows."
              checked={settings.notifications.enabled}
              onChange={(v) => patch({ notifications: { ...settings.notifications, enabled: v } })}
            />

            <SliderRow
              label="Tiempo de visualización"
              value={settings.notifications.displayDurationSec}
              min={2}
              max={15}
              unit=" s"
              onChange={(v) =>
                patch({ notifications: { ...settings.notifications, displayDurationSec: v } })
              }
            />

            {/* Categories */}
            <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
              <p className="mb-3 text-sm font-medium text-white">Categorías activas</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(CATEGORY_LABELS) as NotificationCategory[]).map((cat) => {
                  const active = settings.notifications.categories[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() =>
                        patch({
                          notifications: {
                            ...settings.notifications,
                            categories: {
                              ...settings.notifications.categories,
                              [cat]: !active,
                            },
                          },
                        })
                      }
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        active
                          ? 'border-[#438AFF]/50 bg-[#438AFF]/15 text-white'
                          : 'border-[#292D35] bg-[#090A0D] text-white/45'
                      }`}
                    >
                      <span>{CATEGORY_LABELS[cat]}</span>
                      <span className={active ? 'text-[#35D6C5]' : 'text-white/30'}>
                        {active ? 'Activa' : 'Oculta'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Muted apps */}
            <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
              <p className="text-sm font-medium text-white">Aplicaciones silenciadas</p>
              <p className="mt-0.5 text-xs text-white/45">
                Las notificaciones de estas aplicaciones no aparecerán en VISIO.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newMutedApp}
                  onChange={(e) => setNewMutedApp(e.target.value)}
                  placeholder="Ej: Discord, Outlook..."
                  className="flex-1 rounded-lg border border-[#292D35] bg-[#090A0D] px-3 py-1.5 text-xs text-white outline-none focus:border-[#438AFF]"
                />
                <button
                  onClick={() => {
                    const name = newMutedApp.trim();
                    if (!name) return;
                    void window.visioAPI.muteApp(name).then(setSettings);
                    setNewMutedApp('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#292D35] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#438AFF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Silenciar
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {settings.notifications.mutedApps.length === 0 ? (
                  <span className="text-xs text-white/35">Ninguna aplicación silenciada.</span>
                ) : (
                  settings.notifications.mutedApps.map((app) => (
                    <span
                      key={app}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#292D35] bg-[#090A0D] px-2.5 py-1 text-xs text-white/80"
                    >
                      {app}
                      <button
                        onClick={() => void window.visioAPI.unmuteApp(app).then(setSettings)}
                        className="text-white/45 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'clipboard' && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Portapapeles Inteligente y Privacidad</h2>
              <p className="mt-1 text-xs text-white/50">
                Administra el historial de elementos copiados y protege información confidencial.
              </p>
            </div>

            <ToggleRow
              label="Activar portapapeles inteligente"
              description="Detecta texto, enlaces e imágenes copiadas en Windows."
              checked={settings.clipboard.enabled}
              onChange={(v) => patch({ clipboard: { ...settings.clipboard, enabled: v } })}
            />
            <ToggleRow
              label="Guardar historial de elementos"
              description="Permite consultar y volver a copiar elementos anteriores desde el panel."
              checked={settings.clipboard.historyEnabled}
              onChange={(v) => patch({ clipboard: { ...settings.clipboard, historyEnabled: v } })}
            />
            <ToggleRow
              label="Mostrar notificación al copiar"
              description="Confirma brevemente en el Notch cuando se detecta un nuevo elemento."
              checked={settings.clipboard.notifyOnCopy}
              onChange={(v) => patch({ clipboard: { ...settings.clipboard, notifyOnCopy: v } })}
            />
            <ToggleRow
              label="Proteger contraseñas y datos sensibles"
              description="Omitir automáticamente tokens, claves privadas, tarjetas y textos con formato de contraseña."
              checked={settings.clipboard.protectSensitive}
              onChange={(v) =>
                patch({ clipboard: { ...settings.clipboard, protectSensitive: v } })
              }
            />

            <SliderRow
              label="Límite de elementos en historial"
              value={settings.clipboard.maxItems}
              min={10}
              max={100}
              step={5}
              unit=" ítems"
              onChange={(v) => patch({ clipboard: { ...settings.clipboard, maxItems: v } })}
            />

            {/* Excluded apps */}
            <div className="rounded-xl border border-[#292D35]/70 bg-[#17191F]/60 p-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#35D6C5]" />
                <p className="text-sm font-medium text-white">Aplicaciones excluidas</p>
              </div>
              <p className="mt-0.5 text-xs text-white/45">
                Nunca se registrarán elementos copiados desde estos procesos (gestores de contraseñas, banca, etc.).
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newExcludedApp}
                  onChange={(e) => setNewExcludedApp(e.target.value)}
                  placeholder="Nombre del proceso (ej: keepassxc, 1password)"
                  className="flex-1 rounded-lg border border-[#292D35] bg-[#090A0D] px-3 py-1.5 text-xs text-white outline-none focus:border-[#438AFF]"
                />
                <button
                  onClick={() => {
                    const name = newExcludedApp.trim().toLowerCase();
                    if (!name) return;
                    const next = Array.from(new Set([...settings.clipboard.excludedApps, name]));
                    patch({ clipboard: { ...settings.clipboard, excludedApps: next } });
                    setNewExcludedApp('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#292D35] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#438AFF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Excluir
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {settings.clipboard.excludedApps.map((app) => (
                  <span
                    key={app}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#35D6C5]/30 bg-[#35D6C5]/10 px-2.5 py-1 text-xs text-[#35D6C5]"
                  >
                    {app}
                    <button
                      onClick={() => {
                        const next = settings.clipboard.excludedApps.filter((a) => a !== app);
                        patch({ clipboard: { ...settings.clipboard, excludedApps: next } });
                      }}
                      className="text-[#35D6C5]/60 hover:text-rose-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'system' && (
          <div className="mx-auto max-w-2xl space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Sistema, Permisos e Inicio Automático</h2>
              <p className="mt-1 text-xs text-white/50">
                Controla el inicio automático con Windows, el permiso de ubicación para el clima y la frecuencia de sensores.
              </p>
            </div>

            <ToggleRow
              label="Iniciar VISIO automáticamente con Windows"
              description="Permite que la cápsula VISIO se inicie al encender tu equipo."
              checked={settings.system.launchAtStartup}
              onChange={(v) => void window.visioAPI.setStartupPermission(v).then(setSettings)}
            />

            <ToggleRow
              label="Permitir acceso a ubicación para el clima"
              description="Obtiene la temperatura y condiciones meteorológicas de tu ciudad en la pantalla Home."
              checked={settings.system.locationPermission === 'granted'}
              onChange={(v) =>
                void window.visioAPI
                  .setLocationPermission(v ? 'granted' : 'denied')
                  .then(setSettings)
              }
            />

            <SliderRow
              label="Intervalo de actualización de sensores"
              value={settings.system.pollIntervalMs / 1000}
              min={2}
              max={10}
              step={1}
              unit=" s"
              onChange={(v) =>
                patch({ system: { ...settings.system, pollIntervalMs: v * 1000 } })
              }
            />

            <SliderRow
              label="Alerta de batería baja"
              value={settings.system.lowBatteryAlertPercent}
              min={10}
              max={40}
              step={5}
              unit="%"
              onChange={(v) =>
                patch({ system: { ...settings.system, lowBatteryAlertPercent: v } })
              }
            />

            {/* Brand showcase */}
            <div className="rounded-2xl border border-[#292D35] bg-gradient-to-br from-[#17191F] to-[#090A0D] p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/45">
                Identidad Visual VISIO
              </p>
              <div className="mt-4 flex items-center justify-around gap-6">
                <div className="flex flex-col items-center gap-2">
                  <VisioEyesLogo variant="color" size="md" animated withBadge />
                  <span className="text-[11px] text-white/60">Versión Identidad</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <VisioEyesLogo variant="mono" size="md" animated withBadge />
                  <span className="text-[11px] text-white/60">Versión Monocromática</span>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-center gap-2">
                {['#090A0D', '#17191F', '#292D35', '#FFFFFF', '#438AFF', '#35D6C5'].map((hex) => (
                  <div
                    key={hex}
                    className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#090A0D] px-2 py-1 text-[10px] text-white/65"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                    {hex}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
