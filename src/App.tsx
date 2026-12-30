import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WellnessProvider, useWellness } from './context/WellnessContext';
import { WelcomeGate } from './components/WelcomeGate';
import { OnboardingModal } from './components/OnboardingModal';
import { HomeView } from './components/HomeView';
import { CalendarView } from './components/CalendarView';
import { InsightsView } from './components/InsightsView';
import { JournalView } from './components/JournalView';
import { ProfileView } from './components/ProfileView';
import { LogPeriodModal } from './components/LogPeriodModal';
import { DailyLogModal } from './components/DailyLogModal';
import { CheckInModal } from './components/CheckInModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  IconBrandMark,
  IconCalendar,
  IconHome,
  IconInsights,
  IconJournal,
  IconProfile,
} from './components/Icons';
import { WALLPAPER_PRESETS } from './lib/appearance';
import type { AppTab, CheckInType, WallpaperOverlay } from './types';
import { todayIso } from './utils/cycleEngine';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: typeof IconHome;
}[] = [
  { id: 'home', label: 'Home', icon: IconHome },
  { id: 'calendar', label: 'Calendar', icon: IconCalendar },
  { id: 'insights', label: 'Insights', icon: IconInsights },
  { id: 'journal', label: 'Journal', icon: IconJournal },
  { id: 'profile', label: 'Profile', icon: IconProfile },
];

function getScrimClass(overlay: WallpaperOverlay): string {
  if (overlay === 'soft') {
    return 'bg-[#faf7f5]/50 dark:bg-[#161016]/52';
  }
  if (overlay === 'deep') {
    return 'bg-[#faf7f5]/82 dark:bg-[#161016]/84';
  }
  return 'bg-[#faf7f5]/68 dark:bg-[#161016]/70';
}

function SanctuaryApp() {
  const {
    authReady,
    loading,
    mode,
    data,
    customWallpaperUrl,
    toastMessage,
    errorBanner,
    clearError,
  } = useWellness();

  const [tab, setTab] = useState<AppTab>('home');
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [dailyLogDate, setDailyLogDate] = useState<string | null>(null);
  const [checkInModal, setCheckInModal] = useState<CheckInType | null>(null);
  const [newJournalTrigger, setNewJournalTrigger] = useState(0);

  if (!authReady || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)]">
        <div className="text-center animate-fade-in flex flex-col items-center">
          <IconBrandMark className="w-10 h-10 text-[var(--text-primary)] mb-3" />
          <p className="font-display text-3xl text-[var(--text-primary)] mb-1.5">
            For Hilu Only ♡
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Opening your private space…
          </p>
        </div>
      </div>
    );
  }

  if (mode === 'gate') {
    return <WelcomeGate />;
  }

  const wallpaperId = data.profile.wallpaperId || 'none';
  const wallpaperOverlay = data.profile.wallpaperOverlay || 'balanced';
  const preset =
    wallpaperId !== 'custom'
      ? WALLPAPER_PRESETS.find((w) => w.id === wallpaperId)
      : undefined;
  const activeImageUrl =
    wallpaperId === 'custom'
      ? customWallpaperUrl
      : preset?.kind === 'image'
      ? preset.imageUrl
      : null;
  const activeGradientClass =
    preset?.kind === 'gradient' ? `wp-${preset.id}` : '';
  const hasWallpaper = Boolean(activeImageUrl || activeGradientClass);

  return (
    <div
      className={`min-h-screen relative text-[var(--text-primary)] flex flex-col ${
        hasWallpaper ? 'bg-transparent' : 'bg-[var(--surface-canvas)]'
      }`}
    >
      {/* Active Wallpaper Backdrop Layer */}
      {hasWallpaper && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
        >
          {activeImageUrl ? (
            <>
              <img
                src={activeImageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className={`absolute inset-0 transition-colors duration-300 ${getScrimClass(wallpaperOverlay)}`} />
            </>
          ) : (
            <div className={`absolute inset-0 ${activeGradientClass}`} />
          )}
        </div>
      )}

      {/* Foreground App Shell */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Clean 3-zone Desktop Top Bar / Compact Mobile Top Bar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 backdrop-blur-md bg-[var(--surface-canvas)]/88 border-b border-[var(--surface-border)]">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => setTab('home')}
              className="flex items-center gap-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              <IconBrandMark className="w-6 h-6 shrink-0" />
              <span>For Hilu Only ♡</span>
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
            >
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 flex items-center gap-1.5 ${
                      active
                        ? 'text-[var(--text-primary)] accent-border'
                        : 'border-transparent hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" active={active} strokeWidth={1.65} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setPeriodModalOpen(true)}
              className="accent-btn min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log period</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-7 pb-28 md:pb-14">
          {errorBanner && (
            <div
              role="alert"
              className="mb-6 rounded-2xl border border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-4"
            >
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={clearError}
                className="underline font-medium shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {tab === 'home' && (
            <HomeView
              onOpenLogPeriod={() => setPeriodModalOpen(true)}
              onOpenSymptoms={() => setDailyLogDate(todayIso())}
              onOpenMorningCheckIn={() => setCheckInModal('morning')}
              onOpenEveningCheckIn={() => setCheckInModal('evening')}
              onOpenQuickNote={() => {
                setTab('journal');
                setNewJournalTrigger((n) => n + 1);
              }}
              onNavigateCalendar={() => setTab('calendar')}
            />
          )}

          {tab === 'calendar' && (
            <CalendarView
              onEditDayLog={(dt) => setDailyLogDate(dt)}
              onOpenLogPeriod={() => setPeriodModalOpen(true)}
            />
          )}

          {tab === 'insights' && (
            <InsightsView onOpenLogPeriod={() => setPeriodModalOpen(true)} />
          )}

          {tab === 'journal' && <JournalView openNewTrigger={newJournalTrigger} />}

          {tab === 'profile' && <ProfileView />}
        </main>

        {/* Quiet Editorial Footer on Desktop */}
        <footer className="hidden md:block border-t border-[var(--surface-border)] py-6 px-8 backdrop-blur-sm bg-[var(--surface-canvas)]/55">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-display text-sm text-[var(--text-secondary)]">
              For Hilu Only ♡
            </span>
            <span>A little reminder that taking care of yourself matters.</span>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (5 tabs, pixel-perfect geometric icons) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe backdrop-blur-md bg-[var(--surface-card)]/94 border-t border-[var(--surface-border)] grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'accent-text' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" active={active} strokeWidth={active ? 1.85 : 1.55} />
              <span className="text-[10px] font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-plum-800 dark:bg-rose-200 text-white dark:text-plum-950 text-xs font-medium shadow-lg whitespace-nowrap animate-fade-in"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />

      {/* Modals */}
      <OnboardingModal />
      <LogPeriodModal
        open={periodModalOpen}
        onClose={() => setPeriodModalOpen(false)}
      />
      <DailyLogModal
        open={Boolean(dailyLogDate)}
        date={dailyLogDate ?? undefined}
        onClose={() => setDailyLogDate(null)}
      />
      <CheckInModal
        open={Boolean(checkInModal)}
        type={checkInModal ?? 'morning'}
        onClose={() => setCheckInModal(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WellnessProvider>
        <SanctuaryApp />
      </WellnessProvider>
    </ErrorBoundary>
  );
}
