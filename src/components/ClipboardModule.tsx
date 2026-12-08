import React, { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ClipboardItem, VisioSettings } from '../types';

interface ClipboardModuleProps {
  items: ClipboardItem[];
  settings: VisioSettings;
}

export const ClipboardModule: React.FC<ClipboardModuleProps> = ({ items, settings }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string) => {
    const ok = await window.visioAPI.copyClipboardItem(id);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400);
    }
  };

  const toggleHistory = () => {
    void window.visioAPI.updateSettings({
      clipboard: {
        ...settings.clipboard,
        historyEnabled: !settings.clipboard.historyEnabled,
      },
    });
  };

  return (
    <div className="space-y-2.5 visio-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#35D6C5]/30 bg-[#35D6C5]/10 px-2 py-0.5 text-[10px] font-medium text-[#35D6C5]">
            <ShieldCheck className="h-3 w-3" />
            {settings.clipboard.protectSensitive ? 'Privacidad activa' : 'Protección básica'}
          </span>
          <button
            onClick={toggleHistory}
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
              settings.clipboard.historyEnabled
                ? 'bg-[#438AFF]/15 text-[#7BB0FF] hover:bg-[#438AFF]/25'
                : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            {settings.clipboard.historyEnabled ? 'Historial: Activo' : 'Historial: Pausado'}
          </button>
        </div>

        {items.length > 0 && (
          <button
            onClick={() => void window.visioAPI.clearClipboard()}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] text-white/55 transition hover:bg-rose-500/20 hover:text-rose-300"
          >
            <Trash2 className="h-3 w-3" /> Vaciar
          </button>
        )}
      </div>

      {/* Items */}
      <div className="visio-scroll max-h-[210px] space-y-1.5 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <ClipboardCopy className="mb-2 h-7 w-7 text-white/25" />
            <p className="text-xs font-medium text-white/70">Portapapeles vacío</p>
            <p className="mt-1 max-w-[290px] text-[11px] text-white/40">
              Copia texto, enlaces o imágenes con Ctrl+C. Las contraseñas y apps excluidas se protegen automáticamente.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => void handleCopy(item.id)}
                className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#292D35]/75 bg-[#17191F]/75 p-2 transition hover:border-[#438AFF]/45 hover:bg-[#17191F]"
              >
                {/* Type icon or image thumbnail */}
                {item.type === 'image' ? (
                  <img
                    src={item.content}
                    alt="Captura copiada"
                    className="h-10 w-12 shrink-0 rounded-lg border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[#35D6C5]">
                    {item.type === 'link' ? (
                      <Link2 className="h-4 w-4 text-[#438AFF]" />
                    ) : (
                      <FileText className="h-4 w-4 text-[#35D6C5]" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-white/45">
                      {item.type === 'link' ? 'Enlace' : item.type === 'image' ? 'Imagen' : 'Texto'}
                    </span>
                    <span className="text-[10px] text-white/25">·</span>
                    <span className="truncate text-[10px] text-white/40">{item.sourceApp}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-white/90">{item.preview}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {item.type === 'link' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.visioAPI.openExternal(item.content.trim());
                      }}
                      className="rounded-lg p-1.5 text-white/45 transition hover:bg-white/10 hover:text-[#438AFF]"
                      title="Abrir enlace"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <span
                    className={`rounded-lg p-1.5 transition ${
                      isCopied
                        ? 'bg-[#35D6C5]/20 text-[#35D6C5]'
                        : 'text-white/45 group-hover:text-white'
                    }`}
                    title="Copiar nuevamente"
                  >
                    {isCopied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void window.visioAPI.deleteClipboardItem(item.id);
                    }}
                    className="rounded-lg p-1.5 text-white/35 opacity-0 transition hover:bg-rose-500/20 hover:text-rose-300 group-hover:opacity-100"
                    title="Eliminar elemento"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
