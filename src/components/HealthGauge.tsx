import React from 'react';

interface HealthGaugeProps {
  score: number;
  size?: number;
}

export const HealthGauge: React.FC<HealthGaugeProps> = ({ score, size = 180 }) => {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let colorClass = 'text-emerald-400 stroke-emerald-400';
  let glowColor = 'rgba(16, 185, 129, 0.25)';
  let label = 'Excelente';

  if (score < 50) {
    colorClass = 'text-rose-500 stroke-rose-500';
    glowColor = 'rgba(244, 63, 94, 0.25)';
    label = 'Atenção Crítica';
  } else if (score < 75) {
    colorClass = 'text-amber-400 stroke-amber-400';
    glowColor = 'rgba(251, 191, 36, 0.25)';
    label = 'Requer Ajustes';
  } else if (score < 90) {
    colorClass = 'text-cyan-400 stroke-cyan-400';
    glowColor = 'rgba(6, 182, 212, 0.25)';
    label = 'Bom Estado';
  }

  return (
    <div className="relative flex flex-col items-center justify-center select-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Animated Progress Ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          className={`${colorClass} transition-all duration-1000 ease-out`}
          style={{
            filter: `drop-shadow(0 0 10px ${glowColor})`,
          }}
        />
      </svg>

      {/* Center Score Display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
          {score}
        </span>
        <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase mt-0.5">
          {label}
        </span>
        <span className="text-[9px] text-slate-500 font-mono">
          Escala 0-100
        </span>
      </div>
    </div>
  );
};
