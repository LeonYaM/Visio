import React, { useEffect, useRef, useState } from 'react';
import { EyeStyleId } from '../types';

export interface EyeOptionMeta {
  id: EyeStyleId;
  name: string;
  category: 'VISIO' | 'Humano' | 'Reptil' | 'Felino' | 'Águila' | 'Auto' | 'Emoción' | 'Animalito';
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
  { id: 'car-audi', name: 'Cuatro Aros', category: 'Auto', description: 'Salta al mover el mouse' },
  { id: 'car-bmw', name: 'Hélice Azul', category: 'Auto', description: 'Salta al mover el mouse' },
  { id: 'car-mercedes', name: 'Estrella 3P', category: 'Auto', description: 'Salta al mover el mouse' },
  { id: 'car-tesla', name: 'Escudo T', category: 'Auto', description: 'Salta al mover el mouse' },
  { id: 'car-ferrari', name: 'Escudo Racing', category: 'Auto', description: 'Salta al mover el mouse' },
  { id: 'car-lamborghini', name: 'Escudo Toro', category: 'Auto', description: 'Salta al mover el mouse' },
];

export const FACE_EMOTION_OPTIONS: EyeOptionMeta[] = [
  { id: 'face-happy', name: 'Feliz', category: 'Emoción', description: 'Sonrisa alegre que sigue el mouse' },
  { id: 'face-cool', name: 'Cool', category: 'Emoción', description: 'Gafas con reflejo que sigue el mouse' },
  { id: 'face-surprised', name: 'Sorprendido', category: 'Emoción', description: 'Ojos abiertos siguiendo el cursor' },
  { id: 'face-love', name: 'Enamorado', category: 'Emoción', description: 'Corazones siguiendo el mouse' },
  { id: 'face-cheeky', name: 'Pícaro', category: 'Emoción', description: 'Mirada traviesa siguiendo el cursor' },
  { id: 'face-sleepy', name: 'Relajado', category: 'Emoción', description: 'Expresión tranquila siguiendo el mouse' },
];

