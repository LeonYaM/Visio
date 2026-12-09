import React from 'react';
import { EyeStyleId } from '../types';

export interface EyeOptionMeta {
  id: EyeStyleId;
  name: string;
  category: 'VISIO' | 'Humano' | 'Reptil' | 'Felino' | 'Águila' | 'Auto';
  description: string;
}

export const EYE_STYLE_OPTIONS: EyeOptionMeta[] = [
  { id: 'visio', name: 'VISIO Clásico', category: 'VISIO', description: 'Óptica geométrica original' },
  { id: 'human-blue', name: 'Humano Azul', category: 'Humano', description: 'Iris azul océano brillante' },
  { id: 'human-green', name: 'Humano Verde', category: 'Humano', description: 'Iris verde esmeralda vivo' },
  { id: 'human-amber', name: 'Humano Ámbar', category: 'Humano', description: 'Iris miel dorado cálido' },
  { id: 'human-brown', name: 'Humano Castaño', category: 'Humano', description: 'Iris avellana profundo' },
  { id: 'human-violet', name: 'Humano Violeta', category: 'Humano', description: 'Iris violeta luminoso' },
  { id: 'reptile-emerald', name: 'Reptil Esmeralda', category: 'Reptil', description: 'Pupila vertical verde neón' },
  { id: 'reptile-crimson', name: 'Reptil Dragón', category: 'Reptil', description: 'Mirada volcánica carmesí' },
  { id: 'feline-gold', name: 'Felino Dorado', category: 'Felino', description: 'Ojos almendrados de pantera' },
  { id: 'eagle-fierce', name: 'Águila Real', category: 'Águila', description: 'Mirada penetrante de rapaz' },
];

export const CAR_BADGE_OPTIONS: EyeOptionMeta[] = [
  { id: 'car-audi', name: 'Cuatro Aros', category: 'Auto', description: 'Insignia de cuatro aros cromados' },
  { id: 'car-bmw', name: 'Hélice Azul', category: 'Auto', description: 'Emblema deportivo azul y blanco' },
  { id: 'car-mercedes', name: 'Estrella 3P', category: 'Auto', description: 'Estrella de tres puntas plateada' },
  { id: 'car-tesla', name: 'Escudo T', category: 'Auto', description: 'Emblema eléctrico futurista' },
  { id: 'car-ferrari', name: 'Escudo Racing', category: 'Auto', description: 'Escudo amarillo deportivo tricolor' },
  { id: 'car-lamborghini', name: 'Escudo Toro', category: 'Auto', description: 'Escudo dorado y negro de superdeportivo' },
];

interface VisioEyesLogoProps {
  variant?: 'color' | 'mono';
  eyeStyle?: EyeStyleId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  heightPx?: number;
  animated?: boolean;
  gaze?: { x: number; y: number } | null;
  withBadge?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { w: 34, h: 18 },
  sm: { w: 48, h: 25 },
  md: { w: 62, h: 32 },
  lg: { w: 88, h: 46 },
  xl: { w: 120, h: 62 },
};

const HUMAN_COLORS: Record<string, { outer: string; inner: string; ring: string }> = {
  'human-blue': { outer: '#1D4ED8', inner: '#60A5FA', ring: '#93C5FD' },
  'human-green': { outer: '#047857', inner: '#34D399', ring: '#6EE7B7' },
  'human-amber': { outer: '#B45309', inner: '#FBBF24', ring: '#FDE68A' },
  'human-brown': { outer: '#451A03', inner: '#92400E', ring: '#D97706' },
  'human-violet': { outer: '#5B21B6', inner: '#A78BFA', ring: '#DDD6FE' },
};

