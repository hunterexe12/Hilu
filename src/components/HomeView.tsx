import {
  Heart,
  Moon,
  NotebookPen,
  Plus,
  Sun,
} from 'lucide-react';
import { BRAND_IMAGES, MOOD_OPTIONS } from '../types';
import { useWellness } from '../context/WellnessContext';
import { CycleRing } from './CycleRing';
import { IconCalendar, IconDroplet } from './Icons';
import { formatFullPrettyDate, formatPrettyDate, todayIso } from '../utils/cycleEngine';

interface HomeViewProps {
  onOpenLogPeriod: () => void;
  onOpenSymptoms: () => void;
  onOpenMorningCheckIn: () => void;
  onOpenEveningCheckIn: () => void;
  onOpenQuickNote: () => void;
  onNavigateCalendar: () => void;
}

function getGreetingForTime(name: string): string {
  const hour = new Date().getHours();
  if (hour < 12) return `Good morning, ${name} ♡`;
  if (hour < 17) return `Good afternoon, ${name} ♡`;
  return `Good evening, ${name} ♡`;
}

export function HomeView({
  onOpenLogPeriod,
  onOpenSymptoms,
  onOpenMorningCheckIn,
  onOpenEveningCheckIn,
  onOpenQuickNote,
  onNavigateCalendar,
}: HomeViewProps) {
  const { data, prediction, incrementHydration, isSampleLoaded, loadSampleData } = useWellness();
  const today = todayIso();
  const todayLog = data.dailyLogs[today];
  const morningDone = data.checkIns.some((c) => c.date === today && c.type === 'morning');
  const eveningDone = data.checkIns.some((c) => c.date === today && c.type === 'evening');
  const hydration = todayLog?.hydrationGlasses ?? 0;
  const hydrationGoal = data.profile.hydrationGoal || 8;
  const moodLabel = MOOD_OPTIONS.find((m) => m.id === todayLog?.mood)?.label || todayLog?.mood || 'Not logged yet';
  const hideDetails = data.profile.hidePreviewDetails;

  const confidenceColor =
    prediction.confidence === 'high'
      ? 'text-sage-600 dark:text-sage-400'
      : prediction.confidence === 'moderate'
      ? 'text-lavender-700 dark:text-lavender-300'
      : 'text-amber-600 dark:text-amber-400';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Greeting Header */}
      <section className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)] mb-1.5">
            {formatFullPrettyDate(today)}
            {isSampleLoaded && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="text-rose-600 dark:text-rose-300 font-medium">Sample preview history</span>
              </>
            )}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[var(--text-primary)] leading-[1.08]">
            {getGreetingForTime(data.profile.displayName || 'Hilu')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl leading-relaxed">
            {data.profile.preferredGreeting || 'A little space dedicated to you.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSymptoms}
          className="hidden md:inline-flex min-h-[42px] px-5 py-2 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-medium transition-colors items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Heart className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" aria-hidden="true" />
          <span>Today’s check</span>
        </button>
      </section>

      {/* Hero Cycle Visualization + Status Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-8 flex flex-col items-center justify-center shadow-[0_12px_36px_-20px_rgba(53,36,52,0.16)]">
          <CycleRing
            prediction={prediction}
            hideDetails={hideDetails}
            onLogPeriod={onOpenLogPeriod}
          />
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-8 flex-1 shadow-[0_12px_36px_-20px_rgba(53,36,52,0.14)]">
            <div className="flex items-baseline justify-between gap-3 mb-4">
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                {hideDetails ? 'Your private rhythm' : prediction.currentPhaseLabel}
              </h2>
              <span className={`text-xs font-medium shrink-0 ${confidenceColor}`}>
                {prediction.confidenceLabel}
              </span>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
              {hideDetails
                ? 'Cycle details are gently hidden while discreet preview is enabled.'
                : prediction.currentPhaseDescription}
            </p>

            {/* Clean hairline metric rows */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-5 pt-5 border-t border-[var(--surface-border)]">
              <div>
                <p className="text-xs text-[var(--text-muted)] mb-1">Next estimated period</p>
                <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
                  {hideDetails
                    ? 'Hidden'
                    : prediction.nextPeriodStart
                    ? formatPrettyDate(prediction.nextPeriodStart)
                    : 'Not yet estimated'}
                </p>
                {!hideDetails && prediction.nextPeriodRangeStart && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                    Range: {formatPrettyDate(prediction.nextPeriodRangeStart)} – {formatPrettyDate(prediction.nextPeriodRangeEnd)}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-[var(--text-muted)] mb-1">Cycle status</p>
                <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
                  {hideDetails
                    ? 'Active'
                    : prediction.daysUntilNextPeriod !== null
                    ? prediction.daysUntilNextPeriod > 0
                      ? `In ${prediction.daysUntilNextPeriod} days`
                      : prediction.daysUntilNextPeriod === 0
                      ? 'Expected today'
                      : 'Check in'
                    : 'No history'}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {hideDetails ? 'Open profile to reveal' : prediction.statusMessage}
                </p>
              </div>

              <div>
                <p className="text-xs text-[var(--text-muted)] mb-1">Avg. cycle length</p>
                <p className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                  {prediction.completedCycleCount > 0
                    ? `${prediction.weightedCycleLength} days`
                    : `${prediction.averageCycleLength} days (initial)`}
                </p>
              </div>

              <div>
                <p className="text-xs text-[var(--text-muted)] mb-1">Est. ovulation window</p>
                <p className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                  {hideDetails
                    ? 'Hidden'
                    : prediction.fertileWindowStart
                    ? `${formatPrettyDate(prediction.fertileWindowStart)} – ${formatPrettyDate(prediction.fertileWindowEnd)}`
                    : 'Needs start date'}
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-muted)] mt-5 pt-4 border-t border-[var(--surface-border)] leading-relaxed">
              {prediction.confidenceReason} Predictions are calendar estimates only and are not reliable contraception.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Actions Strip */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Log period', icon: IconDroplet, onClick: onOpenLogPeriod },
            { label: 'Record symptoms', icon: Plus, onClick: onOpenSymptoms },
            { label: 'Record mood', icon: Heart, onClick: onOpenSymptoms },
            { label: 'Personal note', icon: NotebookPen, onClick: onOpenQuickNote },
            { label: 'View calendar', icon: IconCalendar, onClick: onNavigateCalendar },
          ].map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="min-h-[56px] px-4 py-3 rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] hover:bg-[var(--surface-subtle)] transition-colors flex items-center gap-3 text-left text-sm font-medium text-[var(--text-primary)]"
            >
              <Icon className="w-4 h-4 accent-text shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Daily Check-Ins */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button
          type="button"
          onClick={onOpenMorningCheckIn}
          className="group relative rounded-3xl overflow-hidden text-left min-h-[200px] flex flex-col justify-end p-6 sm:p-7 border border-[var(--surface-border)] bg-plum-900"
        >
          <img
            src={BRAND_IMAGES.morningLight}
            alt="Warm morning sunlight falling across herbal tea and lavender"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-plum-950/85 via-plum-950/40 to-plum-950/15" />
          <div className="relative z-10 text-white">
            <div className="flex items-center gap-2 text-xs text-rose-100/90 mb-1.5">
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Morning check-in</span>
              <span aria-hidden="true">·</span>
              <span>{morningDone ? 'Completed today' : data.notifications.morningTime}</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl leading-tight mb-1">
              {morningDone ? 'Thank you for checking in ♡' : 'How did you sleep last night?'}
            </h3>
            <p className="text-xs text-rose-100/85 leading-relaxed">
              {morningDone
                ? 'Tap anytime to revisit or gently update your morning note.'
                : 'A soft 7-question check-in to begin your morning with awareness.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenEveningCheckIn}
          className="group relative rounded-3xl overflow-hidden text-left min-h-[200px] flex flex-col justify-end p-6 sm:p-7 border border-[var(--surface-border)] bg-plum-950"
        >
          <img
            src={BRAND_IMAGES.eveningCalm}
            alt="Candlelight beside a linen journal and bowl of chamomile and lavender"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-plum-950/90 via-plum-950/45 to-plum-950/20" />
          <div className="relative z-10 text-white">
            <div className="flex items-center gap-2 text-xs text-lavender-200/90 mb-1.5">
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Evening check-in</span>
              <span aria-hidden="true">·</span>
              <span>{eveningDone ? 'Completed today' : data.notifications.eveningTime}</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl leading-tight mb-1">
              {eveningDone ? 'Rest gently tonight ♡' : 'Before you end your day'}
            </h3>
            <p className="text-xs text-rose-100/85 leading-relaxed">
              {eveningDone
                ? 'Saved to your personal history. Tap to add a closing reflection.'
                : 'Unwind and note any discomfort, moods, or moments worth keeping.'}
            </p>
          </div>
        </button>
      </section>

      {/* Today's Wellness Summary & Hydration */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
              Today’s wellness summary
            </h2>
            <button
              type="button"
              onClick={onOpenSymptoms}
              className="text-xs font-medium text-rose-600 dark:text-rose-300 underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
            >
              Update log
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-5 border-b border-[var(--surface-border)]">
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">Daily mood</p>
              <p className="text-base font-semibold text-[var(--text-primary)] capitalize">
                {moodLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">Energy &amp; sleep</p>
              <p className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {todayLog?.energyLevel ? `${todayLog.energyLevel}/5` : '—'}
                <span className="mx-1.5 font-normal text-[var(--text-muted)]">·</span>
                {todayLog?.sleepQuality ? `${todayLog.sleepQuality}/5` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">Flow / pain</p>
              <p className="text-base font-semibold text-[var(--text-primary)] capitalize tabular-nums">
                {todayLog?.bleeding && todayLog.bleeding !== 'none' ? todayLog.bleeding : 'None'}
                {todayLog?.painLevel ? ` · ${todayLog.painLevel}/10` : ''}
              </p>
            </div>
          </div>

          <div className="pt-5">
            <p className="text-xs text-[var(--text-muted)] mb-1.5">Latest recorded symptoms</p>
            {todayLog?.symptoms && todayLog.symptoms.length > 0 ? (
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                {todayLog.symptoms.join(' · ')}
              </p>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                No symptoms recorded for today yet. Notice how your body feels whenever you have a quiet moment.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">Hydration &amp; self-care</p>
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)] mb-2">
              {hydration} of {hydrationGoal} glasses
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-5">
              A gentle reminder that steady hydration supports comfort, clarity, and softer energy throughout every phase.
            </p>

            {/* Clean linear hydration progress */}
            <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden mb-5">
              <div
                className="h-full rounded-full bg-lavender-500 dark:bg-lavender-300 transition-all duration-300"
                style={{ width: `${Math.min(100, (hydration / hydrationGoal) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void incrementHydration(today)}
              className="min-h-[42px] px-5 py-2 rounded-full bg-lavender-100 hover:bg-lavender-200 dark:bg-plum-800 dark:hover:bg-plum-700 text-lavender-700 dark:text-lavender-200 text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <IconDroplet className="w-4 h-4" />
              <span>Add glass</span>
            </button>
            {!prediction.hasData && (
              <button
                type="button"
                onClick={() => void loadSampleData()}
                className="text-xs text-rose-600 dark:text-rose-300 underline underline-offset-4 hover:opacity-80"
              >
                Load sample history
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