export const ANIMAL_FACE_OPTIONS: EyeOptionMeta[] = [
  { id: 'animal-cat', name: 'Gatito', category: 'Animalito', description: 'Gatito que sigue el mouse' },
  { id: 'animal-dog', name: 'Perrito', category: 'Animalito', description: 'Perrito simpático que sigue el mouse' },
  { id: 'animal-fox', name: 'Zorrito', category: 'Animalito', description: 'Zorrito astuto que sigue el mouse' },
  { id: 'animal-panda', name: 'Panda', category: 'Animalito', description: 'Osito panda que sigue el mouse' },
  { id: 'animal-owl', name: 'Búho', category: 'Animalito', description: 'Búho observador que sigue el mouse' },
  { id: 'animal-frog', name: 'Ranita', category: 'Animalito', description: 'Ranita feliz que sigue el mouse' },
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
  const isCarStyle = eyeStyle.startsWith('car-');

  // Hop / bounce state for car badges whenever the mouse moves
  const [carHop, setCarHop] = useState<{ y: number; rot: number; scale: number }>({
    y: 0,
    rot: 0,
    scale: 1,
  });
  const prevGazeRef = useRef<{ x: number; y: number } | null>(null);
  const hopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isCarStyle || !gaze) return;
    const prev = prevGazeRef.current;
    prevGazeRef.current = gaze;
    if (!prev) return;
    const dx = gaze.x - prev.x;
    const dy = gaze.y - prev.y;
    if (Math.hypot(dx, dy) > 0.035) {
      const tilt = Math.max(-10, Math.min(10, dx * 28));
      setCarHop({ y: -5.5, rot: tilt, scale: 1.09 });
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
      hopTimerRef.current = window.setTimeout(() => {
        setCarHop({ y: 0, rot: 0, scale: 1 });
      }, 150);
    }
  }, [gaze, isCarStyle]);

  useEffect(() => {
    return () => {
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    };
  }, []);

  const carHopStyle: React.CSSProperties | undefined = isCarStyle
    ? {
        transformBox: 'fill-box',
        transformOrigin: 'center',
        transform: `translateY(${carHop.y}px) rotate(${carHop.rot.toFixed(1)}deg) scale(${carHop.scale})`,
        transition: 'transform 160ms cubic-bezier(0.22, 1.5, 0.36, 1)',
      }
    : undefined;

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

    // 11-16. Car Emblems / Badges (hop dynamically when the mouse moves!)
    if (eyeStyle === 'car-audi') {
      return (
        <g style={carHopStyle}>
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
        </g>
      );
    }

    if (eyeStyle === 'car-bmw') {
      return (
        <g style={carHopStyle}>
          <circle cx="60" cy="35" r="24" fill="#0B0D12" stroke="#CBD5E1" strokeWidth="3" />
          <circle cx="60" cy="35" r="17" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
          <path d="M60 35 L60 18 A17 17 0 0 0 43 35 Z" fill="#1D9BF0" />
          <path d="M60 35 L77 35 A17 17 0 0 1 60 52 Z" fill="#1D9BF0" />
          <line x1="43" y1="35" x2="77" y2="35" stroke="#0B0D12" strokeWidth="1.6" />
          <line x1="60" y1="18" x2="60" y2="52" stroke="#0B0D12" strokeWidth="1.6" />
        </g>
      );
    }

    if (eyeStyle === 'car-mercedes') {
      return (
        <g style={carHopStyle}>
          <defs>
            <linearGradient id={`cm-${uid}`} x1="36" y1="11" x2="84" y2="59" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="35" r="24" fill="#090A0D" stroke={`url(#cm-${uid})`} strokeWidth="3.2" />
          <polygon points="60,12 63.5,32.5 81,46 60,38.5 39,46 56.5,32.5" fill={`url(#cm-${uid})`} />
        </g>
      );
    }

    if (eyeStyle === 'car-tesla') {
      return (
        <g style={carHopStyle}>
          <path d="M34 17 Q60 10 86 17 L83 22 Q60 16 37 22 Z" fill="#EF4444" />
          <path d="M40 24 Q60 19 80 24 L74 29 Q66 26 63.5 29 L60 57 L56.5 29 Q54 26 46 29 Z" fill="#EF4444" />
        </g>
      );
    }

    if (eyeStyle === 'car-ferrari') {
      return (
        <g style={carHopStyle}>
          <path d="M41 12 H79 V39 C79 51 60 60 60 60 C60 60 41 51 41 39 Z" fill="#FACC15" stroke="#18181B" strokeWidth="2.5" />
          <rect x="43" y="13.5" width="34" height="3.2" fill="#16A34A" />
          <rect x="43" y="16.7" width="34" height="2.8" fill="#FFFFFF" />
          <rect x="43" y="19.5" width="34" height="3.2" fill="#DC2626" />
          <path d="M55 48 L57 38 L52 34 L56 27 L63 26 L66 31 L62 35 L66 44 L62 49 L59 42 Z" fill="#090A0D" />
        </g>
      );
    }

    if (eyeStyle === 'car-lamborghini') {
      return (
        <g style={carHopStyle}>
          <defs>
            <linearGradient id={`clm-${uid}`} x1="40" y1="10" x2="80" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M40 13 L60 10 L80 13 L77 42 L60 59 L43 42 Z" fill="#090A0D" stroke={`url(#clm-${uid})`} strokeWidth="2.8" />
          <path d="M49 26 Q54 34 60 32 Q66 34 71 26 Q68 38 60 46 Q52 38 49 26 Z" fill={`url(#clm-${uid})`} />
          <path d="M48 24 Q52 29 56 28 M72 24 Q68 29 64 28" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    // 17-22. Emotion Faces (follow the mouse!)
    if (eyeStyle.startsWith('face-')) {
      const fGaze = getGazeStyle(4.2, 3.2);
      const faceFill =
        eyeStyle === 'face-love'
          ? '#FDE047'
          : eyeStyle === 'face-cool'
            ? '#38BDF8'
            : eyeStyle === 'face-surprised'
              ? '#FBBF24'
              : eyeStyle === 'face-sleepy'
                ? '#A78BFA'
                : '#FACC15';
      return (
        <>
          <circle cx="60" cy="35" r="24" fill={faceFill} stroke="#18181B" strokeWidth="2" />
          {eyeStyle === 'face-cool' ? (
            <>
              <rect x="40" y="24" width="17" height="11" rx="3.5" fill="#090A0D" />
              <rect x="63" y="24" width="17" height="11" rx="3.5" fill="#090A0D" />
              <line x1="57" y1="28.5" x2="63" y2="28.5" stroke="#090A0D" strokeWidth="2.5" />
              <g className={gazeCls} style={fGaze}>
                <rect x="44" y="27" width="6" height="3" rx="1.5" fill="#35D6C5" fillOpacity="0.85" />
                <rect x="67" y="27" width="6" height="3" rx="1.5" fill="#35D6C5" fillOpacity="0.85" />
              </g>
              <path d="M51 45 Q60 51 69 44" stroke="#090A0D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : eyeStyle === 'face-love' ? (
            <>
              <g className={gazeCls} style={fGaze}>
                <path d="M49 33 C49 33 43 29 43 25.5 C43 23.5 45 22.5 46.8 23.8 C48 24.6 49 26 49 26 C49 26 50 24.6 51.2 23.8 C53 22.5 55 23.5 55 25.5 C55 29 49 33 49 33 Z" fill="#EF4444" />
                <path d="M71 33 C71 33 65 29 65 25.5 C65 23.5 67 22.5 68.8 23.8 C70 24.6 71 26 71 26 C71 26 72 24.6 73.2 23.8 C75 22.5 77 23.5 77 25.5 C77 29 71 33 71 33 Z" fill="#EF4444" />
              </g>
              <path d="M49 43 Q60 53 71 43" stroke="#090A0D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <g className={blinkCls}>
                <circle cx="50" cy="30" r="6.2" fill="#FFFFFF" />
                <circle cx="70" cy="30" r="6.2" fill="#FFFFFF" />
                <g className={gazeCls} style={fGaze}>
                  <circle cx="50" cy="30" r="3.2" fill="#090A0D" />
                  <circle cx="51.4" cy="28.6" r="1.1" fill="#FFFFFF" />
                  <circle cx="70" cy="30" r="3.2" fill="#090A0D" />
                  <circle cx="71.4" cy="28.6" r="1.1" fill="#FFFFFF" />
                </g>
                {eyeStyle === 'face-sleepy' && (
                  <>
                    <path d="M43 28 H57" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M63 28 H77" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
                  </>
                )}
              </g>
              {eyeStyle === 'face-surprised' ? (
                <ellipse cx="60" cy="46" rx="4.5" ry="6" fill="#090A0D" />
              ) : eyeStyle === 'face-cheeky' ? (
                <>
                  <path d="M50 44 Q61 50 70 42" stroke="#090A0D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                  <path d="M63 46 Q67 52 70 46" fill="#F43F5E" />
                </>
              ) : eyeStyle === 'face-sleepy' ? (
                <path d="M53 46 Q60 49 67 46" stroke="#090A0D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M49 43 Q60 53 71 43" stroke="#090A0D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              )}
            </>
          )}
        </>
      );
    }

    // 23-28. Cute Animal Faces (follow the mouse!)
    if (eyeStyle.startsWith('animal-')) {
      const aGaze = getGazeStyle(3.8, 3.0);
      if (eyeStyle === 'animal-cat') {
        return (
          <>
            <polygon points="39,26 42,10 54,19" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
            <polygon points="81,26 78,10 66,19" fill="#F59E0B" stroke="#18181B" strokeWidth="2" />
            <circle cx="60" cy="37" r="21" fill="#FBBF24" stroke="#18181B" strokeWidth="2" />
            <g className={blinkCls}>
              <circle cx="51" cy="34" r="5.5" fill="#FFFFFF" />
              <circle cx="69" cy="34" r="5.5" fill="#FFFFFF" />
              <g className={gazeCls} style={aGaze}>
                <circle cx="51" cy="34" r="3" fill="#090A0D" />
                <circle cx="69" cy="34" r="3" fill="#090A0D" />
                <circle cx="52.2" cy="32.8" r="1" fill="#FFFFFF" />
                <circle cx="70.2" cy="32.8" r="1" fill="#FFFFFF" />
              </g>
            </g>
            <polygon points="57.5,41 62.5,41 60,44" fill="#F43F5E" />
            <path d="M55 46 Q58 49 60 45 Q62 49 65 46" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </>
        );
      }
      if (eyeStyle === 'animal-dog') {
        return (
          <>
            <ellipse cx="38" cy="34" rx="7" ry="14" fill="#92400E" stroke="#18181B" strokeWidth="2" />
            <ellipse cx="82" cy="34" rx="7" ry="14" fill="#92400E" stroke="#18181B" strokeWidth="2" />
            <circle cx="60" cy="36" r="21" fill="#D97706" stroke="#18181B" strokeWidth="2" />
            <ellipse cx="60" cy="44" rx="10" ry="7" fill="#FEF3C7" />
            <g className={blinkCls}>
              <circle cx="51" cy="32" r="5.5" fill="#FFFFFF" />
              <circle cx="69" cy="32" r="5.5" fill="#FFFFFF" />
              <g className={gazeCls} style={aGaze}>
                <circle cx="51" cy="32" r="3" fill="#090A0D" />
                <circle cx="69" cy="32" r="3" fill="#090A0D" />
                <circle cx="52.2" cy="30.8" r="1" fill="#FFFFFF" />
                <circle cx="70.2" cy="30.8" r="1" fill="#FFFFFF" />
              </g>
            </g>
            <ellipse cx="60" cy="41" rx="4" ry="2.8" fill="#18181B" />
            <path d="M56 46 Q60 50 64 46" stroke="#18181B" strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        );
      }
      if (eyeStyle === 'animal-fox') {
        return (
          <>
            <polygon points="37,28 41,9 54,20" fill="#EA580C" stroke="#18181B" strokeWidth="2" />
            <polygon points="83,28 79,9 66,20" fill="#EA580C" stroke="#18181B" strokeWidth="2" />
            <path d="M38 32 Q60 14 82 32 L60 57 Z" fill="#F97316" stroke="#18181B" strokeWidth="2" />
            <path d="M46 42 L60 56 L74 42 Q60 36 46 42 Z" fill="#FFF7ED" />
            <g className={blinkCls}>
              <circle cx="51" cy="33" r="5" fill="#FFFFFF" />
              <circle cx="69" cy="33" r="5" fill="#FFFFFF" />
              <g className={gazeCls} style={aGaze}>
                <circle cx="51" cy="33" r="2.8" fill="#090A0D" />
                <circle cx="69" cy="33" r="2.8" fill="#090A0D" />
              </g>
            </g>
            <circle cx="60" cy="52" r="3.2" fill="#090A0D" />
          </>
        );
      }
      if (eyeStyle === 'animal-panda') {
        return (
          <>
            <circle cx="43" cy="18" r="7.5" fill="#18181B" />
            <circle cx="77" cy="18" r="7.5" fill="#18181B" />
            <circle cx="60" cy="37" r="21" fill="#F8FAFC" stroke="#18181B" strokeWidth="2" />
            <ellipse cx="50" cy="34" rx="7" ry="8.5" transform="rotate(-15 50 34)" fill="#18181B" />
            <ellipse cx="70" cy="34" rx="7" ry="8.5" transform="rotate(15 70 34)" fill="#18181B" />
            <g className={blinkCls}>
              <circle cx="50.5" cy="33.5" r="4" fill="#FFFFFF" />
              <circle cx="69.5" cy="33.5" r="4" fill="#FFFFFF" />
              <g className={gazeCls} style={aGaze}>
                <circle cx="50.5" cy="33.5" r="2.2" fill="#090A0D" />
                <circle cx="69.5" cy="33.5" r="2.2" fill="#090A0D" />
              </g>
            </g>
            <ellipse cx="60" cy="43" rx="3.8" ry="2.5" fill="#18181B" />
            <path d="M55 47 Q60 51 65 47" stroke="#18181B" strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        );
      }
      if (eyeStyle === 'animal-owl') {
        return (
          <>
            <circle cx="60" cy="36" r="22" fill="#78350F" stroke="#18181B" strokeWidth="2" />
            <circle cx="50" cy="33" r="9.5" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
            <circle cx="70" cy="33" r="9.5" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
            <g className={blinkCls}>
              <g className={gazeCls} style={aGaze}>
                <circle cx="50" cy="33" r="4.5" fill="#090A0D" />
                <circle cx="70" cy="33" r="4.5" fill="#090A0D" />
                <circle cx="51.6" cy="31.4" r="1.5" fill="#FFFFFF" />
                <circle cx="71.6" cy="31.4" r="1.5" fill="#FFFFFF" />
              </g>
            </g>
            <polygon points="56,41 64,41 60,48" fill="#FACC15" stroke="#18181B" strokeWidth="1.5" />
          </>
        );
      }
      // animal-frog
      return (
        <>
          <circle cx="46" cy="21" r="9.5" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <circle cx="74" cy="21" r="9.5" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <ellipse cx="60" cy="40" rx="23" ry="17" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <g className={blinkCls}>
            <circle cx="46" cy="21" r="6" fill="#FFFFFF" />
            <circle cx="74" cy="21" r="6" fill="#FFFFFF" />
            <g className={gazeCls} style={aGaze}>
              <circle cx="46" cy="21" r="3.2" fill="#090A0D" />
              <circle cx="74" cy="21" r="3.2" fill="#090A0D" />
              <circle cx="47.2" cy="19.8" r="1" fill="#FFFFFF" />
              <circle cx="75.2" cy="19.8" r="1" fill="#FFFFFF" />
            </g>
          </g>
          <path d="M47 43 Q60 52 73 43" stroke="#14532D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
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
