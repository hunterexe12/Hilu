import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets, NotebookPen, Plus } from 'lucide-react';
import { useWellness } from '../context/WellnessContext';
import {
  formatFullPrettyDate,
  formatPrettyDate,
  getCalendarDayStatus,
  todayIso,
} from '../utils/cycleEngine';
import { ModalShell } from './ModalShell';

interface CalendarViewProps {
  onEditDayLog: (date: string) => void;
  onOpenLogPeriod: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({ onEditDayLog, onOpenLogPeriod }: CalendarViewProps) {
  const { data, prediction } = useWellness();
  const today = todayIso();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const checkInDates = useMemo(
    () => new Set(data.checkIns.map((c) => c.date)),
    [data.checkIns]
  );
  const journalDates = useMemo(
    () => new Set(data.journal.map((j) => j.date)),
    [data.journal]
  );

  const monthTitle = useMemo(() => {
    return new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [cursor]);

  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const list: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(cursor.month + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      list.push(`${cursor.year}-${m}-${dayStr}`);
    }
    return list;
  }, [cursor]);

  const goPrev = () => {
    setCursor((c) =>
      c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
    );
  };

  const goNext = () => {
    setCursor((c) =>
      c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
    );
  };

  const selectedStatus = selectedDate
    ? getCalendarDayStatus({
        date: selectedDate,
        cycles: data.cycles,
        prediction,
        dailyLogs: data.dailyLogs,
        checkInDates,
        journalDates,
      })
    : null;
  const selectedLog = selectedDate ? data.dailyLogs[selectedDate] : undefined;
  const selectedCheckIns = selectedDate
    ? data.checkIns.filter((c) => c.date === selectedDate)
    : [];
  const selectedJournals = selectedDate
    ? data.journal.filter((j) => j.date === selectedDate)
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)] mb-1">Cycle calendar</p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[var(--text-primary)]">
            {monthTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous month"
            className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCursor({ year: now.getFullYear(), month: now.getMonth() });
            }}
            className="min-h-[44px] px-4 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next month"
            className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Main Calendar Grid */}
      <section className="max-w-4xl mx-auto rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-4 sm:p-7 shadow-[0_12px_36px_-20px_rgba(53,36,52,0.12)]">
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2.5">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] sm:text-xs font-medium text-[var(--text-muted)] py-1"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((dateIso, idx) => {
            if (!dateIso) return <div key={`empty-${idx}`} className="aspect-square md:aspect-[4/3] max-h-[82px]" />;
            const st = getCalendarDayStatus({
              date: dateIso,
              cycles: data.cycles,
              prediction,
              dailyLogs: data.dailyLogs,
              checkInDates,
              journalDates,
            });
            const dayNum = Number(dateIso.split('-')[2]);
            const isToday = dateIso === today;

            let bgClass = 'bg-transparent hover:bg-[var(--surface-subtle)] text-[var(--text-primary)]';
            let borderClass = isToday
              ? 'ring-2 ring-plum-700 dark:ring-rose-300'
              : 'border border-transparent';

            if (st.isRecordedPeriod) {
              bgClass = 'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:text-plum-950';
            } else if (st.isPredictedPeriod) {
              bgClass = 'bg-rose-100/80 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
              borderClass = isToday
                ? 'ring-2 ring-rose-500 border border-dashed border-rose-400'
                : 'border border-dashed border-rose-400/80';
            } else if (st.isEstimatedOvulation) {
              bgClass = 'bg-sage-600/90 text-white dark:bg-sage-400 dark:text-plum-950';
            } else if (st.isEstimatedFertile) {
              bgClass = 'bg-sage-100/90 dark:bg-sage-600/20 text-sage-700 dark:text-sage-200';
            }

            return (
              <button
                key={dateIso}
                type="button"
                onClick={() => setSelectedDate(dateIso)}
                aria-label={`${formatFullPrettyDate(dateIso)}${
                  st.isRecordedPeriod
                    ? ', recorded period'
                    : st.isPredictedPeriod
                    ? ', estimated period'
                    : st.isEstimatedOvulation
                    ? ', estimated ovulation'
                    : st.isEstimatedFertile
                    ? ', estimated fertile window'
                    : ''
                }`}
                className={`aspect-square md:aspect-[4/3] max-h-[82px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-all text-xs sm:text-sm font-medium tabular-nums relative ${bgClass} ${borderClass}`}
              >
                <span>{dayNum}</span>
                <span className="flex items-center gap-1 h-1.5">
                  {st.hasSymptoms && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        st.isRecordedPeriod || st.isEstimatedOvulation
                          ? 'bg-white/90 dark:bg-plum-950/80'
                          : 'bg-lavender-600 dark:bg-lavender-300'
                      }`}
                    />
                  )}
                  {st.hasNote && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        st.isRecordedPeriod || st.isEstimatedOvulation
                          ? 'bg-amber-100 dark:bg-plum-950/60'
                          : 'bg-amber-600 dark:bg-amber-400'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend clearly separating records vs estimates */}
        <div className="mt-6 pt-5 border-t border-[var(--surface-border)] flex flex-wrap gap-x-6 gap-y-2.5 text-xs text-[var(--text-secondary)]">
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-rose-600 dark:bg-rose-500" aria-hidden="true" />
            <span>Recorded period</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-rose-100 dark:bg-rose-950/50 border border-dashed border-rose-400" aria-hidden="true" />
            <span>Estimated period</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-sage-600 dark:bg-sage-400" aria-hidden="true" />
            <span>Est. ovulation day</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-sage-100 dark:bg-sage-600/30" aria-hidden="true" />
            <span>Est. fertile window</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-lavender-600 dark:bg-lavender-300" aria-hidden="true" />
            <span>Symptoms</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" aria-hidden="true" />
            <span>Notes / journal</span>
          </span>
        </div>

        <p className="text-xs text-[var(--text-muted)] mt-3 leading-relaxed">
          Dashed rose and sage dates are calendar estimates only — ovulation is never confirmed by the calendar and fertile windows are not reliable contraception.
        </p>
      </section>

      {/* Day Detail Modal */}
      <ModalShell
        open={Boolean(selectedDate)}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? formatPrettyDate(selectedDate) : ''}
        subtitle={selectedDate ? formatFullPrettyDate(selectedDate) : ''}
      >
        {selectedDate && selectedStatus && (
          <div className="space-y-5">
            <div className="text-sm text-[var(--text-secondary)]">
              {selectedStatus.isRecordedPeriod
                ? 'Confirmed period day recorded in your history.'
                : selectedStatus.isPredictedPeriod
                ? 'Estimated future period day based on your historical average.'
                : selectedStatus.isEstimatedOvulation
                ? 'Estimated ovulation day (calendar average only, not confirmed).'
                : selectedStatus.isEstimatedFertile
                ? 'Within estimated fertile window (not reliable contraception).'
                : 'Quiet cycle day.'}
            </div>

            {selectedLog ? (
              <div className="rounded-2xl bg-[var(--surface-subtle)] p-4 space-y-2.5 text-sm">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[var(--text-muted)] block">Bleeding</span>
                    <span className="font-medium text-[var(--text-primary)] capitalize">
                      {selectedLog.bleeding}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block">Pain intensity</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {selectedLog.painLevel}/10
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block">Mood</span>
                    <span className="font-medium text-[var(--text-primary)] capitalize">
                      {selectedLog.mood || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block">Sleep / Energy</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {selectedLog.sleepQuality || '—'}/5 · {selectedLog.energyLevel || '—'}/5
                    </span>
                  </div>
                </div>
                {selectedLog.symptoms.length > 0 && (
                  <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--surface-border)]">
                    Symptoms: {selectedLog.symptoms.join(', ')}
                  </p>
                )}
                {selectedLog.notes && (
                  <p className="text-xs text-[var(--text-primary)] italic pt-1">
                    “{selectedLog.notes}”
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                No symptoms or mood logged for this day yet.
              </p>
            )}

            {selectedCheckIns.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">Daily check-ins</p>
                {selectedCheckIns.map((ci) => (
                  <div
                    key={ci.id}
                    className="rounded-2xl bg-[var(--surface-subtle)] p-3.5 text-xs space-y-1 text-[var(--text-secondary)]"
                  >
                    <p className="font-semibold text-[var(--text-primary)] capitalize">
                      {ci.type} check-in
                    </p>
                    <p>
                      {[ci.sleepOrDay, ci.energy, ci.mood, ci.pain].filter(Boolean).join(' · ') || 'No options selected'}
                    </p>
                    {ci.note && <p className="italic text-[var(--text-primary)]">“{ci.note}”</p>}
                  </div>
                ))}
              </div>
            )}

            {selectedJournals.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">Journal reflections</p>
                {selectedJournals.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-2xl bg-[var(--surface-subtle)] p-3.5 text-xs space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <NotebookPen className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                      <span>{j.title || 'Untitled note'}</span>
                    </p>
                    <p className="text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                      {j.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const dt = selectedDate;
                  setSelectedDate(null);
                  onEditDayLog(dt);
                }}
                className="flex-1 min-h-[44px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Log or edit this day</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(null);
                  onOpenLogPeriod();
                }}
                className="min-h-[44px] px-5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-sm font-medium flex items-center justify-center gap-2 hover:opacity-85 transition-opacity"
              >
                <Droplets className="w-4 h-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                <span>Period dates</span>
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
