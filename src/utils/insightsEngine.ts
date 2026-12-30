import type {
  CyclePhaseId,
  DailyCheckIn,
  DailyLog,
  JournalEntry,
  MenstrualCycle,
  MonthlyReportSummary,
  CyclePrediction,
} from '../types';
import {
  addDaysIso,
  calculatePhaseForDay,
  diffDaysIso,
  formatPrettyDate,
  getCycleDurationDays,
  sortCyclesAsc,
} from './cycleEngine';

export interface PhasePatternInsight {
  id: string;
  title: string;
  detail: string;
  category: 'pattern' | 'comparison' | 'sleep' | 'mood' | 'awareness';
}

export interface SymptomFrequency {
  symptom: string;
  count: number;
  prePeriodCount: number;
  menstrualCount: number;
  ovulationCount: number;
}

export interface PhaseMetric {
  phase: string;
  avgEnergy: number;
  avgSleep: number;
  avgPain: number;
  logCount: number;
}

function getPhaseForLogDate(
  date: string,
  cycles: MenstrualCycle[],
  fallbackLen: number,
  fallbackDur: number
): CyclePhaseId {
  const sorted = sortCyclesAsc(cycles);
  if (sorted.length === 0) return 'unknown';

  // Find the latest cycle starting on or before `date`
  let anchor: MenstrualCycle | null = null;
  let nextCycle: MenstrualCycle | null = null;
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].startDate <= date) {
      anchor = sorted[i];
      nextCycle = sorted[i + 1] ?? null;
    } else {
      break;
    }
  }
  if (!anchor) return 'unknown';
  const cycleDay = diffDaysIso(anchor.startDate, date) + 1;
  const cycleLen = nextCycle
    ? Math.max(18, Math.min(60, diffDaysIso(anchor.startDate, nextCycle.startDate)))
    : fallbackLen;
  const dur = getCycleDurationDays(anchor) ?? fallbackDur;
  return calculatePhaseForDay(cycleDay, cycleLen, dur);
}

