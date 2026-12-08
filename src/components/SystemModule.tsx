import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Battery,
  BatteryCharging,
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  Thermometer,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { SystemInfo } from '../types';

interface SystemModuleProps {
  system: SystemInfo | null;
}

function formatSpeed(kbps: number): string {
  if (kbps >= 1024) {
    return `${(kbps / 1024).toFixed(1)} MB/s`;
  }
  return `${Math.round(kbps)} KB/s`;
}

export const SystemModule: React.FC<SystemModuleProps> = ({ system }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const timeStr = now.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateStr = now.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  if (!system) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-white/50">
        Leyendo sensores del sistema...
      </div>
    );
  }

  return (
    <div className="space-y-3 visio-fade-up">
      {/* Date & Time + Network banner */}
      <div className="flex items-center justify-between rounded-2xl border border-[#292D35]/80 bg-[#17191F]/80 px-3.5 py-2.5">
        <div>
          <div className="text-lg font-semibold tracking-tight tabular-nums text-white">
            {timeStr}
          </div>
          <div className="text-[11px] capitalize text-white/50">{dateStr}</div>
        </div>

        <div className="text-right">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
            {system.network.connected ? (
              <Wifi className="h-3.5 w-3.5 text-[#35D6C5]" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-rose-400" />
            )}
            <span className="max-w-[140px] truncate">
              {system.network.connected
                ? system.network.ssid || system.network.type
                : 'Desconectado'}
            </span>
            {system.network.connected && system.network.type === 'Wi-Fi' && system.network.signal > 0 && (
              <span className="text-[10px] text-white/45">{system.network.signal}%</span>
            )}
          </div>
          <div className="mt-1 flex items-center justify-end gap-2.5 text-[10px] tabular-nums text-white/55">
            <span className="inline-flex items-center gap-0.5 text-[#35D6C5]">
              <ArrowDown className="h-3 w-3" />
              {formatSpeed(system.network.downloadKbps)}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[#438AFF]">
              <ArrowUp className="h-3 w-3" />
              {formatSpeed(system.network.uploadKbps)}
            </span>
          </div>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 gap-2">
        {/* CPU */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center justify-between text-[10px] text-white/50">
            <span className="inline-flex items-center gap-1">
              <Cpu className="h-3 w-3 text-[#438AFF]" /> CPU
            </span>
            <span className="font-semibold tabular-nums text-white">{system.cpuPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#438AFF] to-[#35D6C5] transition-all duration-500"
              style={{ width: `${Math.min(100, system.cpuPercent)}%` }}
            />
          </div>
        </div>

        {/* RAM */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center justify-between text-[10px] text-white/50">
            <span className="inline-flex items-center gap-1">
              <MemoryStick className="h-3 w-3 text-[#35D6C5]" /> RAM
            </span>
            <span className="font-semibold tabular-nums text-white">{system.ramPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#35D6C5] to-[#438AFF] transition-all duration-500"
              style={{ width: `${Math.min(100, system.ramPercent)}%` }}
            />
          </div>
          <div className="mt-1 text-[9.5px] tabular-nums text-white/40">
            {system.ramUsedGb} / {system.ramTotalGb} GB
          </div>
        </div>

        {/* GPU */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center justify-between text-[10px] text-white/50">
            <span className="inline-flex items-center gap-1">
              <Monitor className="h-3 w-3 text-[#438AFF]" /> GPU
            </span>
            <span className="font-semibold tabular-nums text-white">
              {system.gpuPercent !== null ? `${system.gpuPercent}%` : 'N/D'}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#438AFF] transition-all duration-500"
              style={{ width: `${system.gpuPercent !== null ? Math.min(100, system.gpuPercent) : 0}%` }}
            />
          </div>
          <div className="mt-1 text-[9.5px] text-white/40">
            {system.gpuPercent !== null ? 'Motor 3D activo' : 'Sensor no expuesto'}
          </div>
        </div>

        {/* Temp */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center gap-1 text-[10px] text-white/50">
            <Thermometer className="h-3 w-3 text-amber-400" /> Temperatura
          </div>
          <div className="mt-1.5 text-sm font-semibold tabular-nums text-white">
            {system.cpuTempC !== null ? `${system.cpuTempC} °C` : 'N/D'}
          </div>
          <div className="text-[9.5px] text-white/40">
            {system.cpuTempC !== null ? 'Sensor ACPI' : 'Sin sensor ACPI'}
          </div>
        </div>

        {/* Battery */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center gap-1 text-[10px] text-white/50">
            {system.battery.isCharging ? (
              <BatteryCharging className="h-3 w-3 text-[#35D6C5]" />
            ) : (
              <Battery className="h-3 w-3 text-[#438AFF]" />
            )}
            Batería
          </div>
          <div className="mt-1.5 text-sm font-semibold tabular-nums text-white">
            {system.battery.hasBattery ? `${system.battery.percent}%` : 'AC'}
          </div>
          <div className="text-[9.5px] text-white/40">
            {system.battery.hasBattery
              ? system.battery.isCharging
                ? 'Cargando'
                : 'En batería'
              : 'Conectado'}
          </div>
        </div>

        {/* Disk */}
        <div className="rounded-xl border border-[#292D35]/75 bg-[#17191F]/70 p-2.5">
          <div className="flex items-center gap-1 text-[10px] text-white/50">
            <HardDrive className="h-3 w-3 text-[#35D6C5]" /> Disco {system.disk.letter}
          </div>
          <div className="mt-1.5 text-sm font-semibold tabular-nums text-white">
            {system.disk.freeGb} GB
          </div>
          <div className="text-[9.5px] text-white/40">
            Libres de {system.disk.totalGb} GB
          </div>
        </div>
      </div>
    </div>
  );
};
