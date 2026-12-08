import React, { useEffect, useState } from 'react';
import { VisioEyesLogo } from '../components/VisioEyesLogo';
import { EyeStyleId } from '../types';

export const SplashView: React.FC = () => {
  const [eyeStyle, setEyeStyle] = useState<EyeStyleId>('visio');

  useEffect(() => {
    document.title = '';
    void window.visioAPI.getSettings().then((s) => {
      setEyeStyle(s.personalization.eyeStyle);
    });
  }, []);

  return (
    <div className="flex h-full w-full items-center justify-center bg-transparent p-3">
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[28px] border border-[#292D35] bg-gradient-to-b from-[#17191F] via-[#090A0D] to-[#090A0D] shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
        <div className="pointer-events-none absolute -top-16 h-44 w-44 rounded-full bg-[#438AFF]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 h-44 w-44 rounded-full bg-[#35D6C5]/15 blur-3xl" />

        <VisioEyesLogo variant="color" eyeStyle={eyeStyle} size="lg" animated withBadge />

        <h1 className="mt-5 text-xl font-bold tracking-[0.26em] text-white">VISIO</h1>
        <p className="mt-1 text-xs text-white/55">Dynamic Island inteligente para Windows</p>

        <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-[#292D35]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#438AFF] to-[#35D6C5]" />
        </div>
        <span className="mt-2.5 text-[10px] text-white/35">Iniciando módulos del sistema...</span>
      </div>
    </div>
  );
};
