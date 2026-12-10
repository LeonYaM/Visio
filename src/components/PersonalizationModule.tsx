import React, { useState } from 'react';
import { Car, Check, Eye, LayoutGrid, Palette, PawPrint, Smile } from 'lucide-react';
import { DockItemId, EyeStyleId, ThemeSettings, VisioSettings } from '../types';
import {
  ANIMAL_FACE_OPTIONS,
  CAR_BADGE_OPTIONS,
  EYE_STYLE_OPTIONS,
  FACE_EMOTION_OPTIONS,
  VisioEyesLogo,
} from './VisioEyesLogo';

export interface ThemePreset {
  id: string;
  name: string;
  theme: ThemeSettings;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'obsidian',
    name: 'Obsidiana VISIO',
    theme: {
      presetId: 'obsidian',
      layerColor: '#090A0D',
      textColor: '#FFFFFF',
      cardColor: '#17191F',
      accentColor: '#438AFF',
    },
  },
  {
    id: 'midnight',
    name: 'Azul Medianoche',
    theme: {
      presetId: 'midnight',
      layerColor: '#0A1022',
      textColor: '#F1F5F9',
      cardColor: '#141E38',
      accentColor: '#38BDF8',
    },
  },
  {
    id: 'emerald',
    name: 'Esmeralda',
    theme: {
      presetId: 'emerald',
      layerColor: '#071412',
      textColor: '#ECFDF5',
      cardColor: '#102421',
      accentColor: '#35D6C5',
    },
  },
  {
    id: 'amethyst',
    name: 'Amatista',
    theme: {
      presetId: 'amethyst',
      layerColor: '#130D1E',
      textColor: '#F5F3FF',
      cardColor: '#211833',
      accentColor: '#A78BFA',
    },
  },
  {
    id: 'amber',
    name: 'Ámbar Nocturno',
    theme: {
      presetId: 'amber',
      layerColor: '#14100B',
      textColor: '#FFFBEB',
      cardColor: '#241C14',
      accentColor: '#F59E0B',
    },
  },
  {
    id: 'graphite-light',
    name: 'Grafito Claro',
    theme: {
      presetId: 'graphite-light',
      layerColor: '#E5E7EB',
      textColor: '#111827',
      cardColor: '#FFFFFF',
      accentColor: '#2563EB',
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neón',
    theme: {
      presetId: 'cyber-neon',
      layerColor: '#080714',
      textColor: '#F8FAFC',
      cardColor: '#14122B',
      accentColor: '#EC4899',
    },
  },
  {
    id: 'crimson-sport',
    name: 'Carmesí Sport',
    theme: {
      presetId: 'crimson-sport',
      layerColor: '#0C090A',
      textColor: '#FFF1F2',
      cardColor: '#1C1316',
      accentColor: '#EF4444',
    },
  },
  {
    id: 'arctic-ocean',
    name: 'Océano Ártico',
    theme: {
      presetId: 'arctic-ocean',
      layerColor: '#07131B',
      textColor: '#F0F9FF',
      cardColor: '#0F2432',
      accentColor: '#06B6D4',
    },
  },
];

const DOCK_LABELS: Record<DockItemId, string> = {
  home: 'Inicio (Home)',
  media: 'Multimedia',
  system: 'Sistema',
  notifications: 'Notificaciones',
  clipboard: 'Portapapeles',
  personalization: 'Personalización',
};

interface PersonalizationModuleProps {
  settings: VisioSettings;
  compact?: boolean;
  onUpdate: (partial: Partial<VisioSettings>) => void;
}