export function analyzeInsights(params: {
  cycles: MenstrualCycle[];
  dailyLogs: Record<string, DailyLog>;
  checkIns: DailyCheckIn[];
  prediction: CyclePrediction;
}) {
  const { cycles, dailyLogs, prediction } = params;
  const logs = Object.values(dailyLogs);

  const symptomMap = new Map<
    string,
    { count: number; prePeriod: number; menstrual: number; ovulation: number }
  >();
  const phaseBuckets: Record<
    Exclude<CyclePhaseId, 'unknown'>,
    { energy: number[]; sleep: number[]; pain: number[]; moods: Record<string, number> }
  > = {
    menstrual: { energy: [], sleep: [], pain: [], moods: {} },
    follicular: { energy: [], sleep: [], pain: [], moods: {} },
    ovulation: { energy: [], sleep: [], pain: [], moods: {} },
    luteal: { energy: [], sleep: [], pain: [], moods: {} },
  };

  let painTotal = 0;
  let painEntries = 0;
  let highPainDays = 0;

  for (const log of logs) {
    const phase = getPhaseForLogDate(
      log.date,
      cycles,
      prediction.weightedCycleLength || 28,
      Math.round(prediction.averagePeriodDuration) || 5
    );

    if (log.painLevel > 0) {
      painTotal += log.painLevel;
      painEntries += 1;
      if (log.painLevel >= 8) highPainDays += 1;
    }

    if (phase !== 'unknown') {
      if (log.energyLevel > 0) phaseBuckets[phase].energy.push(log.energyLevel);
      if (log.sleepQuality > 0) phaseBuckets[phase].sleep.push(log.sleepQuality);
      if (log.painLevel > 0) phaseBuckets[phase].pain.push(log.painLevel);
      if (log.mood) {
        phaseBuckets[phase].moods[log.mood] =
          (phaseBuckets[phase].moods[log.mood] ?? 0) + 1;
      }
    }

    for (const s of log.symptoms) {
      const existing = symptomMap.get(s) ?? {
        count: 0,
        prePeriod: 0,
        menstrual: 0,
        ovulation: 0,
      };
      existing.count += 1;
      if (phase === 'luteal') existing.prePeriod += 1;
      if (phase === 'menstrual') existing.menstrual += 1;
      if (phase === 'ovulation') existing.ovulation += 1;
      symptomMap.set(s, existing);
    }
  }

  const symptomFrequencies: SymptomFrequency[] = [...symptomMap.entries()]
    .map(([symptom, stats]) => ({
      symptom,
      count: stats.count,
      prePeriodCount: stats.prePeriod,
      menstrualCount: stats.menstrual,
      ovulationCount: stats.ovulation,
    }))
    .sort((a, b) => b.count - a.count);

  const avg = (arr: number[]) =>
    arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0;

  const phaseMetrics: PhaseMetric[] = (
    [
      ['menstrual', 'Menstrual'],
      ['follicular', 'Follicular'],
      ['ovulation', 'Ovulation'],
      ['luteal', 'Luteal'],
    ] as const
  ).map(([key, label]) => ({
    phase: label,
    avgEnergy: avg(phaseBuckets[key].energy),
    avgSleep: avg(phaseBuckets[key].sleep),
    avgPain: avg(phaseBuckets[key].pain),
    logCount: Math.max(
      phaseBuckets[key].energy.length,
      phaseBuckets[key].sleep.length,
      phaseBuckets[key].pain.length
    ),
  }));

  const averagePainIntensity =
    painEntries > 0 ? Math.round((painTotal / painEntries) * 10) / 10 : null;

  const insights: PhasePatternInsight[] = [];

  // Pre-period symptom observations
  const prePeriodTop = symptomFrequencies
    .filter((s) => s.prePeriodCount >= 2)
    .slice(0, 2);
  if (prePeriodTop.length > 0) {
    const names = prePeriodTop.map((s) => s.symptom.toLowerCase()).join(' and ');
    insights.push({
      id: 'pre-period-symptoms',
      title: 'Before your period',
      detail: `Your recent records suggest that ${names} appeared more often during the luteal phase before menstruation. These are observed patterns from your logs, not a medical diagnosis.`,
      category: 'pattern',
    });
  }

  // Menstrual symptom observations
  const menstrualTop = symptomFrequencies
    .filter((s) => s.menstrualCount >= 2)
    .slice(0, 2);
  if (menstrualTop.length > 0) {
    const names = menstrualTop.map((s) => s.symptom.toLowerCase()).join(' and ');
    insights.push({
      id: 'menstrual-symptoms',
      title: 'Common during menstruation',
      detail: `Across your logged period days, ${names} came up most often. Planning gentler evenings and extra hydration may feel comforting.`,
      category: 'pattern',
    });
  }

  // Energy comparison between phases
  const lutealEnergy = avg(phaseBuckets.luteal.energy);
  const follicularEnergy = avg(phaseBuckets.follicular.energy);
  if (lutealEnergy > 0 && follicularEnergy > 0 && Math.abs(follicularEnergy - lutealEnergy) >= 0.6) {
    const higher = follicularEnergy > lutealEnergy ? 'follicular' : 'luteal';
    const lower = higher === 'follicular' ? 'luteal' : 'follicular';
    insights.push({
      id: 'energy-shift',
      title: 'Energy across phases',
      detail: `Your average logged energy tended to be higher in the ${higher} phase (${Math.max(follicularEnergy, lutealEnergy)}/5) and softer in the ${lower} phase (${Math.min(follicularEnergy, lutealEnergy)}/5).`,
      category: 'comparison',
    });
  }

  // Sleep observations
  const lutealSleep = avg(phaseBuckets.luteal.sleep);
  const menstrualSleep = avg(phaseBuckets.menstrual.sleep);
  if (phaseBuckets.luteal.sleep.length >= 2 && lutealSleep <= 3.2) {
    insights.push({
      id: 'sleep-luteal',
      title: 'Sleep before your period',
      detail: `Sleep quality averaged ${lutealSleep}/5 during your luteal phase${
        menstrualSleep > 0 ? ` compared to ${menstrualSleep}/5 during menstruation` : ''
      }. A calmer wind-down routine may help.`,
      category: 'sleep',
    });
  }

  // Mood observations
  const moodEntry = Object.entries(phaseBuckets.luteal.moods).sort((a, b) => b[1] - a[1])[0];
  if (moodEntry && moodEntry[1] >= 2) {
    insights.push({
      id: 'mood-luteal',
      title: 'Emotional rhythm',
      detail: `You logged feeling "${moodEntry[0]}" most frequently in the days leading up to your period (${moodEntry[1]} entries).`,
      category: 'mood',
    });
  }

  // Ovulation window observations
  const ovTop = symptomFrequencies.filter((s) => s.ovulationCount >= 1).slice(0, 2);
  if (ovTop.length > 0 && logs.length >= 5) {
    insights.push({
      id: 'ovulation-obs',
      title: 'Around your estimated ovulation window',
      detail: `Logged notes during your estimated mid-cycle window included ${ovTop
        .map((s) => s.symptom.toLowerCase())
        .join(' and ')}. Remember ovulation windows are calendar estimates only.`,
      category: 'pattern',
    });
  }

  // Cycle comparison
  if (prediction.cycleLengths.length >= 2) {
    const latest = prediction.cycleLengths[prediction.cycleLengths.length - 1];
    const previous = prediction.cycleLengths[prediction.cycleLengths.length - 2];
    const diff = latest.length - previous.length;
    insights.push({
      id: 'cycle-compare',
      title: 'Comparing recent cycles',
      detail:
        diff === 0
          ? `Your most recent completed cycle (${latest.length} days) matched the one before it exactly.`
          : `Your most recent completed cycle lasted ${latest.length} days, which is ${Math.abs(
              diff
            )} ${Math.abs(diff) === 1 ? 'day' : 'days'} ${
              diff > 0 ? 'longer' : 'shorter'
            } than the previous ${previous.length}-day cycle.`,
      category: 'comparison',
    });
  }

  // Gentle health awareness when high pain or marked irregularity is logged
  if (highPainDays >= 2) {
    insights.push({
      id: 'pain-awareness',
      title: 'When to check in with a professional',
      detail: `You recorded strong pain (8/10 or higher) on ${highPainDays} days. Because severe pain can interfere with daily comfort, consider speaking with a qualified healthcare clinician for personalized evaluation.`,
      category: 'awareness',
    });
  }

  if (prediction.isIrregularNotice) {
    insights.push({
      id: 'variation-awareness',
      title: 'Cycle length variation noticed',
      detail: prediction.irregularityNote,
      category: 'awareness',
    });
  }

  return {
    totalLogs: logs.length,
    averagePainIntensity,
    symptomFrequencies,
    phaseMetrics,
    insights,
  };
}

