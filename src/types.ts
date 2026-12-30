export type ThemeMode = 'light' | 'dark';
export type WallpaperId =
  | 'none'
  | 'botanical'
  | 'morning'
  | 'evening'
  | 'journal'
  | 'lavender-mist'
  | 'rose-silk'
  | 'warm-dusk'
  | 'custom';
export type AccentPalette = 'plum' | 'lavender' | 'blush' | 'sage';
export type CardStyle = 'solid' | 'glass';
export type WallpaperOverlay = 'soft' | 'balanced' | 'deep';
export type DateFormatOption = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
export type FlowIntensity = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
export type CycleFlowSummary = 'spotting' | 'light' | 'medium' | 'heavy';
export type AppetiteOption = '' | 'low' | 'normal' | 'increased' | 'cravings';
export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown';
export type ConfidenceLevel = 'low' | 'moderate' | 'high';
export type CheckInType = 'morning' | 'evening';
export type AppTab = 'home' | 'calendar' | 'insights' | 'journal' | 'profile';

export const SYMPTOM_OPTIONS = [
  'Cramps',
  'Lower back pain',
  'Headache',
  'Breast tenderness',
  'Bloating',
  'Fatigue',
  'Acne',
  'Nausea',
  'Mood swings',
  'Cravings',
  'Hot flashes',
  'Joint aches',
  'Dizziness',
  'Brain fog',
  'Pelvic pressure',
  'Trouble sleeping',
] as const;

export const MOOD_OPTIONS = [
  { id: 'calm', label: 'Calm', tone: 'sage' },
  { id: 'happy', label: 'Warm', tone: 'rose' },
  { id: 'grateful', label: 'Grateful', tone: 'lavender' },
  { id: 'tender', label: 'Tender', tone: 'rose' },
  { id: 'tired', label: 'Tired', tone: 'plum' },
  { id: 'anxious', label: 'Anxious', tone: 'amber' },
  { id: 'irritable', label: 'Sensitive', tone: 'amber' },
  { id: 'low', label: 'Low', tone: 'plum' },
] as const;

export const BRAND_IMAGES = {
  heroSanctuary: '/src/assets/images/hero_botanical_sanctuary_1798607054964.jpg',
  morningLight: '/src/assets/images/checkin_morning_light_1798607053950.jpg',
  eveningCalm: '/src/assets/images/checkin_evening_calm_1798607055085.jpg',
  journalCover: '/src/assets/images/journal_editorial_cover_1798607056020.jpg',
  profileAvatar: '/src/assets/images/profile_avatar_floral_1798607056743.jpg',
} as const;

export interface UserProfile {
  ownerId: string;
  displayName: string;
  preferredGreeting: string;
  initialCycleLength: number;
  initialPeriodDuration: number;
  lastPeriodDate: string; // YYYY-MM-DD or ''
  theme: ThemeMode;
  wallpaperId: WallpaperId;
  accentPalette: AccentPalette;
  cardStyle: CardStyle;
  wallpaperOverlay: WallpaperOverlay;
  dateFormat: DateFormatOption;
  hydrationGoal: number;
  privacyLockNotice: boolean;
  hidePreviewDetails: boolean;
  onboardingCompleted: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationPreferences {
  ownerId: string;
  enabled: boolean;
  morningCheckIn: boolean;
  morningTime: string; // HH:MM
  eveningCheckIn: boolean;
  eveningTime: string; // HH:MM
  periodApproaching: boolean;
  periodApproachingDays: number;
  periodStarting: boolean;
  hydrationReminder: boolean;
  hydrationIntervalHours: number;
  wellnessReminder: boolean;
  medicationReminder: boolean;
  medicationTime: string; // HH:MM
  selfCareReminder: boolean;
  discreetLockScreen: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MenstrualCycle {
  id: string;
  ownerId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD or '' if ongoing/unconfirmed
  flowSummary: CycleFlowSummary;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyLog {
  id: string; // same as date YYYY-MM-DD
  ownerId: string;
  date: string; // YYYY-MM-DD
  bleeding: FlowIntensity;
  painLevel: number; // 0..10
  symptoms: string[];
  mood: string;
  sleepQuality: number; // 0..5
  energyLevel: number; // 0..5
  appetite: AppetiteOption;
  hydrationGlasses: number;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyCheckIn {
  id: string; // YYYY-MM-DD_morning or YYYY-MM-DD_evening
  ownerId: string;
  date: string; // YYYY-MM-DD
  type: CheckInType;
  sleepOrDay: string;
  energy: string;
  mood: string;
  pain: string;
  bodyChanges: string;
  appetiteOrTiredness: string;
  note: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JournalEntry {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  title: string;
  body: string;
  mood: string;
  isFavorite: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CyclePrediction {
  hasData: boolean;
  currentCycleDay: number | null;
  currentPhase: CyclePhaseId;
  currentPhaseLabel: string;
  currentPhaseDescription: string;
  averageCycleLength: number;
  weightedCycleLength: number;
  shortestCycle: number | null;
  longestCycle: number | null;
  averagePeriodDuration: number;
  cycleLengthVariation: number | null; // std dev / spread
  completedCycleCount: number;
  recordedCycleCount: number;
  isIrregularNotice: boolean;
  irregularityNote: string;
  nextPeriodStart: string;
  nextPeriodEnd: string;
  nextPeriodRangeStart: string;
  nextPeriodRangeEnd: string;
  daysUntilNextPeriod: number | null;
  estimatedOvulation: string;
  fertileWindowStart: string;
  fertileWindowEnd: string;
  followingCycleStart: string;
  confidence: ConfidenceLevel;
  confidenceLabel: string;
  confidenceReason: string;
  cycleLengths: { startDate: string; length: number; duration: number | null }[];
  statusMessage: string;
}

export interface MonthlyReportSummary {
  id: string;
  periodKey: string;
  label: string;
  cycleStart: string;
  cycleEnd: string;
  cycleDuration: number;
  periodDuration: number;
  averageBleeding: string;
  averagePain: number;
  averageEnergy: number;
  averageSleep: number;
  commonSymptoms: { name: string; count: number }[];
  dominantMoods: { mood: string; count: number }[];
  deltaFromPrevious: string;
  summaryText: string;
  nextPredictedPeriod: string;
  observations: string[];
}

export interface AppDataSnapshot {
  profile: UserProfile;
  notifications: NotificationPreferences;
  cycles: MenstrualCycle[];
  dailyLogs: Record<string, DailyLog>;
  checkIns: DailyCheckIn[];
  journal: JournalEntry[];
}
