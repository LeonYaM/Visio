import React from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  ExternalLink,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { VisioNotification } from '../types';

interface NotificationsModuleProps {
  items: VisioNotification[];
  accessStatus: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  messaging: 'Mensajería',
  system: 'Sistema',
  media: 'Multimedia',
  productivity: 'Productividad',
  other: 'Otros',
};

function formatRelTime(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Ahora';
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  return new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

export const NotificationsModule: React.FC<NotificationsModuleProps> = ({
  items,
  accessStatus,
}) => {
  return (
    <div className="space-y-2.5 visio-fade-up">
      {/* Header actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-white/80">
            Historial ({items.length})
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              accessStatus === 'Allowed'
                ? 'bg-[#35D6C5]/15 text-[#35D6C5]'
                : 'bg-white/10 text-white/55'
            }`}
            title="Estado de integración con el Centro de Notificaciones de Windows"
          >
            {accessStatus === 'Allowed' ? 'Windows vinculado' : 'Modo respetuoso'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => void window.visioAPI.sendTestNotification('normal')}
            className="inline-flex items-center gap-1 rounded-lg border border-[#292D35] bg-[#17191F] px-2 py-1 text-[10px] text-white/75 transition hover:border-[#35D6C5]/50 hover:text-white"
            title="Probar notificación normal"
          >
            <Sparkles className="h-3 w-3 text-[#35D6C5]" /> Prueba
          </button>
          <button
            onClick={() => void window.visioAPI.sendTestNotification('important')}
            className="inline-flex items-center gap-1 rounded-lg border border-[#292D35] bg-[#17191F] px-2 py-1 text-[10px] text-white/75 transition hover:border-[#438AFF]/60 hover:text-white"
            title="Probar notificación importante"
          >
            <AlertTriangle className="h-3 w-3 text-[#438AFF]" /> Alerta
          </button>
          {items.length > 0 && (
            <>
              <button
                onClick={() => void window.visioAPI.markAllNotificationsRead()}
                className="rounded-lg p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white"
                title="Marcar todas como leídas"
              >
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => void window.visioAPI.clearNotifications()}
                className="rounded-lg p-1.5 text-white/55 transition hover:bg-rose-500/20 hover:text-rose-300"
                title="Limpiar historial"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* List */}
      <div className="visio-scroll max-h-[210px] space-y-1.5 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Bell className="mb-2 h-7 w-7 text-white/25" />
            <p className="text-xs font-medium text-white/70">Sin notificaciones recientes</p>
            <p className="mt-1 max-w-[280px] text-[11px] text-white/40">
              Las notificaciones de Windows y eventos del sistema aparecerán aquí sin duplicar alertas innecesarias.
            </p>
          </div>
        ) : (
          items.map((n) => {
            const isImportant = n.priority === 'important';
            return (
              <div
                key={n.id}
                onClick={() => void window.visioAPI.openNotificationApp(n.appName, n.appUserModelId)}
                title={`Abrir ${n.appName}`}
                className={`group flex cursor-pointer items-start justify-between gap-2.5 rounded-xl border p-2.5 transition ${
                  isImportant
                    ? 'border-[#438AFF]/45 bg-[#438AFF]/10 hover:border-[#438AFF]/80'
                    : 'border-[#292D35]/75 bg-[#17191F]/75 hover:border-white/25'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {!n.read && (
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          isImportant ? 'bg-[#438AFF]' : 'bg-[#35D6C5]'
                        }`}
                      />
                    )}
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                      {n.appName}
                    </span>
                    <span className="text-[10px] text-white/30">·</span>
                    <span className="text-[10px] text-white/40">
                      {CATEGORY_LABELS[n.category] || 'Otros'}
                    </span>
                    {isImportant && (
                      <span className="rounded bg-[#438AFF]/25 px-1.5 py-0.2 text-[9px] font-semibold text-[#8CB8FF]">
                        Importante
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">{n.title}</p>
                  {n.body && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/60">
                      {n.body}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="text-[10px] tabular-nums text-white/40">
                    {formatRelTime(n.timestamp)}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void window.visioAPI.openNotificationApp(n.appName, n.appUserModelId);
                      }}
                      className="rounded-md p-1 text-white/45 opacity-0 transition hover:bg-white/10 hover:text-[#35D6C5] group-hover:opacity-100"
                      title={`Abrir ${n.appName}`}
                    >
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void window.visioAPI.muteApp(n.appName);
                      }}
                      className="rounded-md p-1 text-white/35 opacity-0 transition hover:bg-white/10 hover:text-amber-300 group-hover:opacity-100"
                      title={`Silenciar notificaciones de ${n.appName}`}
                    >
                      <BellOff className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