export function generateMonthlyReports(params: {
  cycles: MenstrualCycle[];
  dailyLogs: Record<string, DailyLog>;
  journal: JournalEntry[];
  prediction: CyclePrediction;
}): MonthlyReportSummary[] {
  const { cycles, dailyLogs, prediction } = params;
  const sorted = sortCyclesAsc(cycles);
  if (sorted.length === 0) return [];

  const logs = Object.values(dailyLogs);
  const reports: MonthlyReportSummary[] = [];

  for (let i = sorted.length - 1; i >= 0; i--) {
    const cycle = sorted[i];
    const next = sorted[i + 1] ?? null;
    const cycleEnd = next
      ? addDaysIso(next.startDate, -1)
      : addDaysIso(cycle.startDate, Math.max(1, prediction.weightedCycleLength - 1));
    const cycleDuration = next
      ? diffDaysIso(cycle.startDate, next.startDate)
      : prediction.currentCycleDay ?? prediction.weightedCycleLength;
    const periodDuration =
      getCycleDurationDays(cycle) ?? Math.round(prediction.averagePeriodDuration);

    const cycleLogs = logs.filter(
      (l) => l.date >= cycle.startDate && l.date <= cycleEnd
    );

    const symptomCounts = new Map<string, number>();
    const moodCounts = new Map<string, number>();
    const pains: number[] = [];
    const energies: number[] = [];
    const sleeps: number[] = [];

    for (const l of cycleLogs) {
      for (const s of l.symptoms) {
        symptomCounts.set(s, (symptomCounts.get(s) ?? 0) + 1);
      }
      if (l.mood) moodCounts.set(l.mood, (moodCounts.get(l.mood) ?? 0) + 1);
      if (l.painLevel > 0) pains.push(l.painLevel);
      if (l.energyLevel > 0) energies.push(l.energyLevel);
      if (l.sleepQuality > 0) sleeps.push(l.sleepQuality);
    }

    const avgNum = (arr: number[]) =>
      arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0;

    const commonSymptoms = [...symptomCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const dominantMoods = [...moodCounts.entries()]
      .map(([mood, count]) => ({ mood, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const prevCycle = sorted[i - 1] ?? null;
    let deltaFromPrevious = next
      ? 'First recorded cycle summary'
      : `In progress · Day ${prediction.currentCycleDay ?? 1}`;
    if (prevCycle && next) {
      const prevLen = diffDaysIso(prevCycle.startDate, cycle.startDate);
      if (prevLen >= 15 && prevLen <= 90) {
        const diff = cycleDuration - prevLen;
        deltaFromPrevious =
          diff === 0
            ? 'Same length as the previous cycle'
            : `${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'day' : 'days'} ${
                diff > 0 ? 'longer' : 'shorter'
              } than the previous cycle`;
      }
    }

    const averagePain = avgNum(pains);
    const averageEnergy = avgNum(energies);
    const averageSleep = avgNum(sleeps);

    const observations: string[] = [];
    if (commonSymptoms.length > 0) {
      observations.push(
        `Most frequently logged: ${commonSymptoms.map((s) => s.name).join(', ')}.`
      );
    }
    if (averagePain > 0) {
      observations.push(`Average logged pain intensity was ${averagePain}/10.`);
    }
    if (averageSleep > 0) {
      observations.push(`Sleep quality averaged ${averageSleep}/5 across recorded days.`);
    }
    if (observations.length === 0) {
      observations.push(
        'Log daily symptoms, mood, and sleep to enrich future cycle summaries.'
      );
    }

    const statusLabel = next ? 'Completed cycle' : 'Current cycle';
    const summaryText = next
      ? `This ${cycleDuration}-day cycle ran from ${formatPrettyDate(
          cycle.startDate
        )} to ${formatPrettyDate(
          cycleEnd
        )}, with ${periodDuration} recorded bleeding days (${cycle.flowSummary} overall flow). ${
          commonSymptoms.length
            ? `Your most frequent symptoms were ${commonSymptoms
                .slice(0, 2)
                .map((s) => s.name.toLowerCase())
                .join(' and ')}.`
            : 'No specific symptoms were logged during this cycle.'
        }`
      : `Your current cycle began on ${formatPrettyDate(
          cycle.startDate
        )} and is currently on day ${
          prediction.currentCycleDay ?? 1
        }. Predictions remain estimates and update automatically whenever you confirm a new period.`;

    reports.push({
      id: `report-${cycle.id}`,
      periodKey: cycle.startDate,
      label: `${statusLabel} · ${formatPrettyDate(cycle.startDate)}`,
      cycleStart: cycle.startDate,
      cycleEnd,
      cycleDuration,
      periodDuration,
      averageBleeding: cycle.flowSummary,
      averagePain,
      averageEnergy,
      averageSleep,
      commonSymptoms,
      dominantMoods,
      deltaFromPrevious,
      summaryText,
      nextPredictedPeriod: prediction.nextPeriodStart
        ? formatPrettyDate(prediction.nextPeriodStart)
        : 'Not yet estimated',
      observations,
    });
  }

  return reports;
}
