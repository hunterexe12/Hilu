import type {
  AppDataSnapshot,
  DailyCheckIn,
  DailyLog,
  JournalEntry,
  MenstrualCycle,
  NotificationPreferences,
  UserProfile,
} from '../types';
import { addDaysIso, todayIso } from '../utils/cycleEngine';

export function createDefaultProfile(
  ownerId: string,
  displayName = 'Hilu'
): UserProfile {
  return {
    ownerId,
    displayName: displayName.slice(0, 60) || 'Hilu',
    preferredGreeting: 'A little space dedicated to you.',
    initialCycleLength: 28,
    initialPeriodDuration: 5,
    lastPeriodDate: '',
    theme: 'light',
    wallpaperId: 'none',
    accentPalette: 'plum',
    cardStyle: 'solid',
    wallpaperOverlay: 'balanced',
    dateFormat: 'MM/DD/YYYY',
    hydrationGoal: 8,
    privacyLockNotice: true,
    hidePreviewDetails: false,
    onboardingCompleted: false,
  };
}

export function createDefaultNotifications(
  ownerId: string
): NotificationPreferences {
  return {
    ownerId,
    enabled: false,
    morningCheckIn: true,
    morningTime: '08:30',
    eveningCheckIn: true,
    eveningTime: '21:00',
    periodApproaching: true,
    periodApproachingDays: 3,
    periodStarting: true,
    hydrationReminder: true,
    hydrationIntervalHours: 3,
    wellnessReminder: true,
    medicationReminder: false,
    medicationTime: '09:00',
    selfCareReminder: true,
    discreetLockScreen: true,
  };
}

export function createEmptySnapshot(
  ownerId: string,
  displayName = 'Hilu'
): AppDataSnapshot {
  return {
    profile: createDefaultProfile(ownerId, displayName),
    notifications: createDefaultNotifications(ownerId),
    cycles: [],
    dailyLogs: {},
    checkIns: [],
    journal: [],
  };
}

