import { useEffect, useState } from 'react';
import { ModalShell } from './ModalShell';
import { useWellness } from '../context/WellnessContext';
import { BRAND_IMAGES, type CheckInType } from '../types';
import { todayIso } from '../utils/cycleEngine';

interface CheckInModalProps {
  open: boolean;
  type: CheckInType;
  onClose: () => void;
}

const MORNING_QUESTIONS = {
  greeting: (name: string) => `Good morning, ${name} ♡`,
  subtitle: 'How did you sleep? How are you feeling today? Skip anything you prefer.',
  q1Label: '1. How did you sleep last night?',
  q1Options: ['Deep & restful', 'Mostly okay', 'Interrupted', 'Barely slept'],
  q2Label: '2. How is your energy today?',
  q2Options: ['Bright & rested', 'Steady & clear', 'Gentle / low', 'Exhausted'],
  q3Label: '3. How are you feeling emotionally?',
  q3Options: ['Calm', 'Warm', 'Tender', 'Anxious', 'Sensitive', 'Low'],
  q4Label: '4. Are you experiencing any pain or discomfort?',
  q4Options: ['No discomfort', 'Mild cramps', 'Headache', 'Lower back ache', 'Tender body'],
  q5Label: '5. Have you noticed any changes in your body?',
  q5Options: ['No changes', 'Bloating', 'Breast tenderness', 'Skin breakout', 'Spotting'],
  q6Label: '6. How is your appetite?',
  q6Options: ['Normal appetite', 'Lighter than usual', 'Hungrier today', 'Cravings'],
  q7Label: '7. Do you have anything you want to write down today?',
  q7Placeholder: 'A soft intention, feeling, or reminder for yourself…',
};

const EVENING_QUESTIONS = {
  greeting: (name: string) => `Hey ${name} ♡`,
  subtitle: "Before you end your day, let's check in with you. Every question is optional.",
  q1Label: '1. How was your day?',
  q1Options: ['Peaceful', 'Steady', 'A little heavy', 'Exhausting'],
  q2Label: '2. Did you experience cramps or other discomfort?',
  q2Options: ['None today', 'Mild cramps', 'Moderate pain', 'Strong discomfort', 'Headache / ache'],
  q3Label: '3. How was your mood throughout the day?',
  q3Options: ['Calm', 'Grateful', 'Warm', 'Tender', 'Anxious', 'Low'],
  q4Label: '4. How much energy did you have?',
  q4Options: ['Energized', 'Balanced', 'Tired by afternoon', 'Running low'],
  q5Label: '5. Did you notice any unusual symptoms?',
  q5Options: ['Nothing unusual', 'Bloating', 'Spotting', 'Dizziness', 'Hot flashes'],
  q6Label: '6. How was your sleepiness or tiredness?',
  q6Options: ['Wide awake', 'Comfortably sleepy', 'Very tired', 'Restless'],
  q7Label: '7. Is there anything you want to remember about today?',
  q7Placeholder: 'A small joy, lesson, or thought to keep safe tonight…',
};

export function CheckInModal({ open, type, onClose }: CheckInModalProps) {
  const { data, saveCheckIn } = useWellness();
  const today = todayIso();
  const copy = type === 'morning' ? MORNING_QUESTIONS : EVENING_QUESTIONS;
  const heroImg = type === 'morning' ? BRAND_IMAGES.morningLight : BRAND_IMAGES.eveningCalm;

  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('');
  const [q4, setQ4] = useState('');
  const [q5, setQ5] = useState('');
  const [q6, setQ6] = useState('');
  const [q7, setQ7] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const existing = data.checkIns.find((c) => c.date === today && c.type === type);
    setQ1(existing?.sleepOrDay ?? '');
    setQ2(existing?.energy ?? '');
    setQ3(existing?.mood ?? '');
    setQ4(existing?.pain ?? '');
    setQ5(existing?.bodyChanges ?? '');
    setQ6(existing?.appetiteOrTiredness ?? '');
    setQ7(existing?.note ?? '');
  }, [open, today, type, data.checkIns]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveCheckIn({
        date: today,
        type,
        sleepOrDay: q1,
        energy: q2,
        mood: q3,
        pain: q4,
        bodyChanges: q5,
        appetiteOrTiredness: q6,
        note: q7.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const renderChoices = (
    label: string,
    options: string[],
    value: string,
    onSelect: (v: string) => void
  ) => (
    <div>
      <p className="text-xs font-medium text-[var(--text-primary)] mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(active ? '' : opt)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                active
                  ? 'bg-plum-700 text-white border-plum-700 dark:bg-rose-400 dark:text-plum-950 dark:border-rose-400'
                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={copy.greeting(data.profile.displayName || 'Hilu')}
      subtitle={copy.subtitle}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-6">
        <div className="relative h-32 rounded-2xl overflow-hidden bg-plum-900">
          <img
            src={heroImg}
            alt={type === 'morning' ? 'Warm morning herbal tea and sunlight' : 'Calm evening candle and journal'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-plum-950/60 to-transparent" />
        </div>

        {renderChoices(copy.q1Label, copy.q1Options, q1, setQ1)}
        {renderChoices(copy.q2Label, copy.q2Options, q2, setQ2)}
        {renderChoices(copy.q3Label, copy.q3Options, q3, setQ3)}
        {renderChoices(copy.q4Label, copy.q4Options, q4, setQ4)}
        {renderChoices(copy.q5Label, copy.q5Options, q5, setQ5)}
        {renderChoices(copy.q6Label, copy.q6Options, q6, setQ6)}

        <div>
          <label htmlFor="checkin-note" className="block text-xs font-medium text-[var(--text-primary)] mb-2">
            {copy.q7Label}
          </label>
          <textarea
            id="checkin-note"
            rows={3}
            maxLength={1500}
            value={q7}
            onChange={(e) => setQ7(e.target.value)}
            placeholder={copy.q7Placeholder}
            className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] resize-none"
          />
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full min-h-[46px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium transition-colors"
        >
          {saving ? 'Saving…' : type === 'morning' ? 'Save morning check-in' : 'Save evening check-in'}
        </button>
      </div>
    </ModalShell>
  );
}
