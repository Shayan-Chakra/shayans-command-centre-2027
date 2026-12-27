import React from 'react';

export const IconSun: React.FC<{ className?: string }> = ({ className = 'i' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

export const IconMoon: React.FC<{ className?: string }> = ({ className = 'i' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
  </svg>
);

export const IconSliders: React.FC<{ className?: string }> = ({ className = 'i' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 8h16M4 16h16" />
    <circle cx="9" cy="8" r="2" fill="var(--bg)" />
    <circle cx="15" cy="16" r="2" fill="var(--bg)" />
  </svg>
);

export const IconChevronLeft: React.FC<{ className?: string }> = ({ className = 'i sm' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export const IconChevronRight: React.FC<{ className?: string }> = ({ className = 'i sm' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const IconPencil: React.FC<{ className?: string }> = ({ className = 'i sm' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

export const IconStar: React.FC<{ filled?: boolean; className?: string }> = ({
  filled = false,
  className = 'i sm',
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    aria-hidden="true"
    style={{ fill: filled ? 'currentColor' : 'none' }}
  >
    <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z" />
  </svg>
);

export const IconCheck: React.FC = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.5 6.5 11.5 12.5 4.8" />
  </svg>
);

export const WaterGlassSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg width="26" height="34" viewBox="0 0 26 34" aria-hidden="true">
    {filled && (
      <path
        d="M5.2 11.5 L20.8 11.5 L19.2 30.2 Q19 31.5 17.5 31.5 L8.5 31.5 Q7 31.5 6.8 30.2 Z"
        fill="var(--fitness)"
        opacity="0.88"
      />
    )}
    <path
      d="M3.5 3.5 L22.5 3.5 L19.6 30.4 Q19.4 32 17.8 32 L8.2 32 Q6.6 32 6.4 30.4 Z"
      fill="none"
      stroke="var(--muted)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const MoodFaceSvg: React.FC<{ level: 1 | 2 | 3 | 4 | 5 }> = ({ level }) => {
  const mouths: Record<number, string> = {
    1: 'M8.5 16.5 Q12 13 15.5 16.5',
    2: 'M9 15.8 Q12 14 15 15.8',
    3: 'M9 15.2 L15 15.2',
    4: 'M8.5 14.2 Q12 17.6 15.5 14.2',
    5: 'M8 13.5 Q12 18.5 16 13.5 Z',
  };
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <circle cx="9.2" cy="9.8" r="0.8" fill="currentColor" />
      <circle cx="14.8" cy="9.8" r="0.8" fill="currentColor" />
      <path d={mouths[level]} fill={level === 5 ? 'currentColor' : 'none'} opacity={level === 5 ? 0.2 : 1} />
      {level === 5 && <path d="M8 13.5 Q12 18.5 16 13.5" fill="none" />}
    </svg>
  );
};

export const PebbleCairnSvg: React.FC<{ litCount: number }> = ({ litCount }) => {
  // Bottom to top colors matching the reference cairn
  const activeColors = [
    'var(--fitness)', // bottom stone
    'var(--personal)', // 2nd stone
    '#EAE0C3', // 3rd stone (warm sand/cream)
    'var(--self)', // 4th stone
    'var(--home)', // top stone
  ];

  const stones = [
    { cx: 140, cy: 170, rx: 92, ry: 22, hiCx: 112, hiCy: 162, hiRx: 34, hiRy: 6 },
    { cx: 140, cy: 132, rx: 72, ry: 19, hiCx: 118, hiCy: 125, hiRx: 26, hiRy: 5 },
    { cx: 140, cy: 98, rx: 56, ry: 16, hiCx: 124, hiCy: 92, hiRx: 20, hiRy: 4 },
    { cx: 140, cy: 69, rx: 41, ry: 13.5, hiCx: 127, hiCy: 64, hiRx: 14, hiRy: 3.5 },
    { cx: 140, cy: 44, rx: 27, ry: 10.5, hiCx: 131, hiCy: 40, hiRx: 9, hiRy: 2.8 },
  ];

  return (
    <svg className="peb" viewBox="0 0 280 210" aria-hidden="true">
      <defs>
        <radialGradient id="cairnGlow" cx="50%" cy="55%" r="48%">
          <stop offset="0%" stopColor="var(--personal)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--personal)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="140" cy="110" r="96" fill="url(#cairnGlow)" />
      <ellipse cx="140" cy="193" rx="84" ry="5.5" fill="var(--line)" opacity="0.65" />
      {stones.map((s, idx) => {
        const isLit = idx < litCount;
        const fill = isLit ? activeColors[idx] : 'var(--stone)';
        return (
          <g key={idx}>
            <ellipse
              className="peb-stone"
              cx={s.cx}
              cy={s.cy}
              rx={s.rx}
              ry={s.ry}
              fill={fill}
            />
            <ellipse
              cx={s.hiCx}
              cy={s.hiCy}
              rx={s.hiRx}
              ry={s.hiRy}
              fill="#FFFFFF"
              opacity={isLit ? 0.28 : 0.22}
            />
          </g>
        );
      })}
    </svg>
  );
};
