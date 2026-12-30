import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  buildCyclePrediction,
  diffDaysIso,
  getCalendarDayStatus,
} from './cycleEngine';
import { analyzeInsights, generateMonthlyReports } from './insightsEngine';
import type { DailyLog, MenstrualCycle } from '../types';

test('date math handles month/year boundaries cleanly', () => {
  assert.equal(addDaysIso('2026-12-29', 5), '2027-01-03');
  assert.equal(diffDaysIso('2026-11-01', '2026-11-29'), 28);
});

test('prediction handles empty cycle history without fabricating data', () => {
  const pred = buildCyclePrediction({
    cycles: [],
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    referenceDate: '2026-12-29',
  });
  assert.equal(pred.hasData, false);
  assert.equal(pred.currentCycleDay, null);
  assert.equal(pred.nextPeriodStart, '');
  assert.equal(pred.confidence, 'low');
});

test('prediction uses weighted average and achieves high confidence for steady history', () => {
  const cycles: MenstrualCycle[] = [
    { id: 'c1', ownerId: 'u1', startDate: '2026-08-05', endDate: '2026-08-09', flowSummary: 'medium', notes: '' },
    { id: 'c2', ownerId: 'u1', startDate: '2026-09-02', endDate: '2026-09-06', flowSummary: 'medium', notes: '' }, // 28
    { id: 'c3', ownerId: 'u1', startDate: '2026-09-30', endDate: '2026-10-04', flowSummary: 'medium', notes: '' }, // 28
    { id: 'c4', ownerId: 'u1', startDate: '2026-10-28', endDate: '2026-11-01', flowSummary: 'medium', notes: '' }, // 28
    { id: 'c5', ownerId: 'u1', startDate: '2026-11-26', endDate: '2026-11-30', flowSummary: 'light', notes: '' }, // 29
    { id: 'c6', ownerId: 'u1', startDate: '2026-12-25', endDate: '2026-12-29', flowSummary: 'medium', notes: '' }, // 29
  ];
  const pred = buildCyclePrediction({
    cycles,
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    referenceDate: '2026-12-29',
  });
  assert.equal(pred.hasData, true);
  assert.equal(pred.completedCycleCount, 5);
  assert.equal(pred.shortestCycle, 28);
  assert.equal(pred.longestCycle, 29);
  assert.equal(pred.confidence, 'high');
  assert.equal(pred.currentCycleDay, 5);
  assert.equal(pred.currentPhase, 'menstrual');
  assert.equal(pred.nextPeriodStart, addDaysIso('2026-12-25', pred.weightedCycleLength));
  assert.equal(pred.isIrregularNotice, false);
});

test('prediction detects irregularity without diagnosing', () => {
  const cycles: MenstrualCycle[] = [
    { id: 'c1', ownerId: 'u1', startDate: '2026-08-01', endDate: '2026-08-05', flowSummary: 'medium', notes: '' },
    { id: 'c2', ownerId: 'u1', startDate: '2026-08-25', endDate: '2026-08-29', flowSummary: 'medium', notes: '' }, // 24
    { id: 'c3', ownerId: 'u1', startDate: '2026-10-02', endDate: '2026-10-06', flowSummary: 'heavy', notes: '' }, // 38
    { id: 'c4', ownerId: 'u1', startDate: '2026-10-28', endDate: '2026-11-01', flowSummary: 'medium', notes: '' }, // 26
  ];
  const pred = buildCyclePrediction({
    cycles,
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    referenceDate: '2026-11-10',
  });
  assert.equal(pred.isIrregularNotice, true);
  assert.equal(pred.confidence, 'low');
  assert.match(pred.irregularityNote, /24 and 38 days/);
  assert.equal(/PCOS|endometriosis|pregnant/i.test(pred.irregularityNote), false);
});

test('calendar never assumes unconfirmed end dates as recorded period days', () => {
  const cycles: MenstrualCycle[] = [
    { id: 'c1', ownerId: 'u1', startDate: '2026-12-25', endDate: '', flowSummary: 'medium', notes: '' },
  ];
  const pred = buildCyclePrediction({
    cycles,
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    referenceDate: '2026-12-29',
  });
  const startDay = getCalendarDayStatus({
    date: '2026-12-25',
    cycles,
    prediction: pred,
    dailyLogs: {},
    checkInDates: new Set(),
    journalDates: new Set(),
  });
  const dayThree = getCalendarDayStatus({
    date: '2026-12-27',
    cycles,
    prediction: pred,
    dailyLogs: {},
    checkInDates: new Set(),
    journalDates: new Set(),
  });
  assert.equal(startDay.isRecordedPeriod, true);
  assert.equal(dayThree.isRecordedPeriod, false);
});

test('insights engine detects recurring pre-period symptoms and builds reports', () => {
  const cycles: MenstrualCycle[] = [
    { id: 'c1', ownerId: 'u1', startDate: '2026-11-01', endDate: '2026-11-05', flowSummary: 'medium', notes: '' },
    { id: 'c2', ownerId: 'u1', startDate: '2026-11-29', endDate: '2026-12-03', flowSummary: 'medium', notes: '' },
  ];
  const dailyLogs: Record<string, DailyLog> = {
    '2026-11-25': {
      id: '2026-11-25', ownerId: 'u1', date: '2026-11-25', bleeding: 'none',
      painLevel: 3, symptoms: ['Bloating', 'Fatigue'], mood: 'tired',
      sleepQuality: 3, energyLevel: 2, appetite: 'cravings', hydrationGlasses: 5, notes: '',
    },
    '2026-11-27': {
      id: '2026-11-27', ownerId: 'u1', date: '2026-11-27', bleeding: 'none',
      painLevel: 4, symptoms: ['Bloating', 'Fatigue'], mood: 'tired',
      sleepQuality: 2, energyLevel: 2, appetite: 'cravings', hydrationGlasses: 4, notes: '',
    },
  };
  const prediction = buildCyclePrediction({
    cycles,
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    referenceDate: '2026-12-10',
  });
  const result = analyzeInsights({ cycles, dailyLogs, checkIns: [], prediction });
  assert.equal(result.symptomFrequencies[0].symptom, 'Bloating');
  assert.equal(result.symptomFrequencies[0].prePeriodCount, 2);
  assert.ok(result.insights.some((i) => i.id === 'pre-period-symptoms'));

  const reports = generateMonthlyReports({ cycles, dailyLogs, journal: [], prediction });
  assert.equal(reports.length, 2);
  assert.equal(reports[1].cycleDuration, 28);
});