export const PersonalizationModule: React.FC<PersonalizationModuleProps> = ({
  settings,
  compact = false,
  onUpdate,
}) => {
  const { theme, eyeStyle, dockItems } = settings.personalization;
  const [avatarTab, setAvatarTab] = useState<'eyes' | 'cars' | 'faces' | 'animals'>(() => {
    if (eyeStyle.startsWith('car-')) return 'cars';
    if (eyeStyle.startsWith('face-')) return 'faces';
    if (eyeStyle.startsWith('animal-')) return 'animals';
    return 'eyes';
  });

  const setTheme = (nextTheme: ThemeSettings) => {
    onUpdate({
      personalization: {
        ...settings.personalization,
        theme: nextTheme,
      },
    });
  };

  const setEyeStyle = (nextEye: EyeStyleId) => {
    onUpdate({
      personalization: {
        ...settings.personalization,
        eyeStyle: nextEye,
      },
    });
  };

  const toggleDockItem = (id: DockItemId) => {
    if (id === 'home') return; // Home is always accessible
    onUpdate({
      personalization: {
        ...settings.personalization,
        dockItems: {
          ...dockItems,
          [id]: !dockItems[id],
        },
      },
    });
  };

  return (
    <div
      className={`visio-scroll space-y-4 overflow-y-auto pr-1 visio-fade-up ${
        compact ? 'max-h-[215px]' : ''
      }`}
    >
      {/* 1. Selector de Avatar del Notch: Ojos, Autos, Caritas y Animalitos */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
            <Eye className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
            <span>Estilo visible en el Notch</span>
          </div>

          <div
            style={{ backgroundColor: theme.cardColor }}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 p-0.5"
          >
            {(
              [
                { id: 'eyes', label: 'Ojos', icon: Eye },
                { id: 'cars', label: 'Autos', icon: Car },
                { id: 'faces', label: 'Caritas', icon: Smile },
                { id: 'animals', label: 'Animalitos', icon: PawPrint },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = avatarTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAvatarTab(t.id)}
                  style={
                    active
                      ? { backgroundColor: theme.accentColor, color: '#090A0D' }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                    active ? 'shadow-sm' : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`grid gap-2 ${avatarTab === 'eyes' ? 'grid-cols-5' : 'grid-cols-3'}`}>
          {(avatarTab === 'eyes'
            ? EYE_STYLE_OPTIONS
            : avatarTab === 'cars'
              ? CAR_BADGE_OPTIONS
              : avatarTab === 'faces'
                ? FACE_EMOTION_OPTIONS
                : ANIMAL_FACE_OPTIONS
          ).map((opt) => {
            const active = eyeStyle === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setEyeStyle(opt.id)}
                style={{
                  backgroundColor: theme.cardColor,
                  borderColor: active ? theme.accentColor : 'rgba(255,255,255,0.1)',
                }}
                className={`group relative flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition hover:scale-[1.03] ${
                  active ? 'ring-1' : ''
                }`}
                title={`${opt.name} — ${opt.description}`}
              >
                <VisioEyesLogo eyeStyle={opt.id} size={compact ? 'xs' : 'sm'} animated />
                <span className="w-full truncate text-[9.5px] font-medium leading-tight opacity-85">
                  {opt.name}
                </span>
                {active && (
                  <span
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[#090A0D]"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Temas y Colores */}
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold opacity-90">
          <Palette className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
          <span>Temas y colores de interfaz</span>
        </div>

        {/* Presets */}
        <div className="mb-2.5 grid grid-cols-3 gap-1.5">
          {THEME_PRESETS.map((preset) => {
            const active = theme.presetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => setTheme(preset.theme)}
                style={{
                  backgroundColor: preset.theme.layerColor,
                  color: preset.theme.textColor,
                  borderColor: active ? preset.theme.accentColor : 'rgba(255,255,255,0.12)',
                }}
                className="flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[10.5px] font-medium transition hover:brightness-110"
              >
                <span className="truncate">{preset.name}</span>
                <span className="flex shrink-0 items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/25"
                    style={{ backgroundColor: preset.theme.cardColor }}
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: preset.theme.accentColor }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Color Pickers: Capa, Fuentes, Recuadros, Acento */}
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { key: 'layerColor', label: 'Capa' },
              { key: 'textColor', label: 'Fuentes' },
              { key: 'cardColor', label: 'Recuadros' },
              { key: 'accentColor', label: 'Acento' },
            ] as const
          ).map((field) => (
            <label
              key={field.key}
              style={{ backgroundColor: theme.cardColor }}
              className="flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-white/10 px-2.5 py-1.5 text-[10.5px]"
            >
              <span className="truncate opacity-80">{field.label}</span>
              <input
                type="color"
                value={theme[field.key]}
                onChange={(e) =>
                  setTheme({
                    ...theme,
                    presetId: 'custom',
                    [field.key]: e.target.value,
                  })
                }
                className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 3. Opciones configurables en la barra inferior */}
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold opacity-90">
          <LayoutGrid className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
          <span>Opciones visibles en la barra inferior</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(DOCK_LABELS) as DockItemId[]).map((id) => {
            const enabled = dockItems[id];
            return (
              <button
                key={id}
                onClick={() => toggleDockItem(id)}
                disabled={id === 'home'}
                style={{
                  backgroundColor: enabled ? `${theme.accentColor}22` : theme.cardColor,
                  borderColor: enabled ? `${theme.accentColor}77` : 'rgba(255,255,255,0.1)',
                }}
                className="flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[10.5px] font-medium transition disabled:opacity-70"
              >
                <span className="truncate">{DOCK_LABELS[id]}</span>
                <span className="text-[9.5px] opacity-75">{enabled ? 'Sí' : 'No'}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
