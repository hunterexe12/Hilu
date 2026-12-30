import type {
  ConfidenceLevel,
  CyclePhaseId,
  CyclePrediction,
  DailyLog,
  DateFormatOption,
  MenstrualCycle,
} from '../types';

export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function formatIsoUTC(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  if (!dt) return '';
  dt.setUTCDate(dt.getUTCDate() + Math.round(days));
  return formatIsoUTC(dt);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDisplayDate(
  iso: string,
  format: DateFormatOption = 'MM/DD/YYYY'
): string {
  const dt = parseIsoDate(iso);
  if (!dt) return '—';
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  if (format === 'DD/MM/YYYY') return `${d}/${m}/${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${m}/${d}/${y}`;
}

export function formatPrettyDate(iso: string): string {
  const dt = parseIsoDate(iso);
  if (!dt) return 'Not yet recorded';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFullPrettyDate(iso: string): string {
  const dt = parseIsoDate(iso);
  if (!dt) return '—';
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function sortCyclesAsc(cycles: MenstrualCycle[]): MenstrualCycle[] {
  return [...cycles]
    .filter((c) => Boolean(parseIsoDate(c.startDate)))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function getCycleDurationDays(cycle: MenstrualCycle): number | null {
  if (!cycle.endDate || !parseIsoDate(cycle.endDate)) return null;
  const diff = diffDaysIso(cycle.startDate, cycle.endDate) + 1;
  if (diff < 1 || diff > 21) return null;
  return diff;
}

export function computeWeightedAverage(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  // Give progressively stronger weight to more recent cycles while keeping older context
  // Using mild linear recency weighting: oldest = 1.0, newest = 1 + 0.35*(n-1)
  let weightedSum = 0;
  let totalWeight = 0;
  values.forEach((val, idx) => {
    const weight = 1 + idx * 0.35;
    weightedSum += val * weight;
    totalWeight += weight;
  });
  return weightedSum / totalWeight;
}

export function computeStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

export const PHASE_META: Record<
  CyclePhaseId,
  { label: string; description: string; color: string; softBg: string }
> = {
  menstrual: {
    label: 'Menstrual phase',
    description:
      'A restorative time to slow down, stay warm, hydrate well, and honor your body’s need for gentle rest.',
    color: '#a65c6e',
    softBg: 'rgba(166, 92, 110, 0.12)',
  },
  follicular: {
    label: 'Follicular phase',
    description:
      'Energy and clarity often begin to rise gradually after bleeding ends. Many find this a lovely window for planning.',
    color: '#776a96',
    softBg: 'rgba(119, 106, 150, 0.12)',
  },
  ovulation: {
    label: 'Estimated ovulation window',
    description:
      'An estimated mid-cycle window based on calendar averages only. Ovulation is not confirmed and this is not reliable contraception.',
    color: '#638273',
    softBg: 'rgba(99, 130, 115, 0.13)',
  },
  luteal: {
    label: 'Luteal phase',
    description:
      'A winding-down phase before the next period. Extra sleep, steady nourishment, and lighter evenings can feel supportive.',
    color: '#b07f57',
    softBg: 'rgba(176, 127, 87, 0.13)',
  },
  unknown: {
    label: 'Awaiting your first entry',
    description:
      'Once you confirm a period start date, your personalized rhythm ring and estimated phases will appear here.',
    color: '#825b7e',
    softBg: 'rgba(130, 91, 126, 0.1)',
  },
};

export function calculatePhaseForDay(
  cycleDay: number,
  cycleLength: number,
  periodDuration: number
): CyclePhaseId {
  if (cycleDay < 1) return 'unknown';
  const clampedPeriod = Math.max(2, Math.min(periodDuration, 10));
  const ovulationDay = Math.max(clampedPeriod + 2, Math.round(cycleLength - 14));
  const fertileStart = Math.max(clampedPeriod + 1, ovulationDay - 4);
  const fertileEnd = Math.min(cycleLength - 2, ovulationDay + 1);

  if (cycleDay <= clampedPeriod) return 'menstrual';
  if (cycleDay >= fertileStart && cycleDay <= fertileEnd) return 'ovulation';
  if (cycleDay < fertileStart) return 'follicular';
  return 'luteal';
}

export function buildCyclePrediction(params: {
  cycles: MenstrualCycle[];
  initialCycleLength: number;
  initialPeriodDuration: number;
  lastPeriodDate?: string;
  referenceDate?: string;
}): CyclePrediction {
  const referenceDate = params.referenceDate ?? todayIso();
  const sorted = sortCyclesAsc(params.cycles);
  const fallbackCycleLen = Math.min(60, Math.max(18, params.initialCycleLength || 28));
  const fallbackDuration = Math.min(14, Math.max(1, params.initialPeriodDuration || 5));

  // Build real historical intervals between confirmed period starts
  const cycleLengths: { startDate: string; length: number; duration: number | null }[] = [];
  const validIntervals: number[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = diffDaysIso(sorted[i].startDate, sorted[i + 1].startDate);
    if (gap >= 15 && gap <= 90) {
      validIntervals.push(gap);
      cycleLengths.push({
        startDate: sorted[i].startDate,
        length: gap,
        duration: getCycleDurationDays(sorted[i]),
      });
    }
  }

  // Recorded durations from confirmed end dates
  const confirmedDurations = sorted
    .map((c) => getCycleDurationDays(c))
    .filter((d): d is number => d !== null);

  const averagePeriodDuration =
    confirmedDurations.length > 0
      ? Math.round((confirmedDurations.reduce((a, b) => a + b, 0) / confirmedDurations.length) * 10) / 10
      : fallbackDuration;

  const averageCycleLength =
    validIntervals.length > 0
      ? Math.round((validIntervals.reduce((a, b) => a + b, 0) / validIntervals.length) * 10) / 10
      : fallbackCycleLen;

  const weightedCycleLength =
    validIntervals.length >= 2
      ? Math.round(computeWeightedAverage(validIntervals))
      : Math.round(averageCycleLength);

  const shortestCycle = validIntervals.length > 0 ? Math.min(...validIntervals) : null;
  const longestCycle = validIntervals.length > 0 ? Math.max(...validIntervals) : null;
  const variation =
    validIntervals.length >= 2
      ? Math.round(computeStdDev(validIntervals) * 10) / 10
      : null;

  // Determine confidence from real count and consistency
  let confidence: ConfidenceLevel = 'low';
  let confidenceLabel = 'Low confidence';
  let confidenceReason =
    'Record at least 2–3 confirmed cycles so predictions can reflect your personal rhythm instead of initial estimates.';

  if (validIntervals.length >= 4 && (variation ?? 99) <= 2.8) {
    confidence = 'high';
    confidenceLabel = 'High confidence';
    confidenceReason = `Based on ${validIntervals.length} completed cycles with steady timing (±${variation} days variation).`;
  } else if (validIntervals.length >= 2 && (variation ?? 99) <= 5.5) {
    confidence = 'moderate';
    confidenceLabel = 'Moderate confidence';
    confidenceReason = `Based on ${validIntervals.length} completed cycles (±${variation} days variation). Predictions continue adapting as you log.`;
  } else if (validIntervals.length >= 2) {
    confidence = 'low';
    confidenceLabel = 'Low confidence';
    confidenceReason = `Your ${validIntervals.length} recorded cycles vary noticeably (±${variation} days), so expect a wider window.`;
  } else if (validIntervals.length === 1) {
    confidence = 'low';
    confidenceLabel = 'Building history';
    confidenceReason = 'One completed cycle recorded so far. Adding more cycles will improve estimate accuracy.';
  }

  // Significant cycle variation awareness (non-diagnostic)
  const spread =
    shortestCycle !== null && longestCycle !== null ? longestCycle - shortestCycle : 0;
  const isIrregularNotice =
    validIntervals.length >= 2 && (spread >= 8 || (variation ?? 0) >= 4.5);
  const irregularityNote = isIrregularNotice
    ? `Your recorded cycles have ranged between ${shortestCycle} and ${longestCycle} days (${spread}-day spread). Variation can happen with stress, travel, sleep shifts, or life changes. If changes persist or concern you, checking in with a healthcare provider is always a good idea.`
    : '';

  // Anchor start date comes strictly from confirmed period OR user-entered initial lastPeriodDate
  const latestConfirmed = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const anchorStart =
    latestConfirmed?.startDate ||
    (params.lastPeriodDate && parseIsoDate(params.lastPeriodDate)
      ? params.lastPeriodDate
      : '');

  if (!anchorStart) {
    return {
      hasData: false,
      currentCycleDay: null,
      currentPhase: 'unknown',
      currentPhaseLabel: PHASE_META.unknown.label,
      currentPhaseDescription: PHASE_META.unknown.description,
      averageCycleLength,
      weightedCycleLength,
      shortestCycle,
      longestCycle,
      averagePeriodDuration,
      cycleLengthVariation: variation,
      completedCycleCount: validIntervals.length,
      recordedCycleCount: sorted.length,
      isIrregularNotice: false,
      irregularityNote: '',
      nextPeriodStart: '',
      nextPeriodEnd: '',
      nextPeriodRangeStart: '',
      nextPeriodRangeEnd: '',
      daysUntilNextPeriod: null,
      estimatedOvulation: '',
      fertileWindowStart: '',
      fertileWindowEnd: '',
      followingCycleStart: '',
      confidence: 'low',
      confidenceLabel: 'No history yet',
      confidenceReason: 'Log your most recent period start date to generate cycle estimates.',
      cycleLengths,
      statusMessage: 'Log your first period whenever you are ready.',
    };
  }

  const predictedDuration = Math.max(1, Math.round(averagePeriodDuration));
  const rawCycleDay = diffDaysIso(anchorStart, referenceDate) + 1;
  const currentCycleDay = rawCycleDay >= 1 ? rawCycleDay : 1;

  // Estimate next period start & range width based on real consistency
  const nextPeriodStart = addDaysIso(anchorStart, weightedCycleLength);
  const nextPeriodEnd = addDaysIso(nextPeriodStart, predictedDuration - 1);
  const rangeBuffer =
    validIntervals.length < 2
      ? 3
      : Math.max(1, Math.min(6, Math.ceil((variation ?? 2) * 1.2)));
  const nextPeriodRangeStart = addDaysIso(nextPeriodStart, -rangeBuffer);
  const nextPeriodRangeEnd = addDaysIso(nextPeriodStart, rangeBuffer);

  const daysUntilNextPeriod = diffDaysIso(referenceDate, nextPeriodStart);
  const ovulationOffset = Math.max(
    predictedDuration + 2,
    Math.round(weightedCycleLength - 14)
  );
  const estimatedOvulation = addDaysIso(anchorStart, ovulationOffset - 1);
  const fertileWindowStart = addDaysIso(estimatedOvulation, -4);
  const fertileWindowEnd = addDaysIso(estimatedOvulation, 1);
  const followingCycleStart = addDaysIso(nextPeriodStart, weightedCycleLength);

  // Confirm active ongoing bleeding if latestConfirmed has no endDate and is recent
  const isOngoingConfirmedPeriod = Boolean(
    latestConfirmed &&
      !latestConfirmed.endDate &&
      currentCycleDay >= 1 &&
      currentCycleDay <= 12
  );
  const isWithinConfirmedEnd = Boolean(
    latestConfirmed?.endDate &&
      referenceDate >= latestConfirmed.startDate &&
      referenceDate <= latestConfirmed.endDate
  );

  let currentPhase: CyclePhaseId;
  if (isOngoingConfirmedPeriod || isWithinConfirmedEnd) {
    currentPhase = 'menstrual';
  } else if (rawCycleDay > weightedCycleLength) {
    currentPhase = 'luteal';
  } else {
    currentPhase = calculatePhaseForDay(
      currentCycleDay,
      weightedCycleLength,
      predictedDuration
    );
  }

  let statusMessage = '';
  if (isOngoingConfirmedPeriod) {
    statusMessage = `Period in progress · Day ${currentCycleDay} (confirm when it ends)`;
  } else if (isWithinConfirmedEnd) {
    statusMessage = `Recorded period day ${currentCycleDay}`;
  } else if (daysUntilNextPeriod < 0) {
    statusMessage = `Estimated period window passed ${Math.abs(daysUntilNextPeriod)} ${
      Math.abs(daysUntilNextPeriod) === 1 ? 'day' : 'days'
    } ago — never assumed started`;
  } else if (daysUntilNextPeriod === 0) {
    statusMessage = 'Estimated period start today (please confirm if it begins)';
  } else if (daysUntilNextPeriod <= 3) {
    statusMessage = `Next period may begin within ${daysUntilNextPeriod} ${
      daysUntilNextPeriod === 1 ? 'day' : 'days'
    }`;
  } else {
    statusMessage = `Estimated ${daysUntilNextPeriod} days until your next period`;
  }

  return {
    hasData: true,
    currentCycleDay,
    currentPhase,
    currentPhaseLabel: PHASE_META[currentPhase].label,
    currentPhaseDescription: PHASE_META[currentPhase].description,
    averageCycleLength,
    weightedCycleLength,
    shortestCycle,
    longestCycle,
    averagePeriodDuration,
    cycleLengthVariation: variation,
    completedCycleCount: validIntervals.length,
    recordedCycleCount: sorted.length,
    isIrregularNotice,
    irregularityNote,
    nextPeriodStart,
    nextPeriodEnd,
    nextPeriodRangeStart,
    nextPeriodRangeEnd,
    daysUntilNextPeriod,
    estimatedOvulation,
    fertileWindowStart,
    fertileWindowEnd,
    followingCycleStart,
    confidence,
    confidenceLabel,
    confidenceReason,
    cycleLengths,
    statusMessage,
  };
}

export interface CalendarDayStatus {
  date: string;
  isRecordedPeriod: boolean;
  isPredictedPeriod: boolean;
  isEstimatedOvulation: boolean;
  isEstimatedFertile: boolean;
  bleeding: DailyLog['bleeding'] | null;
  hasSymptoms: boolean;
  symptomCount: number;
  hasNote: boolean;
  hasCheckIn: boolean;
  phase: CyclePhaseId;
}

export function getCalendarDayStatus(params: {
  date: string;
  cycles: MenstrualCycle[];
  prediction: CyclePrediction;
  dailyLogs: Record<string, DailyLog>;
  checkInDates: Set<string>;
  journalDates: Set<string>;
}): CalendarDayStatus {
  const { date, cycles, prediction, dailyLogs, checkInDates, journalDates } = params;
  const log = dailyLogs[date];
  const bleeding = log?.bleeding && log.bleeding !== 'none' ? log.bleeding : null;

  // Check if date falls in any confirmed cycle record
  let isRecordedPeriod = Boolean(bleeding);
  const sorted = sortCyclesAsc(cycles);
  for (const cycle of sorted) {
    if (cycle.endDate) {
      if (date >= cycle.startDate && date <= cycle.endDate) {
        isRecordedPeriod = true;
        break;
      }
    } else if (date === cycle.startDate) {
      // Never assume end date if user hasn't confirmed it; only mark start day as recorded
      isRecordedPeriod = true;
      break;
    }
  }

  let isPredictedPeriod = false;
  let isEstimatedOvulation = false;
  let isEstimatedFertile = false;

  if (prediction.hasData && prediction.nextPeriodStart) {
    const cycleLen = Math.max(18, prediction.weightedCycleLength);
    const periodDur = Math.max(1, Math.round(prediction.averagePeriodDuration));
    const anchor = prediction.nextPeriodStart;

    // Project future windows up to 4 cycles ahead
    for (let k = 0; k < 4; k++) {
      const pStart = addDaysIso(anchor, k * cycleLen);
      const pEnd = addDaysIso(pStart, periodDur - 1);
      if (date >= pStart && date <= pEnd && !isRecordedPeriod) {
        isPredictedPeriod = true;
      }
    }

    // Current cycle & next 2 projected fertile/ovulation windows
    for (let k = 0; k < 3; k++) {
      const ov = addDaysIso(prediction.estimatedOvulation, k * cycleLen);
      const fStart = addDaysIso(ov, -4);
      const fEnd = addDaysIso(ov, 1);
      if (date === ov) isEstimatedOvulation = true;
      if (date >= fStart && date <= fEnd) isEstimatedFertile = true;
    }
  }

  let phase: CyclePhaseId = 'unknown';
  if (isRecordedPeriod || isPredictedPeriod) phase = 'menstrual';
  else if (isEstimatedOvulation || isEstimatedFertile) phase = 'ovulation';
  else if (prediction.hasData && prediction.nextPeriodStart) {
    const daysToNext = diffDaysIso(date, prediction.nextPeriodStart);
    if (daysToNext > 0 && daysToNext <= 14) phase = 'luteal';
    else phase = 'follicular';
  }

  const symptomCount = log?.symptoms?.length ?? 0;

  return {
    date,
    isRecordedPeriod,
    isPredictedPeriod,
    isEstimatedOvulation,
    isEstimatedFertile,
    bleeding,
    hasSymptoms: symptomCount > 0 || (log?.painLevel ?? 0) > 0,
    symptomCount,
    hasNote: Boolean(log?.notes?.trim()) || journalDates.has(date),
    hasCheckIn: checkInDates.has(date),
    phase,
  };
}
