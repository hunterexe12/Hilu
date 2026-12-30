import React from 'react';
import type { CyclePrediction, CyclePhaseId } from '../types';
import { PHASE_META } from '../utils/cycleEngine';

interface CycleRingProps {
  prediction: CyclePrediction;
  hideDetails?: boolean;
  onLogPeriod?: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const safeEnd = endAngle - startAngle >= 359.9 ? startAngle + 359.8 : endAngle;
  const start = polarToCartesian(cx, cy, r, safeEnd);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function CycleRing({ prediction, hideDetails = false, onLogPeriod }: CycleRingProps) {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const r = 122;
  const strokeWidth = 22;

  const totalDays = Math.max(18, prediction.weightedCycleLength || 28);
  const periodDays = Math.max(2, Math.min(Math.round(prediction.averagePeriodDuration || 5), totalDays - 10));
  const ovulationDay = Math.max(periodDays + 3, Math.round(totalDays - 14));
  const fertileStart = Math.max(periodDays + 1, ovulationDay - 4);
  const fertileEnd = Math.min(totalDays - 2, ovulationDay + 1);

  const dayToAngle = (day: number) => ((day - 1) / totalDays) * 360;
  const gap = 3;

  const segments: { id: CyclePhaseId; start: number; end: number; color: string; label: string; days: string }[] = [
    {
      id: 'menstrual',
      start: dayToAngle(1) + gap / 2,
      end: dayToAngle(periodDays + 1) - gap / 2,
      color: PHASE_META.menstrual.color,
      label: 'Menstrual',
      days: `Days 1–${periodDays}`,
    },
    {
      id: 'follicular',
      start: dayToAngle(periodDays + 1) + gap / 2,
      end: dayToAngle(fertileStart) - gap / 2,
      color: PHASE_META.follicular.color,
      label: 'Follicular',
      days: `Days ${periodDays + 1}–${fertileStart - 1}`,
    },
    {
      id: 'ovulation',
      start: dayToAngle(fertileStart) + gap / 2,
      end: dayToAngle(fertileEnd + 1) - gap / 2,
      color: PHASE_META.ovulation.color,
      label: 'Ovulation',
      days: `Days ${fertileStart}–${fertileEnd}`,
    },
    {
      id: 'luteal',
      start: dayToAngle(fertileEnd + 1) + gap / 2,
      end: 360 - gap / 2,
      color: PHASE_META.luteal.color,
      label: 'Luteal',
      days: `Days ${fertileEnd + 1}–${totalDays}`,
    },
  ];

  const clampedDay = prediction.currentCycleDay
    ? Math.min(totalDays, Math.max(1, prediction.currentCycleDay))
    : 1;
  const markerAngle = dayToAngle(clampedDay) + (360 / totalDays) * 0.5;
  const marker = polarToCartesian(cx, cy, r, markerAngle);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[300px] sm:max-w-[320px] aspect-square flex items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={
            prediction.hasData
              ? `Cycle ring showing Day ${prediction.currentCycleDay} in the ${prediction.currentPhaseLabel}`
              : 'Empty cycle visualization awaiting first period entry'
          }
        >
          {/* Soft ambient base track */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-rose-100/80 dark:text-plum-800/70"
          />

          {/* Phase arcs */}
          {segments.map((seg) => {
            if (seg.end <= seg.start) return null;
            const isActive = prediction.hasData && prediction.currentPhase === seg.id;
            return (
              <path
                key={seg.id}
                d={describeArc(cx, cy, r, seg.start, seg.end)}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                strokeLinecap="round"
                opacity={prediction.hasData ? (isActive ? 1 : 0.42) : 0.25}
                className="transition-all duration-300"
              />
            );
          })}

          {/* Subtle inner hairline ring */}
          <circle
            cx={cx}
            cy={cy}
            r={r - 24}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="2 6"
            className="text-plum-500/25 dark:text-rose-200/20"
          />

          {/* Current cycle day marker */}
          {prediction.hasData && (
            <g>
              <circle
                cx={marker.x}
                cy={marker.y}
                r={12}
                className="fill-[var(--surface-card)]"
              />
              <circle
                cx={marker.x}
                cy={marker.y}
                r={6.5}
                fill={PHASE_META[prediction.currentPhase].color}
              />
            </g>
          )}
        </svg>

        {/* Center editorial readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-14 pointer-events-none">
          {prediction.hasData ? (
            <>
              <span className="text-[11px] font-medium tracking-wide text-[var(--text-muted)] mb-1 max-w-[140px] leading-tight">
                {hideDetails ? 'Current status' : prediction.currentPhaseLabel.replace('Estimated ', 'Est. ')}
              </span>
              <div className="font-display text-5xl sm:text-[3.4rem] leading-none font-semibold text-[var(--text-primary)] tabular-nums tracking-tight">
                {hideDetails ? 'Active' : `Day ${prediction.currentCycleDay}`}
              </div>
              <p className="mt-2.5 text-[11px] sm:text-xs text-[var(--text-secondary)] leading-snug max-w-[155px] tabular-nums">
                {hideDetails
                  ? 'Discreet preview is turned on'
                  : prediction.daysUntilNextPeriod !== null && prediction.daysUntilNextPeriod >= 0
                  ? `${prediction.daysUntilNextPeriod} ${
                      prediction.daysUntilNextPeriod === 1 ? 'day' : 'days'
                    } until next period`
                  : 'Confirm next start date'}
              </p>
            </>
          ) : (
            <div className="pointer-events-auto flex flex-col items-center">
              <span className="text-xs font-medium text-[var(--text-muted)] mb-1">
                Your rhythm
              </span>
              <div className="font-display text-3xl text-[var(--text-primary)] leading-tight mb-3">
                Ready when you are
              </div>
              {onLogPeriod && (
                <button
                  type="button"
                  onClick={onLogPeriod}
                  className="px-4 py-2 rounded-full bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950 text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  Log first period
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Harmonious phase legend */}
      <div className="mt-5 w-full max-w-sm grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
        {segments.map((seg) => {
          const isCurrent = prediction.hasData && prediction.currentPhase === seg.id;
          return (
            <div
              key={seg.id}
              className={`flex items-center justify-between gap-2 py-1 border-b border-[var(--surface-border)] ${
                isCurrent ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{seg.label}</span>
              </span>
              {!hideDetails && (
                <span className="tabular-nums shrink-0 opacity-80">
                  {seg.days.replace('Days ', 'D')}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
