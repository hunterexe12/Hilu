import { useEffect, useState } from 'react';
import { ModalShell } from './ModalShell';
import { useWellness } from '../context/WellnessContext';
import {
  MOOD_OPTIONS,
  SYMPTOM_OPTIONS,
  type AppetiteOption,
  type FlowIntensity,
} from '../types';
import { formatPrettyDate, todayIso } from '../utils/cycleEngine';

interface DailyLogModalProps {
  open: boolean;
  onClose: () => void;
  date?: string;
}

const BLEEDING_LEVELS: { id: FlowIntensity; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

const APPETITES: { id: AppetiteOption; label: string }[] = [
  { id: 'low', label: 'Lighter' },
  { id: 'normal', label: 'Normal' },
  { id: 'increased', label: 'Hungrier' },
  { id: 'cravings', label: 'Cravings' },
];

export function DailyLogModal({ open, onClose, date }: DailyLogModalProps) {
  const { data, saveDailyLog, showToast } = useWellness();
  const targetDate = date || todayIso();

  const [bleeding, setBleeding] = useState<FlowIntensity>('none');
  const [painLevel, setPainLevel] = useState(0);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [mood, setMood] = useState('');
  const [sleepQuality, setSleepQuality] = useState(0);
  const [energyLevel, setEnergyLevel] = useState(0);
  const [appetite, setAppetite] = useState<AppetiteOption>('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const existing = data.dailyLogs[targetDate];
    setBleeding(existing?.bleeding ?? 'none');
    setPainLevel(existing?.painLevel ?? 0);
    setSymptoms(existing?.symptoms ?? []);
    setMood(existing?.mood ?? '');
    setSleepQuality(existing?.sleepQuality ?? 0);
    setEnergyLevel(existing?.energyLevel ?? 0);
    setAppetite(existing?.appetite ?? '');
    setNotes(existing?.notes ?? '');
  }, [open, targetDate, data.dailyLogs]);

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym].slice(0, 16)
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDailyLog(targetDate, {
        bleeding,
        painLevel,
        symptoms,
        mood,
        sleepQuality,
        energyLevel,
        appetite,
        notes: notes.trim(),
      });
      showToast(`Wellness log saved for ${formatPrettyDate(targetDate)}`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Daily body & mood check"
      subtitle={`Recording for ${formatPrettyDate(targetDate)} — select only what applies today.`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-6">
        {/* Bleeding */}
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Bleeding intensity
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {BLEEDING_LEVELS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBleeding(b.id)}
                className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                  bleeding === b.id
                    ? 'bg-rose-600 text-white border-rose-600 dark:bg-rose-400 dark:text-plum-950 dark:border-rose-400'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pain slider */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="pain-range" className="text-xs font-medium text-[var(--text-secondary)]">
              Pain or cramps intensity
            </label>
            <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {painLevel}/10
            </span>
          </div>
          <input
            id="pain-range"
            type="range"
            min={0}
            max={10}
            value={painLevel}
            onChange={(e) => setPainLevel(Number(e.target.value))}
            className="w-full accent-[#a65c6e]"
          />
          <div className="flex justify-between text-[11px] text-[var(--text-muted)] mt-1">
            <span>None</span>
            <span>Mild</span>
            <span>Moderate</span>
            <span>Severe</span>
          </div>
        </div>

        {/* Symptoms */}
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Physical symptoms
          </span>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((sym) => {
              const active = symptoms.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleSymptom(sym)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-plum-700 text-white border-plum-700 dark:bg-rose-400 dark:text-plum-950 dark:border-rose-400'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mood */}
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Emotional tone
          </span>
          <div className="grid grid-cols-4 gap-2">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(mood === m.id ? '' : m.id)}
                className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                  mood === m.id
                    ? 'bg-lavender-600 text-white border-lavender-600 dark:bg-lavender-300 dark:text-plum-950 dark:border-lavender-300'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sleep & Energy */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Sleep quality
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSleepQuality(sleepQuality === n ? 0 : n)}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold tabular-nums border transition-colors ${
                    sleepQuality === n
                      ? 'bg-plum-700 text-white border-plum-700 dark:bg-lavender-300 dark:text-plum-950 dark:border-lavender-300'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Energy level
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEnergyLevel(energyLevel === n ? 0 : n)}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold tabular-nums border transition-colors ${
                    energyLevel === n
                      ? 'bg-sage-600 text-white border-sage-600 dark:bg-sage-400 dark:text-plum-950 dark:border-sage-400'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Appetite */}
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Appetite changes
          </span>
          <div className="grid grid-cols-4 gap-2">
            {APPETITES.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAppetite(appetite === a.id ? '' : a.id)}
                className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                  appetite === a.id
                    ? 'bg-amber-600 text-white border-amber-600 dark:bg-amber-400 dark:text-plum-950 dark:border-amber-400'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)]'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="daily-note" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Personal note (optional)
          </label>
          <textarea
            id="daily-note"
            rows={2}
            maxLength={1500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else you noticed today…"
            className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] resize-none"
          />
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full min-h-[46px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium transition-colors"
        >
          {saving ? 'Saving…' : 'Save daily record'}
        </button>
      </div>
    </ModalShell>
  );
}
