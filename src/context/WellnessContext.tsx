import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  buildSamplePreviewData,
  createEmptySnapshot,
} from '../lib/defaults';
import {
  clearCustomWallpaper,
  loadCustomWallpaper,
  saveCustomWallpaper,
} from '../lib/appearance';
import {
  clearLocalSnapshot,
  deleteAllCloudUserData,
  deleteCloudCycle,
  deleteCloudJournalEntry,
  loadCloudSnapshot,
  loadLocalSnapshot,
  makeSafeId,
  saveCloudCheckIn,
  saveCloudCycle,
  saveCloudDailyLog,
  saveCloudJournalEntry,
  saveCloudNotifications,
  saveCloudProfile,
  saveLocalSnapshot,
  syncCloudPrediction,
  syncCloudReport,
} from '../lib/repository';
import { buildCyclePrediction, todayIso } from '../utils/cycleEngine';
import { analyzeInsights, generateMonthlyReports } from '../utils/insightsEngine';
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

type StorageMode = 'gate' | 'local' | 'cloud';

interface WellnessContextValue {
  authReady: boolean;
  loading: boolean;
  user: User | null;
  mode: StorageMode;
  errorBanner: string | null;
  toastMessage: string | null;
  isSampleLoaded: boolean;
  customWallpaperUrl: string | null;
  data: AppDataSnapshot;
  prediction: CyclePrediction;
  insightsData: ReturnType<typeof analyzeInsights>;
  reports: MonthlyReportSummary[];
  clearError: () => void;
  showToast: (msg: string) => void;
  signInGoogle: () => Promise<void>;
  enterLocalMode: () => void;
  signOutAccount: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  setCustomWallpaper: (dataUrl: string | null) => Promise<void>;
  updateNotifications: (patch: Partial<NotificationPreferences>) => Promise<void>;
  saveCycle: (cycle: Omit<MenstrualCycle, 'ownerId' | 'id'> & { id?: string }) => Promise<void>;
  deleteCycle: (cycleId: string) => Promise<void>;
  saveDailyLog: (date: string, patch: Partial<DailyLog>) => Promise<void>;
  incrementHydration: (date?: string) => Promise<void>;
  saveCheckIn: (entry: Omit<DailyCheckIn, 'id' | 'ownerId'>) => Promise<void>;
  saveJournalEntry: (entry: Omit<JournalEntry, 'id' | 'ownerId'> & { id?: string }) => Promise<void>;
  deleteJournalEntry: (entryId: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => Promise<void>;
  deleteAllData: () => Promise<void>;
}

const WellnessContext = createContext<WellnessContextValue | null>(null);

const LOCAL_ACTIVE_FLAG = 'for-hilu-only-local-active';

export function WellnessProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<StorageMode>('gate');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [data, setData] = useState<AppDataSnapshot>(() =>
    createEmptySnapshot('local-hilu', 'Hilu')
  );
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(() =>
    typeof window !== 'undefined' ? loadCustomWallpaper() : null
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Apply light/dark theme, accent palette, and card style to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', data.profile.theme === 'dark');
    root.setAttribute('data-accent', data.profile.accentPalette || 'plum');
    root.setAttribute('data-card-style', data.profile.cardStyle || 'solid');
  }, [data.profile.theme, data.profile.accentPalette, data.profile.cardStyle]);

  // Auth listener
  useEffect(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setLoading(true);
        try {
          const snapshot = await loadCloudSnapshot(
            nextUser.uid,
            nextUser.displayName?.split(' ')[0] || 'Hilu'
          );
          setData(snapshot);
          setMode('cloud');
          setErrorBanner(null);
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? 'We could not load your encrypted cloud records right now. Please try refreshing.'
              : 'Unable to connect to your private cloud space.'
          );
          setMode('cloud');
        } finally {
          setLoading(false);
          setAuthReady(true);
        }
      } else {
        const localActive =
          autostart || localStorage.getItem(LOCAL_ACTIVE_FLAG) === '1';
        if (localActive) {
          const localSnap = loadLocalSnapshot();
          if (autostart && !localSnap.profile.onboardingCompleted) {
            localSnap.profile.onboardingCompleted = true;
            saveLocalSnapshot(localSnap);
          }
          setData(localSnap);
          setMode('local');
        } else {
          setMode('gate');
        }
        setLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Persist local snapshots safely
  const commitLocal = useCallback((next: AppDataSnapshot) => {
    setData(next);
    saveLocalSnapshot(next);
  }, []);

  const prediction = useMemo(
    () =>
      buildCyclePrediction({
        cycles: data.cycles,
        initialCycleLength: data.profile.initialCycleLength,
        initialPeriodDuration: data.profile.initialPeriodDuration,
        lastPeriodDate: data.profile.lastPeriodDate,
        referenceDate: todayIso(),
      }),
    [
      data.cycles,
      data.profile.initialCycleLength,
      data.profile.initialPeriodDuration,
      data.profile.lastPeriodDate,
    ]
  );

  const insightsData = useMemo(
    () =>
      analyzeInsights({
        cycles: data.cycles,
        dailyLogs: data.dailyLogs,
        checkIns: data.checkIns,
        prediction,
      }),
    [data.cycles, data.dailyLogs, data.checkIns, prediction]
  );

  const reports = useMemo(
    () =>
      generateMonthlyReports({
        cycles: data.cycles,
        dailyLogs: data.dailyLogs,
        journal: data.journal,
        prediction,
      }),
    [data.cycles, data.dailyLogs, data.journal, prediction]
  );

  const isSampleLoaded = useMemo(
    () => data.cycles.some((c) => c.id.startsWith('sample-cycle-')),
    [data.cycles]
  );

  const signInGoogle = useCallback(async () => {
    setErrorBanner(null);
    try {
      await signInWithPopup(auth, googleProvider);
      localStorage.removeItem(LOCAL_ACTIVE_FLAG);
    } catch {
      setErrorBanner('Sign-in was canceled or blocked. You can also continue in private local mode.');
    }
  }, []);

  const enterLocalMode = useCallback(() => {
    localStorage.setItem(LOCAL_ACTIVE_FLAG, '1');
    setData(loadLocalSnapshot());
    setMode('local');
    setErrorBanner(null);
  }, []);

  const signOutAccount = useCallback(async () => {
    if (mode === 'cloud') {
      await signOut(auth);
    }
    localStorage.removeItem(LOCAL_ACTIVE_FLAG);
    setData(createEmptySnapshot('local-hilu', 'Hilu'));
    setMode('gate');
  }, [mode]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const nextProfile: UserProfile = {
        ...data.profile,
        ...patch,
        ownerId: mode === 'cloud' && user ? user.uid : 'local-hilu',
      };
      if (mode === 'cloud' && user) {
        setData((prev) => ({ ...prev, profile: nextProfile }));
        await saveCloudProfile(user.uid, nextProfile);
      } else {
        commitLocal({ ...data, profile: nextProfile });
      }
      showToast('Preferences saved');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const setCustomWallpaper = useCallback(
    async (dataUrl: string | null) => {
      if (dataUrl) {
        const saved = saveCustomWallpaper(dataUrl);
        if (!saved) {
          showToast('Image is too large for device storage. Try a smaller photo.');
          return;
        }
        setCustomWallpaperUrl(dataUrl);
        await updateProfile({ wallpaperId: 'custom' });
      } else {
        clearCustomWallpaper();
        setCustomWallpaperUrl(null);
        if (data.profile.wallpaperId === 'custom') {
          await updateProfile({ wallpaperId: 'none' });
        } else {
          showToast('Custom wallpaper removed');
        }
      }
    },
    [data.profile.wallpaperId, showToast, updateProfile]
  );

  const updateNotifications = useCallback(
    async (patch: Partial<NotificationPreferences>) => {
      const nextPrefs: NotificationPreferences = {
        ...data.notifications,
        ...patch,
        ownerId: mode === 'cloud' && user ? user.uid : 'local-hilu',
      };
      if (mode === 'cloud' && user) {
        setData((prev) => ({ ...prev, notifications: nextPrefs }));
        await saveCloudNotifications(user.uid, nextPrefs);
      } else {
        commitLocal({ ...data, notifications: nextPrefs });
      }
      showToast('Reminder settings updated');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const saveCycle = useCallback(
    async (input: Omit<MenstrualCycle, 'ownerId' | 'id'> & { id?: string }) => {
      const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
      const id = input.id && !input.id.includes(' ') ? input.id : makeSafeId('cycle');
      const nowIso = new Date().toISOString();
      const record: MenstrualCycle = {
        id,
        ownerId,
        startDate: input.startDate,
        endDate: input.endDate,
        flowSummary: input.flowSummary,
        notes: input.notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const existingIdx = data.cycles.findIndex((c) => c.id === id);
      const nextCycles =
        existingIdx >= 0
          ? data.cycles.map((c) => (c.id === id ? { ...c, ...record, createdAt: c.createdAt ?? nowIso } : c))
          : [...data.cycles, record];
      nextCycles.sort((a, b) => a.startDate.localeCompare(b.startDate));

      const nextProfile: UserProfile = {
        ...data.profile,
        lastPeriodDate: nextCycles[nextCycles.length - 1]?.startDate || data.profile.lastPeriodDate,
      };

      const nextSnapshot = { ...data, cycles: nextCycles, profile: nextProfile };
      if (mode === 'cloud' && user) {
        setData(nextSnapshot);
        await saveCloudCycle(user.uid, record);
        await saveCloudProfile(user.uid, nextProfile);
        const updatedPred = buildCyclePrediction({
          cycles: nextCycles,
          initialCycleLength: nextProfile.initialCycleLength,
          initialPeriodDuration: nextProfile.initialPeriodDuration,
          lastPeriodDate: nextProfile.lastPeriodDate,
        });
        await syncCloudPrediction(user.uid, updatedPred);
        const updatedReports = generateMonthlyReports({
          cycles: nextCycles,
          dailyLogs: data.dailyLogs,
          journal: data.journal,
          prediction: updatedPred,
        });
        if (updatedReports[0]) {
          await syncCloudReport(user.uid, updatedReports[0]);
        }
      } else {
        commitLocal(nextSnapshot);
      }
      showToast(existingIdx >= 0 ? 'Period record updated' : 'Period recorded');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const deleteCycle = useCallback(
    async (cycleId: string) => {
      const nextCycles = data.cycles.filter((c) => c.id !== cycleId);
      const nextSnapshot = { ...data, cycles: nextCycles };
      if (mode === 'cloud' && user) {
        setData(nextSnapshot);
        await deleteCloudCycle(user.uid, cycleId);
      } else {
        commitLocal(nextSnapshot);
      }
      showToast('Period record removed');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const saveDailyLog = useCallback(
    async (date: string, patch: Partial<DailyLog>) => {
      const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
      const nowIso = new Date().toISOString();
      const prev: DailyLog = data.dailyLogs[date] ?? {
        id: date,
        ownerId,
        date,
        bleeding: 'none',
        painLevel: 0,
        symptoms: [],
        mood: '',
        sleepQuality: 0,
        energyLevel: 0,
        appetite: '',
        hydrationGlasses: 0,
        notes: '',
        createdAt: nowIso,
      };
      const updated: DailyLog = {
        ...prev,
        ...patch,
        id: date,
        ownerId,
        date,
        updatedAt: nowIso,
      };
      const nextLogs = { ...data.dailyLogs, [date]: updated };
      if (mode === 'cloud' && user) {
        setData((curr) => ({ ...curr, dailyLogs: nextLogs }));
        await saveCloudDailyLog(user.uid, updated);
      } else {
        commitLocal({ ...data, dailyLogs: nextLogs });
      }
    },
    [commitLocal, data, mode, user]
  );

  const incrementHydration = useCallback(
    async (date: string = todayIso()) => {
      const current = data.dailyLogs[date]?.hydrationGlasses ?? 0;
      const next = Math.min(20, current + 1);
      await saveDailyLog(date, { hydrationGlasses: next });
      showToast(`Hydration logged (${next}/${data.profile.hydrationGoal})`);
    },
    [data.dailyLogs, data.profile.hydrationGoal, saveDailyLog, showToast]
  );

  const saveCheckIn = useCallback(
    async (input: Omit<DailyCheckIn, 'id' | 'ownerId'>) => {
      const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
      const id = `${input.date}_${input.type}`;
      const nowIso = new Date().toISOString();
      const record: DailyCheckIn = {
        ...input,
        id,
        ownerId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const exists = data.checkIns.some((c) => c.id === id);
      const nextCheckIns = exists
        ? data.checkIns.map((c) => (c.id === id ? { ...c, ...record, createdAt: c.createdAt ?? nowIso } : c))
        : [record, ...data.checkIns];

      // Mirror mood / energy / sleep softly onto daily log if provided
      const logPatch: Partial<DailyLog> = {};
      if (input.mood) logPatch.mood = input.mood.toLowerCase();
      if (Object.keys(logPatch).length > 0) {
        await saveDailyLog(input.date, logPatch);
      }

      if (mode === 'cloud' && user) {
        setData((curr) => ({ ...curr, checkIns: nextCheckIns }));
        await saveCloudCheckIn(user.uid, record);
      } else {
        commitLocal({ ...data, checkIns: nextCheckIns });
      }
      showToast(
        input.type === 'morning'
          ? 'Morning check-in saved ♡'
          : 'Evening check-in saved ♡'
      );
    },
    [commitLocal, data, mode, saveDailyLog, showToast, user]
  );

  const saveJournalEntry = useCallback(
    async (input: Omit<JournalEntry, 'id' | 'ownerId'> & { id?: string }) => {
      const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
      const id = input.id || makeSafeId('journal');
      const nowIso = new Date().toISOString();
      const record: JournalEntry = {
        ...input,
        id,
        ownerId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const exists = data.journal.some((j) => j.id === id);
      const nextJournal = exists
        ? data.journal.map((j) => (j.id === id ? { ...j, ...record, createdAt: j.createdAt ?? nowIso } : j))
        : [record, ...data.journal];

      if (mode === 'cloud' && user) {
        setData((curr) => ({ ...curr, journal: nextJournal }));
        await saveCloudJournalEntry(user.uid, record);
      } else {
        commitLocal({ ...data, journal: nextJournal });
      }
      showToast(exists ? 'Journal entry updated' : 'Saved to your journal');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string) => {
      const nextJournal = data.journal.filter((j) => j.id !== entryId);
      if (mode === 'cloud' && user) {
        setData((curr) => ({ ...curr, journal: nextJournal }));
        await deleteCloudJournalEntry(user.uid, entryId);
      } else {
        commitLocal({ ...data, journal: nextJournal });
      }
      showToast('Journal entry deleted');
    },
    [commitLocal, data, mode, showToast, user]
  );

  const loadSampleData = useCallback(async () => {
    const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
    const sample = buildSamplePreviewData(ownerId);
    sample.profile.displayName = data.profile.displayName || 'Hilu';
    sample.profile.theme = data.profile.theme;
    sample.profile.wallpaperId = data.profile.wallpaperId;
    sample.profile.accentPalette = data.profile.accentPalette;
    sample.profile.cardStyle = data.profile.cardStyle;
    sample.profile.wallpaperOverlay = data.profile.wallpaperOverlay;
    if (mode === 'cloud' && user) {
      setData(sample);
      await saveCloudProfile(user.uid, sample.profile);
      await Promise.all([
        ...sample.cycles.map((c) => saveCloudCycle(user.uid, c)),
        ...Object.values(sample.dailyLogs).map((l) => saveCloudDailyLog(user.uid, l)),
        ...sample.checkIns.map((ci) => saveCloudCheckIn(user.uid, ci)),
        ...sample.journal.map((j) => saveCloudJournalEntry(user.uid, j)),
      ]);
    } else {
      commitLocal(sample);
    }
    showToast('Sample preview history loaded');
  }, [
    commitLocal,
    data.profile.accentPalette,
    data.profile.cardStyle,
    data.profile.displayName,
    data.profile.theme,
    data.profile.wallpaperId,
    data.profile.wallpaperOverlay,
    mode,
    showToast,
    user,
  ]);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'For Hilu Only',
        exportedAt: new Date().toISOString(),
        data,
      },
      null,
      2
    );
  }, [data]);

  const importBackupJson = useCallback(
    async (jsonText: string) => {
      const parsed = JSON.parse(jsonText) as { data?: AppDataSnapshot };
      if (!parsed.data || !parsed.data.profile) {
        throw new Error('This file does not look like a valid For Hilu Only backup.');
      }
      const ownerId = mode === 'cloud' && user ? user.uid : 'local-hilu';
      const restored: AppDataSnapshot = {
        profile: { ...parsed.data.profile, ownerId },
        notifications: { ...parsed.data.notifications, ownerId },
        cycles: (parsed.data.cycles ?? []).map((c) => ({ ...c, ownerId })),
        dailyLogs: Object.fromEntries(
          Object.entries(parsed.data.dailyLogs ?? {}).map(([k, v]) => [k, { ...v, ownerId }])
        ),
        checkIns: (parsed.data.checkIns ?? []).map((c) => ({ ...c, ownerId })),
        journal: (parsed.data.journal ?? []).map((j) => ({ ...j, ownerId })),
      };
      if (mode === 'cloud' && user) {
        setData(restored);
        await saveCloudProfile(user.uid, restored.profile);
        await saveCloudNotifications(user.uid, restored.notifications);
        await Promise.all([
          ...restored.cycles.map((c) => saveCloudCycle(user.uid, c)),
          ...Object.values(restored.dailyLogs).map((l) => saveCloudDailyLog(user.uid, l)),
          ...restored.checkIns.map((ci) => saveCloudCheckIn(user.uid, ci)),
          ...restored.journal.map((j) => saveCloudJournalEntry(user.uid, j)),
        ]);
      } else {
        commitLocal(restored);
      }
      showToast('Backup restored successfully');
    },
    [commitLocal, mode, showToast, user]
  );

  const deleteAllData = useCallback(async () => {
    if (mode === 'cloud' && user) {
      await deleteAllCloudUserData(user.uid);
      await signOut(auth);
    }
    clearLocalSnapshot();
    clearCustomWallpaper();
    setCustomWallpaperUrl(null);
    localStorage.removeItem(LOCAL_ACTIVE_FLAG);
    setData(createEmptySnapshot('local-hilu', 'Hilu'));
    setMode('gate');
    showToast('All personal data deleted');
  }, [mode, showToast, user]);

  const value = useMemo<WellnessContextValue>(
    () => ({
      authReady,
      loading,
      user,
      mode,
      errorBanner,
      toastMessage,
      isSampleLoaded,
      customWallpaperUrl,
      data,
      prediction,
      insightsData,
      reports,
      clearError: () => setErrorBanner(null),
      showToast,
      signInGoogle,
      enterLocalMode,
      signOutAccount,
      updateProfile,
      setCustomWallpaper,
      updateNotifications,
      saveCycle,
      deleteCycle,
      saveDailyLog,
      incrementHydration,
      saveCheckIn,
      saveJournalEntry,
      deleteJournalEntry,
      loadSampleData,
      exportBackupJson,
      importBackupJson,
      deleteAllData,
    }),
    [
      authReady,
      loading,
      user,
      mode,
      errorBanner,
      toastMessage,
      isSampleLoaded,
      customWallpaperUrl,
      data,
      prediction,
      insightsData,
      reports,
      showToast,
      signInGoogle,
      enterLocalMode,
      signOutAccount,
      updateProfile,
      setCustomWallpaper,
      updateNotifications,
      saveCycle,
      deleteCycle,
      saveDailyLog,
      incrementHydration,
      saveCheckIn,
      saveJournalEntry,
      deleteJournalEntry,
      loadSampleData,
      exportBackupJson,
      importBackupJson,
      deleteAllData,
    ]
  );

  return (
    <WellnessContext.Provider value={value}>{children}</WellnessContext.Provider>
  );
}

export function useWellness() {
  const ctx = useContext(WellnessContext);
  if (!ctx) throw new Error('useWellness must be used inside WellnessProvider');
  return ctx;
}