export const VisioEyesLogo: React.FC<VisioEyesLogoProps> = ({
  variant = 'color',
  eyeStyle = 'visio',
  size = 'sm',
  heightPx,
  animated = true,
  gaze = null,
  withBadge = false,
  className = '',
}) => {
  const base = SIZE_MAP[size];
  const h = heightPx ?? base.h;
  const w = heightPx ? Math.round(heightPx * (108 / 56)) : base.w;
  const uid = React.useId().replace(/:/g, '');
  const blinkCls = animated ? 'visio-eye-blink' : '';
  const hasLiveGaze = gaze !== null;
  const gazeCls = !hasLiveGaze && animated ? 'visio-eye-gaze' : '';
  const slitCls = animated ? 'visio-slit-pulse' : '';

  // Compute smooth SVG-space pupil translation when live cursor gaze is active
  const getGazeStyle = (maxX: number, maxY: number): React.CSSProperties | undefined => {
    if (!hasLiveGaze || !gaze) return undefined;
    const tx = (gaze.x * maxX).toFixed(2);
    const ty = (gaze.y * maxY).toFixed(2);
    return {
      transform: `translate(${tx}px, ${ty}px)`,
      transition: 'transform 80ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  };

  const renderEyes = () => {
    // 1. Original VISIO geometric eyes
    if (eyeStyle === 'visio') {
      const visioGaze = getGazeStyle(5.5, 9.0);
      return (
        <>
          <defs>
            <linearGradient id={`g-${uid}`} x1="18" y1="8" x2="102" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#438AFF" />
              <stop offset="100%" stopColor="#35D6C5" />
            </linearGradient>
          </defs>
          <g className={blinkCls}>
            <rect x="22" y="9" width="26" height="52" rx="13" fill={variant === 'color' ? `url(#g-${uid})` : '#FFFFFF'} />
            <g className={gazeCls} style={visioGaze}>
              <circle cx="35" cy="31" r="5" fill={variant === 'color' ? '#FFFFFF' : '#090A0D'} fillOpacity={0.95} />
              <circle cx="38" cy="27" r="1.8" fill={variant === 'color' ? '#FFFFFF' : '#438AFF'} fillOpacity={0.65} />
            </g>
          </g>
          <g className={blinkCls}>
            <rect x="72" y="9" width="26" height="52" rx="13" fill={variant === 'color' ? `url(#g-${uid})` : '#FFFFFF'} />
            <g className={gazeCls} style={visioGaze}>
              <circle cx="85" cy="31" r="5" fill={variant === 'color' ? '#FFFFFF' : '#090A0D'} fillOpacity={0.95} />
              <circle cx="88" cy="27" r="1.8" fill={variant === 'color' ? '#FFFFFF' : '#438AFF'} fillOpacity={0.65} />
            </g>
          </g>
        </>
      );
    }

    // 2-6. Human eyes (5 iris colors)
    if (eyeStyle in HUMAN_COLORS) {
      const palette = HUMAN_COLORS[eyeStyle];
      const humanGaze = getGazeStyle(7.5, 5.2);
      return (
        <>
          <defs>
            <radialGradient id={`h-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="28%" stopColor="#090A0D" />
              <stop offset="52%" stopColor={palette.inner} />
              <stop offset="85%" stopColor={palette.outer} />
              <stop offset="100%" stopColor="#090A0D" />
            </radialGradient>
            <clipPath id={`cl-${uid}`}>
              <path d="M10 35 Q33 10 56 35 Q33 60 10 35 Z" />
            </clipPath>
            <clipPath id={`cr-${uid}`}>
              <path d="M64 35 Q87 10 110 35 Q87 60 64 35 Z" />
            </clipPath>
          </defs>
          {/* Left human eye */}
          <g className={blinkCls}>
            <path d="M10 35 Q33 10 56 35 Q33 60 10 35 Z" fill="#F1F5F9" stroke="#334155" strokeWidth="1.8" />
            <g clipPath={`url(#cl-${uid})`}>
              <g className={gazeCls} style={humanGaze}>
                <circle cx="33" cy="35" r="14" fill={`url(#h-${uid})`} stroke={palette.ring} strokeWidth="0.9" strokeOpacity="0.6" />
                <circle cx="33" cy="35" r="6.2" fill="#050608" />
                <circle cx="37.5" cy="30.5" r="2.7" fill="#FFFFFF" fillOpacity="0.95" />
                <circle cx="29.5" cy="38.5" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
              </g>
            </g>
            <path d="M9 34 Q33 9 57 34" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
          {/* Right human eye */}
          <g className={blinkCls}>
            <path d="M64 35 Q87 10 110 35 Q87 60 64 35 Z" fill="#F1F5F9" stroke="#334155" strokeWidth="1.8" />
            <g clipPath={`url(#cr-${uid})`}>
              <g className={gazeCls} style={humanGaze}>
                <circle cx="87" cy="35" r="14" fill={`url(#h-${uid})`} stroke={palette.ring} strokeWidth="0.9" strokeOpacity="0.6" />
                <circle cx="87" cy="35" r="6.2" fill="#050608" />
                <circle cx="91.5" cy="30.5" r="2.7" fill="#FFFFFF" fillOpacity="0.95" />
                <circle cx="83.5" cy="38.5" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
              </g>
            </g>
            <path d="M63 34 Q87 9 111 34" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
        </>
      );
    }

    // 7-8. Reptile eyes (Emerald & Crimson Dragon)
    if (eyeStyle === 'reptile-emerald' || eyeStyle === 'reptile-crimson') {
      const isCrimson = eyeStyle === 'reptile-crimson';
      const c1 = isCrimson ? '#FDE047' : '#D9F99D';
      const c2 = isCrimson ? '#EF4444' : '#22C55E';
      const c3 = isCrimson ? '#7F1D1D' : '#14532D';
      const reptileGaze = getGazeStyle(7.0, 4.2);
      return (
        <>
          <defs>
            <radialGradient id={`r-${uid}`} cx="50%" cy="50%" r="55%">
              <stop offset="15%" stopColor={c1} />
              <stop offset="60%" stopColor={c2} />
              <stop offset="100%" stopColor={c3} />
            </radialGradient>
            <clipPath id={`rcl-${uid}`}>
              <path d="M10 30 Q34 10 56 38 Q33 56 10 30 Z" />
            </clipPath>
            <clipPath id={`rcr-${uid}`}>
              <path d="M110 30 Q86 10 64 38 Q87 56 110 30 Z" />
            </clipPath>
          </defs>
          {/* Left reptile eye */}
          <g className={blinkCls}>
            <path d="M10 30 Q34 10 56 38 Q33 56 10 30 Z" fill={`url(#r-${uid})`} stroke="#090A0D" strokeWidth="2.2" />
            <g clipPath={`url(#rcl-${uid})`}>
              <g className={gazeCls} style={reptileGaze}>
                <ellipse cx="34" cy="34" rx="3.4" ry="15" fill="#050608" className={slitCls} />
                <circle cx="38" cy="27" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
              </g>
            </g>
          </g>
          {/* Right reptile eye */}
          <g className={blinkCls}>
            <path d="M110 30 Q86 10 64 38 Q87 56 110 30 Z" fill={`url(#r-${uid})`} stroke="#090A0D" strokeWidth="2.2" />
            <g clipPath={`url(#rcr-${uid})`}>
              <g className={gazeCls} style={reptileGaze}>
                <ellipse cx="86" cy="34" rx="3.4" ry="15" fill="#050608" className={slitCls} />
                <circle cx="90" cy="27" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
              </g>
            </g>
          </g>
        </>
      );
    }

    // 9. Feline Gold
    if (eyeStyle === 'feline-gold') {
      const felineGaze = getGazeStyle(7.0, 4.5);
      return (
        <>
          <defs>
            <radialGradient id={`f-${uid}`} cx="50%" cy="48%" r="55%">
              <stop offset="20%" stopColor="#FEF08A" />
              <stop offset="62%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#78350F" />
            </radialGradient>
            <clipPath id={`fcl-${uid}`}>
              <path d="M9 26 Q35 12 56 40 Q31 58 9 26 Z" />
            </clipPath>
            <clipPath id={`fcr-${uid}`}>
              <path d="M111 26 Q85 12 64 40 Q89 58 111 26 Z" />
            </clipPath>
          </defs>
          {/* Left feline eye */}
          <g className={blinkCls}>
            <path d="M9 26 Q35 12 56 40 Q31 58 9 26 Z" fill={`url(#f-${uid})`} stroke="#090A0D" strokeWidth="2.4" />
            <g clipPath={`url(#fcl-${uid})`}>
              <g className={gazeCls} style={felineGaze}>
                <path d="M34 21 Q38.5 35 34 49 Q29.5 35 34 21 Z" fill="#050608" className={slitCls} />
                <circle cx="39" cy="28" r="2.6" fill="#FFFFFF" fillOpacity="0.92" />
              </g>
            </g>
          </g>
          {/* Right feline eye */}
          <g className={blinkCls}>
            <path d="M111 26 Q85 12 64 40 Q89 58 111 26 Z" fill={`url(#f-${uid})`} stroke="#090A0D" strokeWidth="2.4" />
            <g clipPath={`url(#fcr-${uid})`}>
              <g className={gazeCls} style={felineGaze}>
                <path d="M86 21 Q90.5 35 86 49 Q81.5 35 86 21 Z" fill="#050608" className={slitCls} />
                <circle cx="91" cy="28" r="2.6" fill="#FFFFFF" fillOpacity="0.92" />
              </g>
            </g>
          </g>
        </>
      );
    }

    // 11-16. Car Emblems / Badges
    if (eyeStyle === 'car-audi') {
      return (
        <>
          <defs>
            <linearGradient id={`ca-${uid}`} x1="10" y1="15" x2="110" y2="55" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
          <g stroke={`url(#ca-${uid})`} strokeWidth="4.2" fill="none">
            <circle cx="29" cy="35" r="14.5" />
            <circle cx="49.5" cy="35" r="14.5" />
            <circle cx="70.5" cy="35" r="14.5" />
            <circle cx="91" cy="35" r="14.5" />
          </g>
        </>
      );
    }

    if (eyeStyle === 'car-bmw') {
      return (
        <>
          <circle cx="60" cy="35" r="24" fill="#0B0D12" stroke="#CBD5E1" strokeWidth="3" />
          <circle cx="60" cy="35" r="17" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <path d="M60 35 L60 18 A17 17 0 0 0 43 35 Z" fill="#1D9BF0" />
          <path d="M60 35 L77 35 A17 17 0 0 1 60 52 Z" fill="#1D9BF0" />
          <line x1="43" y1="35" x2="77" y2="35" stroke="#0B0D12" strokeWidth="1.6" />
          <line x1="60" y1="18" x2="60" y2="52" stroke="#0B0D12" strokeWidth="1.6" />
        </>
      );
    }

    if (eyeStyle === 'car-mercedes') {
      return (
        <>
          <defs>
            <linearGradient id={`cm-${uid}`} x1="36" y1="11" x2="84" y2="59" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="35" r="24" fill="#090A0D" stroke={`url(#cm-${uid})`} strokeWidth="3.2" />
          <polygon points="60,12 63.5,32.5 81,46 60,38.5 39,46 56.5,32.5" fill={`url(#cm-${uid})`} />
        </>
      );
    }

    if (eyeStyle === 'car-tesla') {
      return (
        <>
          <path d="M34 17 Q60 10 86 17 L83 22 Q60 16 37 22 Z" fill="#EF4444" />
          <path d="M40 24 Q60 19 80 24 L74 29 Q66 26 63.5 29 L60 57 L56.5 29 Q54 26 46 29 Z" fill="#EF4444" />
        </>
      );
    }

    if (eyeStyle === 'car-ferrari') {
      return (
        <>
          <path d="M41 12 H79 V39 C79 51 60 60 60 60 C60 60 41 51 41 39 Z" fill="#FACC15" stroke="#18181B" strokeWidth="2.5" />
          <rect x="43" y="13.5" width="34" height="3.2" fill="#16A34A" />
          <rect x="43" y="16.7" width="34" height="2.8" fill="#FFFFFF" />
          <rect x="43" y="19.5" width="34" height="3.2" fill="#DC2626" />
          {/* Stylized prancing racing silhouette */}
          <path d="M55 48 L57 38 L52 34 L56 27 L63 26 L66 31 L62 35 L66 44 L62 49 L59 42 Z" fill="#090A0D" />
        </>
      );
    }

    if (eyeStyle === 'car-lamborghini') {
      return (
        <>
          <defs>
            <linearGradient id={`clm-${uid}`} x1="40" y1="10" x2="80" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M40 13 L60 10 L80 13 L77 42 L60 59 L43 42 Z" fill="#090A0D" stroke={`url(#clm-${uid})`} strokeWidth="2.8" />
          {/* Stylized golden bull horns & crest */}
          <path d="M49 26 Q54 34 60 32 Q66 34 71 26 Q68 38 60 46 Q52 38 49 26 Z" fill={`url(#clm-${uid})`} />
          <path d="M48 24 Q52 29 56 28 M72 24 Q68 29 64 28" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      );
    }

    // 10. Eagle Fierce
    const eagleGaze = getGazeStyle(6.8, 4.5);
    return (
      <>
        <defs>
          <radialGradient id={`e-${uid}`} cx="50%" cy="50%" r="52%">
            <stop offset="25%" stopColor="#FEF9C3" />
            <stop offset="65%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
          <clipPath id={`ecl-${uid}`}>
            <path d="M10 22 L55 34 Q42 54 18 46 Q9 38 10 22 Z" />
          </clipPath>
          <clipPath id={`ecr-${uid}`}>
            <path d="M110 22 L65 34 Q78 54 102 46 Q111 38 110 22 Z" />
          </clipPath>
        </defs>
        {/* Left eagle eye */}
        <g className={blinkCls}>
          <path d="M10 22 L55 34 Q42 54 18 46 Q9 38 10 22 Z" fill={`url(#e-${uid})`} stroke="#1E1B18" strokeWidth="2.4" />
          <g clipPath={`url(#ecl-${uid})`}>
            <g className={gazeCls} style={eagleGaze}>
              <circle cx="34" cy="36" r="7.5" fill="#050608" />
              <circle cx="37.5" cy="32.5" r="2.3" fill="#FFFFFF" fillOpacity="0.95" />
            </g>
          </g>
          <path d="M8 20 L57 34" stroke="#090A0D" strokeWidth="4" strokeLinecap="round" />
        </g>
        {/* Right eagle eye */}
        <g className={blinkCls}>
          <path d="M110 22 L65 34 Q78 54 102 46 Q111 38 110 22 Z" fill={`url(#e-${uid})`} stroke="#1E1B18" strokeWidth="2.4" />
          <g clipPath={`url(#ecr-${uid})`}>
            <g className={gazeCls} style={eagleGaze}>
              <circle cx="86" cy="36" r="7.5" fill="#050608" />
              <circle cx="89.5" cy="32.5" r="2.3" fill="#FFFFFF" fillOpacity="0.95" />
            </g>
          </g>
          <path d="M112 20 L63 34" stroke="#090A0D" strokeWidth="4" strokeLinecap="round" />
        </g>
      </>
    );
  };

  const eyesSvg = (
    <svg
      width={w}
      height={h}
      viewBox="6 7 108 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="VISIO"
    >
      {renderEyes()}
    </svg>
  );

  if (!withBadge) return eyesSvg;

  return (
    <div
      className="inline-flex items-center justify-center rounded-2xl border border-[#292D35] bg-gradient-to-br from-[#17191F] to-[#090A0D] shadow-[0_8px_28px_rgba(67,138,255,0.2)]"
      style={{
        padding: size === 'xl' ? '18px 22px' : size === 'lg' ? '12px 16px' : '7px 9px',
      }}
    >
      {eyesSvg}
    </div>
  );
};
