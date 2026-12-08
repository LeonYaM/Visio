import React, { useEffect, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Bluetooth,
  BluetoothOff,
  ChevronRight,
  Clock,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  MapPin,
  Moon,
  Power,
  RefreshCw,
  Settings2,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Wind,
} from 'lucide-react';
import { MediaState, SystemInfo, VisioSettings, WeatherInfo } from '../types';

interface HomeModuleProps {
  system: SystemInfo | null;
  media: MediaState | null;
  settings: VisioSettings;
  weather: WeatherInfo | null;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  onGrantLocation: () => void;
}

function WeatherGlyph({ code, isDay, accent }: { code: number; isDay: boolean; accent: string }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="h-5 w-5 text-amber-400" />
    ) : (
      <Moon className="h-5 w-5 text-indigo-300" />
    );
  }
  if (code >= 95) return <CloudLightning className="h-5 w-5 text-amber-300" />;
  if (code >= 71 && code <= 77) return <CloudSnow className="h-5 w-5 text-sky-200" />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain className="h-5 w-5" style={{ color: accent }} />;
  }
  return <Cloud className="h-5 w-5 text-white/75" />;
}

export const HomeModule: React.FC<HomeModuleProps> = ({
  system,
  media,
  settings,
  weather,
  weatherLoading,
  onRefreshWeather,
  onGrantLocation,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [localVol, setLocalVol] = useState(media?.volume ?? 50);
  const [togglingWifi, setTogglingWifi] = useState(false);
  const [togglingBt, setTogglingBt] = useState(false);
  const theme = settings.personalization.theme;

  useEffect(() => {
    if (typeof media?.volume === 'number') {
      setLocalVol(media.volume);
    }
  }, [media?.volume]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hoursMinutes = now.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const seconds = now.toLocaleTimeString('es-ES', { second: '2-digit' }).padStart(2, '0');
  const weekday = now.toLocaleDateString('es-ES', { weekday: 'long' });
  const shortDate = now.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const batPercent = system?.battery.percent ?? 100;
  const hasBat = system?.battery.hasBattery ?? false;
  const isCharging = system?.battery.isCharging ?? false;

  const cardStyle: React.CSSProperties = {
    backgroundColor: theme.cardColor,
    color: theme.textColor,
  };

  return (
    <div className="space-y-2.5 visio-fade-up">
      {/* Startup permission prompt (shown once until answered) */}
      {!settings.system.startupPromptAnswered && (
        <div
          className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs"
          style={{
            backgroundColor: `${theme.accentColor}1A`,
            borderColor: `${theme.accentColor}55`,
            color: theme.textColor,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Power className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentColor }} />
            <span className="truncate text-[11px] font-medium">
              ¿Deseas iniciar VISIO automáticamente con Windows?
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => void window.visioAPI.setStartupPermission(false)}
              className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-medium opacity-80 transition hover:opacity-100"
            >
              Ahora no
            </button>
            <button
              onClick={() => void window.visioAPI.setStartupPermission(true)}
              className="rounded-lg px-2.5 py-1 text-[10px] font-semibold text-[#090A0D] transition hover:brightness-110"
              style={{ backgroundColor: theme.accentColor }}
            >
              Permitir
            </button>
          </div>
        </div>
      )}

      {/* 3 Horizontal Home Cards (inspired by reference layout) */}
      <div className="grid grid-cols-3 gap-2.5">
        {/* 1. RELOJ DIGITAL */}
        <div
          style={cardStyle}
          className="flex flex-col justify-between rounded-2xl border border-white/10 p-3.5 shadow-inner"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-55">
            <Clock className="h-3 w-3" style={{ color: theme.accentColor }} />
            <span>Hora</span>
          </div>

          <div className="my-2">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] font-bold leading-none tracking-tight tabular-nums">
                {hoursMinutes}
              </span>
              <span className="text-xs font-medium tabular-nums opacity-45">:{seconds}</span>
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="truncate text-xs font-medium capitalize opacity-90">{weekday}</p>
            <p className="truncate text-[10.5px] opacity-50">{shortDate}</p>
          </div>
        </div>

        {/* 2. CLIMA (CON ACCESO A UBICACIÓN) */}
        <div
          style={cardStyle}
          className="flex flex-col justify-between rounded-2xl border border-white/10 p-3.5 shadow-inner"
        >
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider opacity-55">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3 w-3" style={{ color: theme.accentColor }} />
              Clima
            </span>
            {settings.system.locationPermission === 'granted' && (
              <button
                onClick={onRefreshWeather}
                className="rounded p-0.5 opacity-70 transition hover:opacity-100"
                title="Actualizar clima"
              >
                <RefreshCw className={`h-3 w-3 ${weatherLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          {settings.system.locationPermission !== 'granted' ? (
            <div className="my-1.5 flex flex-col items-start gap-2">
              <p className="text-[11px] leading-snug opacity-70">
                Activa el acceso a tu ubicación para ver el clima local.
              </p>
              <button
                onClick={onGrantLocation}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10.5px] font-semibold text-[#090A0D] transition hover:brightness-110"
                style={{ backgroundColor: theme.accentColor }}
              >
                <MapPin className="h-3 w-3" />
                Permitir ubicación
              </button>
            </div>
          ) : weather ? (
            <>
              <div className="my-1.5 flex items-center justify-between">
                <span className="text-[28px] font-bold leading-none tabular-nums">
                  {weather.temperatureC}°
                </span>
                <WeatherGlyph
                  code={weather.weatherCode}
                  isDay={weather.isDay}
                  accent={theme.accentColor}
                />
              </div>
              <div className="space-y-0.5">
                <p className="truncate text-xs font-medium opacity-90">{weather.condition}</p>
                <div className="flex items-center justify-between text-[10px] opacity-55">
                  <span className="truncate max-w-[78px]">{weather.city}</span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-0.5">
                      <Droplets className="h-2.5 w-2.5" />
                      {weather.humidity}%
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <Wind className="h-2.5 w-2.5" />
                      {weather.windKmh}
                    </span>
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="my-3 text-[11px] opacity-55">
              {weatherLoading ? 'Consultando clima...' : 'Sin datos de clima'}
            </div>
          )}
        </div>

        {/* 3. BATERÍA Y CONFIGURACIÓN */}
        <div
          style={cardStyle}
          className="flex flex-col justify-between rounded-2xl border border-white/10 p-3.5 shadow-inner"
        >
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider opacity-55">
            <span className="inline-flex items-center gap-1.5">
              {isCharging ? (
                <BatteryCharging className="h-3.5 w-3.5 text-[#35D6C5]" />
              ) : (
                <Battery className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
              )}
              Batería
            </span>
            <span className="text-[9.5px] normal-case opacity-80">
              {hasBat ? (isCharging ? 'Cargando' : 'Batería') : 'AC'}
            </span>
          </div>

          <div className="my-1.5 space-y-2">
            <div className="text-[28px] font-bold leading-none tabular-nums">
              {hasBat ? `${batPercent}%` : 'AC'}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${hasBat ? Math.min(100, batPercent) : 100}%`,
                  backgroundColor:
                    batPercent <= 20 && !isCharging ? '#F43F5E' : theme.accentColor,
                }}
              />
            </div>
          </div>

          <button
            onClick={() => window.visioAPI.openBatterySettings()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/8 px-2 py-1.5 text-[10.5px] font-medium transition hover:bg-white/15"
            title="Abrir configuración de energía y batería"
          >
            <Settings2 className="h-3 w-3" style={{ color: theme.accentColor }} />
            <span>Configurar</span>
          </button>
        </div>
      </div>

      {/* 4. CONTROLES INTERACTIVOS: WI-FI, BLUETOOTH Y VOLUMEN DEL SISTEMA */}
      <div className="grid grid-cols-12 gap-2">
        {/* Wi-Fi */}
        <div
          style={cardStyle}
          className="col-span-4 flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 px-2.5 py-2"
        >
          <button
            type="button"
            disabled={togglingWifi}
            onClick={async () => {
              setTogglingWifi(true);
              try {
                await window.visioAPI.toggleWifi();
              } finally {
                setTogglingWifi(false);
              }
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left transition hover:opacity-100 disabled:opacity-60"
            title="Activar / desactivar Wi-Fi"
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition"
              style={{
                backgroundColor: system?.network.connected
                  ? `${theme.accentColor}28`
                  : 'rgba(255,255,255,0.08)',
                color: system?.network.connected ? theme.accentColor : 'inherit',
              }}
            >
              {system?.network.connected ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 opacity-60" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold leading-tight">
                {system?.network.type === 'Ethernet' ? 'Ethernet' : 'Wi-Fi'}
              </p>
              <p className="truncate text-[9.5px] opacity-55">
                {system?.network.connected
                  ? system.network.ssid || 'Conectado'
                  : 'Desconectado'}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => window.visioAPI.openWifiSettings()}
            className="rounded-lg p-1 opacity-55 transition hover:bg-white/10 hover:opacity-100"
            title="Abrir redes Wi-Fi"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bluetooth */}
        <div
          style={cardStyle}
          className="col-span-4 flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 px-2.5 py-2"
        >
          <button
            type="button"
            disabled={togglingBt}
            onClick={async () => {
              setTogglingBt(true);
              try {
                await window.visioAPI.toggleBluetooth();
              } finally {
                setTogglingBt(false);
              }
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left transition hover:opacity-100 disabled:opacity-60"
            title="Activar / desactivar Bluetooth"
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition"
              style={{
                backgroundColor: system?.bluetooth?.enabled
                  ? `${theme.accentColor}28`
                  : 'rgba(255,255,255,0.08)',
                color: system?.bluetooth?.enabled ? theme.accentColor : 'inherit',
              }}
            >
              {system?.bluetooth?.enabled ? (
                <Bluetooth className="h-3.5 w-3.5" />
              ) : (
                <BluetoothOff className="h-3.5 w-3.5 opacity-60" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold leading-tight">Bluetooth</p>
              <p className="truncate text-[9.5px] opacity-55">
                {system?.bluetooth?.enabled ? 'Activado' : 'Desactivado'}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => window.visioAPI.openBluetoothSettings()}
            className="rounded-lg p-1 opacity-55 transition hover:bg-white/10 hover:opacity-100"
            title="Abrir dispositivos Bluetooth"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Volumen del sistema */}
        <div
          style={cardStyle}
          className="col-span-4 flex items-center gap-2 rounded-2xl border border-white/10 px-2.5 py-2"
        >
          <button
            type="button"
            onClick={() => void window.visioAPI.mediaAction('toggle_mute')}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/8 transition hover:bg-white/15"
            title={media?.isMuted ? 'Activar sonido' : 'Silenciar volumen'}
          >
            {media?.isMuted || localVol === 0 ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between text-[9.5px]">
              <span className="font-semibold opacity-75">Volumen</span>
              <span className="font-semibold tabular-nums opacity-65">
                {media?.isMuted ? '0%' : `${localVol}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={media?.isMuted ? 0 : localVol}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLocalVol(v);
                void window.visioAPI.mediaAction('set_volume', v);
              }}
              className="visio-range w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
