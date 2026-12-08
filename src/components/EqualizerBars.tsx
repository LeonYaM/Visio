import React from 'react';

interface EqualizerBarsProps {
  active: boolean;
  compact?: boolean;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({ active, compact = false }) => {
  const heightClass = compact ? 'h-3' : 'h-4';
  return (
    <div className={`inline-flex items-end gap-[2.5px] ${heightClass}`} aria-hidden="true">
      <span
        className={`w-[2.5px] rounded-full bg-gradient-to-t from-[#438AFF] to-[#35D6C5] transition-all duration-300 ${
          active ? 'visio-eq-1' : 'h-[28%] opacity-40'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-gradient-to-t from-[#438AFF] to-[#35D6C5] transition-all duration-300 ${
          active ? 'visio-eq-2' : 'h-[45%] opacity-40'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-gradient-to-t from-[#438AFF] to-[#35D6C5] transition-all duration-300 ${
          active ? 'visio-eq-3' : 'h-[32%] opacity-40'
        }`}
      />
      <span
        className={`w-[2.5px] rounded-full bg-gradient-to-t from-[#438AFF] to-[#35D6C5] transition-all duration-300 ${
          active ? 'visio-eq-4' : 'h-[22%] opacity-40'
        }`}
      />
    </div>
  );
};
