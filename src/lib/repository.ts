import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  createDefaultNotifications,
  createDefaultProfile,
  createEmptySnapshot,
} from './defaults';
import {
  sanitizeAccentPalette,
  sanitizeCardStyle,
  sanitizeWallpaperId,
  sanitizeWallpaperOverlay,
} from './appearance';
import type {
  AppDataSnapshot,
  CyclePrediction,
  DailyCheckIn,
  DailyLog,
  JournalEntry,
  MenstrualCycle,
  MonthlyReportSummary,
  NotificationPreferences,
  UserProfile,
} from '../types';

const LOCAL_KEY = 'for-hilu-only-local-v1';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ISO_DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_RE = /^[0-2][0-9]:[0-5][0-9]$/;

export function makeSafeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const raw = `${prefix}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
  return raw.slice(0, 120);
}

function clampStr(val: unknown, max: number): string {
  return String(val ?? '').slice(0, max);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeTime(val: unknown, fallback: string): string {
  const s = String(val ?? '');
  return TIME_RE.test(s) ? s : fallback;
}

function sanitizeOptionalDate(val: unknown): string {
  const s = String(val ?? '');
  return ISO_DATE_RE.test(s) ? s : '';
}

function sanitizeRequiredDate(val: unknown, fallback: string): string {
  const s = String(val ?? '');
  return ISO_DATE_RE.test(s) ? s : fallback;
}

export function loadLocalSnapshot(): AppDataSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return createEmptySnapshot('local-hilu', 'Hilu');
    const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
    const defaults = createEmptySnapshot('local-hilu', parsed.profile?.displayName || 'Hilu');
    return {
      profile: { ...defaults.profile, ...(parsed.profile ?? {}), ownerId: 'local-hilu' },
      notifications: {
        ...defaults.notifications,
        ...(parsed.notifications ?? {}),
        ownerId: 'local-hilu',
      },
      cycles: Array.isArray(parsed.cycles) ? parsed.cycles : [],
      dailyLogs:
        parsed.dailyLogs && typeof parsed.dailyLogs === 'object'
          ? parsed.dailyLogs
          : {},
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      journal: Array.isArray(parsed.journal) ? parsed.journal : [],
    };
  } catch {
    return createEmptySnapshot('local-hilu', 'Hilu');
  }
}

export function saveLocalSnapshot(snapshot: AppDataSnapshot): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearLocalSnapshot(): void {
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch {
    // Ignore
  }
}

function toIsoString(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export async function loadCloudSnapshot(
  uid: string,
  fallbackName: string
): Promise<AppDataSnapshot> {
  if (!SAFE_ID_RE.test(uid)) {
    throw new Error('Invalid user identifier');
  }

  const userRef = doc(db, 'users', uid);
  let profile = createDefaultProfile(uid, fallbackName);
  let userExists = false;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      userExists = true;
      const d = snap.data();
      profile = {
        ...profile,
        ownerId: uid,
        displayName: clampStr(d.displayName, 60) || fallbackName,
        preferredGreeting: clampStr(d.preferredGreeting, 120),
        initialCycleLength: clampNum(d.initialCycleLength, 18, 60, 28),
        initialPeriodDuration: clampNum(d.initialPeriodDuration, 1, 14, 5),
        lastPeriodDate: sanitizeOptionalDate(d.lastPeriodDate),
        theme: d.theme === 'dark' ? 'dark' : 'light',
        wallpaperId: sanitizeWallpaperId(d.wallpaperId),
        accentPalette: sanitizeAccentPalette(d.accentPalette),
        cardStyle: sanitizeCardStyle(d.cardStyle),
        wallpaperOverlay: sanitizeWallpaperOverlay(d.wallpaperOverlay),
        dateFormat:
          d.dateFormat === 'DD/MM/YYYY' || d.dateFormat === 'YYYY-MM-DD'
            ? d.dateFormat
            : 'MM/DD/YYYY',
        hydrationGoal: clampNum(d.hydrationGoal, 1, 20, 8),
        privacyLockNotice: Boolean(d.privacyLockNotice),
        hidePreviewDetails: Boolean(d.hidePreviewDetails),
        onboardingCompleted: Boolean(d.onboardingCompleted),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!userExists) {
    // Provision initial user & notification docs once
    await saveCloudProfile(uid, profile, true);
    const defaultPrefs = createDefaultNotifications(uid);
    await saveCloudNotifications(uid, defaultPrefs, true);
    return {
      profile,
      notifications: defaultPrefs,
      cycles: [],
      dailyLogs: {},
      checkIns: [],
      journal: [],
    };
  }

  const notifications = createDefaultNotifications(uid);
  try {
    const notifSnap = await getDoc(doc(db, 'users', uid, 'settings', 'notifications'));
    if (notifSnap.exists()) {
      const d = notifSnap.data();
      Object.assign(notifications, {
        ownerId: uid,
        enabled: Boolean(d.enabled),
        morningCheckIn: Boolean(d.morningCheckIn),
        morningTime: sanitizeTime(d.morningTime, '08:30'),
        eveningCheckIn: Boolean(d.eveningCheckIn),
        eveningTime: sanitizeTime(d.eveningTime, '21:00'),
        periodApproaching: Boolean(d.periodApproaching),
        periodApproachingDays: clampNum(d.periodApproachingDays, 1, 10, 3),
        periodStarting: Boolean(d.periodStarting),
        hydrationReminder: Boolean(d.hydrationReminder),
        hydrationIntervalHours: clampNum(d.hydrationIntervalHours, 1, 12, 3),
        wellnessReminder: Boolean(d.wellnessReminder),
        medicationReminder: Boolean(d.medicationReminder),
        medicationTime: sanitizeTime(d.medicationTime, '09:00'),
        selfCareReminder: Boolean(d.selfCareReminder),
        discreetLockScreen: Boolean(d.discreetLockScreen),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `users/${uid}/settings/notifications`
    );
  }

  const cycles: MenstrualCycle[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'cycles'),
      where('ownerId', '==', uid),
      limit(120)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      cycles.push({
        id: docSnap.id,
        ownerId: uid,
        startDate: sanitizeRequiredDate(d.startDate, ''),
        endDate: sanitizeOptionalDate(d.endDate),
        flowSummary:
          d.flowSummary === 'spotting' ||
          d.flowSummary === 'light' ||
          d.flowSummary === 'heavy'
            ? d.flowSummary
            : 'medium',
        notes: clampStr(d.notes, 1000),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/cycles`);
  }

  const dailyLogs: Record<string, DailyLog> = {};
  try {
    const q = query(
      collection(db, 'users', uid, 'dailyLogs'),
      where('ownerId', '==', uid),
      limit(400)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const date = sanitizeRequiredDate(d.date, docSnap.id);
      if (!ISO_DATE_RE.test(date)) return;
      dailyLogs[date] = {
        id: docSnap.id,
        ownerId: uid,
        date,
        bleeding:
          d.bleeding === 'spotting' ||
          d.bleeding === 'light' ||
          d.bleeding === 'medium' ||
          d.bleeding === 'heavy'
            ? d.bleeding
            : 'none',
        painLevel: clampNum(d.painLevel, 0, 10, 0),
        symptoms: Array.isArray(d.symptoms)
          ? d.symptoms.slice(0, 16).map((s) => clampStr(s, 60))
          : [],
        mood: clampStr(d.mood, 40),
        sleepQuality: clampNum(d.sleepQuality, 0, 5, 0),
        energyLevel: clampNum(d.energyLevel, 0, 5, 0),
        appetite:
          d.appetite === 'low' ||
          d.appetite === 'normal' ||
          d.appetite === 'increased' ||
          d.appetite === 'cravings'
            ? d.appetite
            : '',
        hydrationGlasses: clampNum(d.hydrationGlasses, 0, 25, 0),
        notes: clampStr(d.notes, 1500),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/dailyLogs`);
  }

  const checkIns: DailyCheckIn[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'checkIns'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      checkIns.push({
        id: docSnap.id,
        ownerId: uid,
        date: sanitizeRequiredDate(d.date, ''),
        type: d.type === 'evening' ? 'evening' : 'morning',
        sleepOrDay: clampStr(d.sleepOrDay, 60),
        energy: clampStr(d.energy, 60),
        mood: clampStr(d.mood, 60),
        pain: clampStr(d.pain, 100),
        bodyChanges: clampStr(d.bodyChanges, 200),
        appetiteOrTiredness: clampStr(d.appetiteOrTiredness, 80),
        note: clampStr(d.note, 1500),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/checkIns`);
  }

  const journal: JournalEntry[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'journal'),
      where('ownerId', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      journal.push({
        id: docSnap.id,
        ownerId: uid,
        date: sanitizeRequiredDate(d.date, ''),
        title: clampStr(d.title, 120),
        body: clampStr(d.body, 6000),
        mood: clampStr(d.mood, 40),
        isFavorite: Boolean(d.isFavorite),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/journal`);
  }

  return { profile, notifications, cycles, dailyLogs, checkIns, journal };
}

export async function saveCloudProfile(
  uid: string,
  profile: UserProfile,
  forceCreate = false
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload = {
    ownerId: uid,
    displayName: clampStr(profile.displayName.trim() || 'Hilu', 60),
    preferredGreeting: clampStr(profile.preferredGreeting, 120),
    initialCycleLength: clampNum(profile.initialCycleLength, 18, 60, 28),
    initialPeriodDuration: clampNum(profile.initialPeriodDuration, 1, 14, 5),
    lastPeriodDate: sanitizeOptionalDate(profile.lastPeriodDate),
    theme: profile.theme === 'dark' ? 'dark' : 'light',
    wallpaperId: sanitizeWallpaperId(profile.wallpaperId),
    accentPalette: sanitizeAccentPalette(profile.accentPalette),
    cardStyle: sanitizeCardStyle(profile.cardStyle),
    wallpaperOverlay: sanitizeWallpaperOverlay(profile.wallpaperOverlay),
    dateFormat: profile.dateFormat,
    hydrationGoal: clampNum(profile.hydrationGoal, 1, 20, 8),
    privacyLockNotice: Boolean(profile.privacyLockNotice),
    hidePreviewDetails: Boolean(profile.hidePreviewDetails),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
  };
  try {
    if (forceCreate) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          displayName: payload.displayName,
          preferredGreeting: payload.preferredGreeting,
          initialCycleLength: payload.initialCycleLength,
          initialPeriodDuration: payload.initialPeriodDuration,
          lastPeriodDate: payload.lastPeriodDate,
          theme: payload.theme,
          wallpaperId: payload.wallpaperId,
          accentPalette: payload.accentPalette,
          cardStyle: payload.cardStyle,
          wallpaperOverlay: payload.wallpaperOverlay,
          dateFormat: payload.dateFormat,
          hydrationGoal: payload.hydrationGoal,
          privacyLockNotice: payload.privacyLockNotice,
          hidePreviewDetails: payload.hidePreviewDetails,
          onboardingCompleted: payload.onboardingCompleted,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudNotifications(
  uid: string,
  prefs: NotificationPreferences,
  forceCreate = false
): Promise<void> {
  const path = `users/${uid}/settings/notifications`;
  const ref = doc(db, 'users', uid, 'settings', 'notifications');
  const payload = {
    ownerId: uid,
    enabled: Boolean(prefs.enabled),
    morningCheckIn: Boolean(prefs.morningCheckIn),
    morningTime: sanitizeTime(prefs.morningTime, '08:30'),
    eveningCheckIn: Boolean(prefs.eveningCheckIn),
    eveningTime: sanitizeTime(prefs.eveningTime, '21:00'),
    periodApproaching: Boolean(prefs.periodApproaching),
    periodApproachingDays: clampNum(prefs.periodApproachingDays, 1, 10, 3),
    periodStarting: Boolean(prefs.periodStarting),
    hydrationReminder: Boolean(prefs.hydrationReminder),
    hydrationIntervalHours: clampNum(prefs.hydrationIntervalHours, 1, 12, 3),
    wellnessReminder: Boolean(prefs.wellnessReminder),
    medicationReminder: Boolean(prefs.medicationReminder),
    medicationTime: sanitizeTime(prefs.medicationTime, '09:00'),
    selfCareReminder: Boolean(prefs.selfCareReminder),
    discreetLockScreen: Boolean(prefs.discreetLockScreen),
  };
  try {
    if (forceCreate) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          enabled: payload.enabled,
          morningCheckIn: payload.morningCheckIn,
          morningTime: payload.morningTime,
          eveningCheckIn: payload.eveningCheckIn,
          eveningTime: payload.eveningTime,
          periodApproaching: payload.periodApproaching,
          periodApproachingDays: payload.periodApproachingDays,
          periodStarting: payload.periodStarting,
          hydrationReminder: payload.hydrationReminder,
          hydrationIntervalHours: payload.hydrationIntervalHours,
          wellnessReminder: payload.wellnessReminder,
          medicationReminder: payload.medicationReminder,
          medicationTime: payload.medicationTime,
          selfCareReminder: payload.selfCareReminder,
          discreetLockScreen: payload.discreetLockScreen,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudCycle(uid: string, cycle: MenstrualCycle): Promise<void> {
  const path = `users/${uid}/cycles/${cycle.id}`;
  const ref = doc(db, 'users', uid, 'cycles', cycle.id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        startDate: cycle.startDate,
        endDate: sanitizeOptionalDate(cycle.endDate),
        flowSummary: cycle.flowSummary,
        notes: clampStr(cycle.notes, 1000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        startDate: cycle.startDate,
        endDate: sanitizeOptionalDate(cycle.endDate),
        flowSummary: cycle.flowSummary,
        notes: clampStr(cycle.notes, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudCycle(uid: string, cycleId: string): Promise<void> {
  const path = `users/${uid}/cycles/${cycleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cycles', cycleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudDailyLog(uid: string, log: DailyLog): Promise<void> {
  const id = log.date;
  const path = `users/${uid}/dailyLogs/${id}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', id);
  const fields = {
    bleeding: log.bleeding,
    painLevel: clampNum(log.painLevel, 0, 10, 0),
    symptoms: log.symptoms.slice(0, 16).map((s) => clampStr(s, 60)),
    mood: clampStr(log.mood, 40),
    sleepQuality: clampNum(log.sleepQuality, 0, 5, 0),
    energyLevel: clampNum(log.energyLevel, 0, 5, 0),
    appetite: log.appetite,
    hydrationGlasses: clampNum(log.hydrationGlasses, 0, 25, 0),
    notes: clampStr(log.notes, 1500),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: log.date,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudCheckIn(uid: string, checkIn: DailyCheckIn): Promise<void> {
  const path = `users/${uid}/checkIns/${checkIn.id}`;
  const ref = doc(db, 'users', uid, 'checkIns', checkIn.id);
  const fields = {
    sleepOrDay: clampStr(checkIn.sleepOrDay, 60),
    energy: clampStr(checkIn.energy, 60),
    mood: clampStr(checkIn.mood, 60),
    pain: clampStr(checkIn.pain, 100),
    bodyChanges: clampStr(checkIn.bodyChanges, 200),
    appetiteOrTiredness: clampStr(checkIn.appetiteOrTiredness, 80),
    note: clampStr(checkIn.note, 1500),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: checkIn.date,
        type: checkIn.type,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudJournalEntry(
  uid: string,
  entry: JournalEntry
): Promise<void> {
  const path = `users/${uid}/journal/${entry.id}`;
  const ref = doc(db, 'users', uid, 'journal', entry.id);
  const fields = {
    date: entry.date,
    title: clampStr(entry.title, 120),
    body: clampStr(entry.body, 6000),
    mood: clampStr(entry.mood, 40),
    isFavorite: Boolean(entry.isFavorite),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudJournalEntry(
  uid: string,
  entryId: string
): Promise<void> {
  const path = `users/${uid}/journal/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journal', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncCloudPrediction(
  uid: string,
  prediction: CyclePrediction
): Promise<void> {
  const path = `users/${uid}/predictions/latest`;
  const ref = doc(db, 'users', uid, 'predictions', 'latest');
  const fields = {
    nextPeriodStart: sanitizeOptionalDate(prediction.nextPeriodStart),
    nextPeriodRangeStart: sanitizeOptionalDate(prediction.nextPeriodRangeStart),
    nextPeriodRangeEnd: sanitizeOptionalDate(prediction.nextPeriodRangeEnd),
    estimatedOvulation: sanitizeOptionalDate(prediction.estimatedOvulation),
    averageCycleLength: clampNum(prediction.averageCycleLength, 15, 90, 28),
    averagePeriodDuration: clampNum(prediction.averagePeriodDuration, 1, 15, 5),
    confidence: prediction.confidence,
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking snapshot sync
  }
}

export async function syncCloudReport(
  uid: string,
  report: MonthlyReportSummary
): Promise<void> {
  const safeId = report.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const ref = doc(db, 'users', uid, 'reports', safeId);
  const fields = {
    periodKey: sanitizeRequiredDate(report.periodKey, '2026-01-01'),
    cycleDuration: clampNum(report.cycleDuration, 1, 120, 28),
    periodDuration: clampNum(report.periodDuration, 1, 20, 5),
    summary: clampStr(report.summaryText, 2000),
    commonSymptoms: report.commonSymptoms.slice(0, 10).map((s) => clampStr(s.name, 60)),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking report sync
  }
}

export async function deleteAllCloudUserData(uid: string): Promise<void> {
  const subcollections = [
    'settings',
    'cycles',
    'dailyLogs',
    'checkIns',
    'journal',
    'predictions',
    'reports',
  ];
  for (const sub of subcollections) {
    const q = query(
      collection(db, 'users', uid, sub),
      where('ownerId', '==', uid),
      limit(400)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.forEach((docSnap) => batch.delete(docSnap.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(db, 'users', uid));
}