export function buildSamplePreviewData(ownerId: string): AppDataSnapshot {
  const today = todayIso();
  const c4Start = addDaysIso(today, -11);
  const c3Start = addDaysIso(c4Start, -29);
  const c2Start = addDaysIso(c3Start, -28);
  const c1Start = addDaysIso(c2Start, -29);

  const cycles: MenstrualCycle[] = [
    {
      id: 'sample-cycle-1',
      ownerId,
      startDate: c1Start,
      endDate: addDaysIso(c1Start, 4),
      flowSummary: 'medium',
      notes: 'Sample history — gentle cramps on day 1.',
    },
    {
      id: 'sample-cycle-2',
      ownerId,
      startDate: c2Start,
      endDate: addDaysIso(c2Start, 4),
      flowSummary: 'medium',
      notes: 'Sample history — steady energy after day 3.',
    },
    {
      id: 'sample-cycle-3',
      ownerId,
      startDate: c3Start,
      endDate: addDaysIso(c3Start, 5),
      flowSummary: 'heavy',
      notes: 'Sample history — slightly heavier first two days.',
    },
    {
      id: 'sample-cycle-4',
      ownerId,
      startDate: c4Start,
      endDate: addDaysIso(c4Start, 4),
      flowSummary: 'medium',
      notes: 'Sample history — calm week with warm tea and rest.',
    },
  ];

  const makeLog = (
    date: string,
    partial: Partial<DailyLog>
  ): DailyLog => ({
    id: date,
    ownerId,
    date,
    bleeding: 'none',
    painLevel: 0,
    symptoms: [],
    mood: 'calm',
    sleepQuality: 4,
    energyLevel: 4,
    appetite: 'normal',
    hydrationGlasses: 6,
    notes: '',
    ...partial,
  });

  const dailyLogs: Record<string, DailyLog> = {};
  const entries: DailyLog[] = [
    makeLog(addDaysIso(c4Start, -3), { symptoms: ['Bloating', 'Fatigue'], painLevel: 3, mood: 'tired', sleepQuality: 3, energyLevel: 2, appetite: 'cravings', notes: 'Wanted extra rest in the evening.' }),
    makeLog(addDaysIso(c4Start, -2), { symptoms: ['Bloating', 'Breast tenderness'], painLevel: 2, mood: 'tender', sleepQuality: 3, energyLevel: 2, appetite: 'cravings' }),
    makeLog(c4Start, { bleeding: 'medium', symptoms: ['Cramps', 'Lower back pain'], painLevel: 5, mood: 'tired', sleepQuality: 3, energyLevel: 2, hydrationGlasses: 7 }),
    makeLog(addDaysIso(c4Start, 1), { bleeding: 'heavy', symptoms: ['Cramps', 'Fatigue'], painLevel: 6, mood: 'low', sleepQuality: 2, energyLevel: 2, hydrationGlasses: 8 }),
    makeLog(addDaysIso(c4Start, 2), { bleeding: 'medium', symptoms: ['Headache'], painLevel: 3, mood: 'calm', sleepQuality: 4, energyLevel: 3 }),
    makeLog(addDaysIso(c4Start, 4), { bleeding: 'spotting', symptoms: [], painLevel: 0, mood: 'grateful', sleepQuality: 4, energyLevel: 4 }),
    makeLog(addDaysIso(c3Start, -3), { symptoms: ['Bloating', 'Fatigue'], painLevel: 2, mood: 'tired', sleepQuality: 3, energyLevel: 2, appetite: 'cravings' }),
    makeLog(addDaysIso(c3Start, -1), { symptoms: ['Bloating', 'Mood swings'], painLevel: 3, mood: 'tender', sleepQuality: 3, energyLevel: 2, appetite: 'increased' }),
    makeLog(c3Start, { bleeding: 'medium', symptoms: ['Cramps', 'Fatigue'], painLevel: 5, mood: 'tired', sleepQuality: 3, energyLevel: 2 }),
    makeLog(addDaysIso(c3Start, 1), { bleeding: 'heavy', symptoms: ['Cramps', 'Lower back pain'], painLevel: 6, mood: 'low', sleepQuality: 2, energyLevel: 2 }),
    makeLog(today, { mood: 'grateful', sleepQuality: 4, energyLevel: 4, hydrationGlasses: 5, notes: 'Felt rested after morning sunlight and herbal tea.' }),
  ];
  for (const e of entries) dailyLogs[e.date] = e;

  const checkIns: DailyCheckIn[] = [
    {
      id: `${today}_morning`,
      ownerId,
      date: today,
      type: 'morning',
      sleepOrDay: 'Restful',
      energy: 'Steady & clear',
      mood: 'Calm',
      pain: 'No discomfort',
      bodyChanges: 'Lighter and rested',
      appetiteOrTiredness: 'Normal appetite',
      note: 'Slow morning with lavender tea before starting the day.',
    },
  ];

  const journal: JournalEntry[] = [
    {
      id: 'sample-journal-1',
      ownerId,
      date: today,
      title: 'A quiet morning pause',
      body: 'Noticed how much gentler my week feels when I protect the first twenty minutes of the morning for stillness, warm water, and fresh air by the window.',
      mood: 'grateful',
      isFavorite: true,
    },
    {
      id: 'sample-journal-2',
      ownerId,
      date: addDaysIso(c4Start, 1),
      title: 'Honoring slower days',
      body: 'Reminding myself that resting during heavier days is not falling behind. Warm compress and early sleep made a noticeable difference tonight.',
      mood: 'tender',
      isFavorite: false,
    },
  ];

  return {
    profile: {
      ...createDefaultProfile(ownerId, 'Hilu'),
      lastPeriodDate: c4Start,
      onboardingCompleted: true,
    },
    notifications: createDefaultNotifications(ownerId),
    cycles,
    dailyLogs,
    checkIns,
    journal,
  };
}
