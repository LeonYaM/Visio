import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaState } from '../types';
import { EqualizerBars } from './EqualizerBars';

interface MediaModuleProps {
  media: MediaState;
  compact?: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const MediaModule: React.FC<MediaModuleProps> = ({ media, compact = false }) => {
  const [localPos, setLocalPos] = useState(media.positionSec);
  const [localVol, setLocalVol] = useState(media.volume);

  useEffect(() => {
    setLocalPos(media.positionSec);
  }, [media.positionSec, media.title]);

  useEffect(() => {
    setLocalVol(media.volume);
  }, [media.volume]);

  // Smoothly tick playback progress every second when playing
  useEffect(() => {
    if (!media.isPlaying || !media.hasSession || media.durationSec <= 0) return;
    const t = setInterval(() => {
      setLocalPos((p) => (p < media.durationSec ? p + 1 : p));
    }, 1000);
    return () => clearInterval(t);
  }, [media.isPlaying, media.hasSession, media.durationSec]);

  const handleAction = (
    action: 'play_pause' | 'next' | 'previous' | 'set_volume' | 'toggle_mute' | 'seek',
    value?: number
  ) => {
    void window.visioAPI.mediaAction(action, value);
  };

  if (!media.hasSession) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center visio-fade-up">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#292D35] bg-[#17191F] text-[#438AFF]">
          <Disc3 className="h-6 w-6 opacity-80" />
        </div>
        <p className="text-sm font-medium text-white/90">Sin reproducción activa</p>
        <p className="mt-1 max-w-[260px] text-xs text-white/45">
          Reproduce música o video en Spotify, YouTube Music, Chrome, Edge o VLC para controlarlo desde VISIO.
        </p>

        {/* System volume quick control even when no media is active */}
        <div className="mt-4 flex w-full max-w-[280px] items-center gap-2.5 rounded-xl border border-[#292D35]/80 bg-[#17191F]/80 px-3 py-2">
          <button
            onClick={() => handleAction('toggle_mute')}
            className="text-white/70 transition hover:text-[#35D6C5]"
            title={media.isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {media.isMuted || localVol === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={localVol}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLocalVol(v);
              handleAction('set_volume', v);
            }}
            className="visio-range flex-1"
          />
          <span className="w-8 text-right text-[11px] font-medium text-white/60">{localVol}%</span>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex w-full items-center gap-3 visio-fade-up">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#17191F]">
          {media.thumbnail ? (
            <img src={media.thumbnail} alt={media.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#438AFF]/30 to-[#35D6C5]/20">
              <Disc3 className="h-5 w-5 text-[#35D6C5]" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-white">{media.title}</span>
            <EqualizerBars active={media.isPlaying} compact />
          </div>
          <p className="truncate text-[11px] text-white/55">
            {media.artist || media.appName}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAction('previous');
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
            title="Anterior"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAction('play_pause');
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#438AFF] to-[#35D6C5] text-[#090A0D] shadow-[0_0_14px_rgba(67,138,255,0.45)] transition hover:scale-105"
            title={media.isPlaying ? 'Pausar' : 'Reproducir'}
          >
            {media.isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAction('next');
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
            title="Siguiente"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const pct = media.durationSec > 0 ? Math.min(100, (localPos / media.durationSec) * 100) : 0;

  return (
    <div className="space-y-3.5 visio-fade-up">
      {/* Header row with artwork + metadata */}
      <div className="flex items-center gap-3.5">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#17191F] shadow-lg">
          {media.thumbnail ? (
            <img src={media.thumbnail} alt={media.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#438AFF]/30 to-[#35D6C5]/25">
              <Disc3 className="h-8 w-8 text-[#35D6C5]" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#438AFF]/30 bg-[#438AFF]/15 px-2 py-0.5 text-[10px] font-medium text-[#7BB0FF]">
              {media.appName || 'Sesión multimedia'}
            </span>
            <EqualizerBars active={media.isPlaying} />
          </div>
          <h3 className="mt-1.5 truncate text-[15px] font-semibold text-white">
            {media.title}
          </h3>
          <p className="truncate text-xs text-white/60">
            {media.artist || 'Artista desconocido'}
            {media.album ? ` · ${media.album}` : ''}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-1">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={Math.max(1, media.durationSec)}
            value={media.durationSec > 0 ? Math.min(localPos, media.durationSec) : 0}
            disabled={!media.canSeek}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLocalPos(v);
              handleAction('seek', v);
            }}
            className="visio-range w-full disabled:opacity-40"
            style={{
              background:
                media.durationSec > 0
                  ? `linear-gradient(to right, #438AFF 0%, #35D6C5 ${pct}%, rgba(255,255,255,0.12) ${pct}%)`
                  : undefined,
            }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-medium tabular-nums text-white/45">
          <span>{formatTime(localPos)}</span>
          <span>{media.durationSec > 0 ? formatTime(media.durationSec) : 'En vivo / N/D'}</span>
        </div>
      </div>

      {/* Controls + Volume */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#292D35]/80 bg-[#17191F]/80 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleAction('previous')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
            title="Canción anterior"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleAction('play_pause')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#438AFF] to-[#35D6C5] text-[#090A0D] shadow-[0_0_18px_rgba(67,138,255,0.45)] transition hover:scale-105"
            title={media.isPlaying ? 'Pausar' : 'Reproducir'}
          >
            {media.isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-[1px] fill-current" />}
          </button>
          <button
            onClick={() => handleAction('next')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
            title="Canción siguiente"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 items-center gap-2 pl-2">
          <button
            onClick={() => handleAction('toggle_mute')}
            className="text-white/70 transition hover:text-[#35D6C5]"
            title={media.isMuted ? 'Activar volumen' : 'Silenciar'}
          >
            {media.isMuted || localVol === 0 ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={localVol}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLocalVol(v);
              handleAction('set_volume', v);
            }}
            className="visio-range flex-1"
          />
          <span className="w-8 text-right text-[11px] font-medium tabular-nums text-white/60">
            {localVol}%
          </span>
        </div>
      </div>
    </div>
  );
};
