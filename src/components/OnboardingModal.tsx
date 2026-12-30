import { useState } from 'react';
import { ModalShell } from './ModalShell';
import { useWellness } from '../context/WellnessContext';
import { todayIso } from '../utils/cycleEngine';

export function OnboardingModal() {
  const { data, updateProfile, saveCycle, loadSampleData } = useWellness();
  const [name, setName] = useState(data.profile.displayName || 'Hilu');
  const [cycleLen, setCycleLen] = useState(String(data.profile.initialCycleLength || 28));
  const [periodDur, setPeriodDur] = useState(String(data.profile.initialPeriodDuration || 5));
  const [lastDate, setLastDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (data.profile.onboardingCompleted) return null;

  const handleFinish = async (skip = false) => {
    setError('');
    const parsedLen = Number(cycleLen);
    const parsedDur = Number(periodDur);
    if (!skip) {
      if (!name.trim()) {
        setError('Please enter a name or preferred greeting.');
        return;
      }
      if (parsedLen < 18 || parsedLen > 60) {
        setError('Average cycle length should be between 18 and 60 days.');
        return;
      }
      if (parsedDur < 1 || parsedDur > 14) {
        setError('Period duration should be between 1 and 14 days.');
        return;
      }
      if (lastDate && lastDate > todayIso()) {
        setError('Your last period date cannot be in the future.');
        return;
      }
    }

    setSaving(true);
    try {
      await updateProfile({
        displayName: skip ? data.profile.displayName || 'Hilu' : name.trim(),
        initialCycleLength: skip ? 28 : parsedLen,
        initialPeriodDuration: skip ? 5 : parsedDur,
        lastPeriodDate: skip ? '' : lastDate,
        onboardingCompleted: true,
      });
      if (!skip && lastDate) {
        await saveCycle({
          startDate: lastDate,
          endDate: '',
          flowSummary: 'medium',
          notes: 'Initial period start date from welcome setup.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open
      onClose={() => void handleFinish(true)}
      title="Welcome to your space ♡"
      subtitle="Share only what feels comfortable — you can skip or change any detail later."
    >
      <div className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-700/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="onb-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            What should I call you?
          </label>
          <input
            id="onb-name"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Hilu"
            className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="onb-cycle" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Typical cycle length (days)
            </label>
            <input
              id="onb-cycle"
              type="number"
              min={18}
              max={60}
              value={cycleLen}
              onChange={(e) => setCycleLen(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="onb-dur" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Typical period (days)
            </label>
            <input
              id="onb-dur"
              type="number"
              min={1}
              max={14}
              value={periodDur}
              onChange={(e) => setPeriodDur(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="onb-lmp" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Last period start date (optional)
          </label>
          <input
            id="onb-lmp"
            type="date"
            max={todayIso()}
            value={lastDate}
            onChange={(e) => setLastDate(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
          />
          <p className="text-xs text-[var(--text-muted)] mt-1.5">
            We never invent past history. Leave blank if you prefer to start logging when ready.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFinish(false)}
            className="flex-1 min-h-[46px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium transition-colors"
          >
            {saving ? 'Saving…' : 'Begin my sanctuary'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFinish(true)}
            className="min-h-[46px] px-5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] text-sm font-medium hover:text-[var(--text-primary)] transition-colors"
          >
            Skip for now
          </button>
        </div>

        <div className="pt-4 border-t border-[var(--surface-border)] text-center">
          <button
            type="button"
            onClick={() => void loadSampleData()}
            className="text-xs text-rose-600 dark:text-rose-300 underline underline-offset-4 hover:opacity-80 transition-opacity"
          >
            Want to preview the full experience? Load 4 labeled sample cycles
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
