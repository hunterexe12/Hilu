import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ModalShell } from './ModalShell';
import { useWellness } from '../context/WellnessContext';
import type { CycleFlowSummary, MenstrualCycle } from '../types';
import { formatPrettyDate, sortCyclesAsc, todayIso } from '../utils/cycleEngine';

interface LogPeriodModalProps {
  open: boolean;
  onClose: () => void;
  initialCycle?: MenstrualCycle | null;
}

const FLOWS: { id: CycleFlowSummary; label: string }[] = [
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

export function LogPeriodModal({ open, onClose, initialCycle }: LogPeriodModalProps) {
  const { data, saveCycle, deleteCycle } = useWellness();
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState('');
  const [flowSummary, setFlowSummary] = useState<CycleFlowSummary>('medium');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialCycle) {
      setEditingId(initialCycle.id);
      setStartDate(initialCycle.startDate);
      setEndDate(initialCycle.endDate || '');
      setFlowSummary(initialCycle.flowSummary);
      setNotes(initialCycle.notes || '');
    } else {
      setEditingId(undefined);
      setStartDate(todayIso());
      setEndDate('');
      setFlowSummary('medium');
      setNotes('');
    }
    setError('');
  }, [open, initialCycle]);

  const handleEditExisting = (cycle: MenstrualCycle) => {
    setEditingId(cycle.id);
    setStartDate(cycle.startDate);
    setEndDate(cycle.endDate || '');
    setFlowSummary(cycle.flowSummary);
    setNotes(cycle.notes || '');
    setError('');
  };

  const handleSave = async () => {
    setError('');
    if (!startDate) {
      setError('Please select a confirmed period start date.');
      return;
    }
    if (startDate > todayIso()) {
      setError('Confirmed period start dates cannot be in the future.');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date cannot be earlier than the start date.');
      return;
    }
    if (endDate && endDate > todayIso()) {
      setError('Please only confirm an end date once your period has finished.');
      return;
    }
    setSaving(true);
    try {
      await saveCycle({
        id: editingId,
        startDate,
        endDate,
        flowSummary,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const recentCycles = sortCyclesAsc(data.cycles).reverse().slice(0, 6);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingId ? 'Edit period record' : 'Log a period'}
      subtitle="We never assume a period has started or ended without your confirmation."
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-700/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="period-start" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Start date
            </label>
            <input
              id="period-start"
              type="date"
              max={todayIso()}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label htmlFor="period-end" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              End date (leave blank if ongoing)
            </label>
            <input
              id="period-end"
              type="date"
              min={startDate}
              max={todayIso()}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Overall bleeding intensity
          </span>
          <div className="grid grid-cols-4 gap-2">
            {FLOWS.map((f) => {
              const active = flowSummary === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFlowSummary(f.id)}
                  className={`min-h-[42px] rounded-xl text-xs font-medium transition-colors border ${
                    active
                      ? 'bg-rose-600 text-white border-rose-600 dark:bg-rose-400 dark:text-plum-950 dark:border-rose-400'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--surface-border)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="period-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Notes (optional)
          </label>
          <textarea
            id="period-notes"
            rows={2}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any thoughts about how this cycle felt…"
            className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] resize-none"
          />
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex-1 min-h-[46px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium transition-colors"
          >
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Confirm period'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={async () => {
                await deleteCycle(editingId);
                onClose();
              }}
              aria-label="Delete period record"
              className="min-h-[46px] min-w-[46px] rounded-full border border-rose-300 dark:border-rose-700/60 text-rose-600 dark:text-rose-300 flex items-center justify-center hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentCycles.length > 0 && (
          <div className="pt-5 border-t border-[var(--surface-border)]">
            <h3 className="text-xs font-medium text-[var(--text-muted)] mb-3">
              Recorded history (tap to edit)
            </h3>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {recentCycles.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleEditExisting(c)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs transition-colors border ${
                    editingId === c.id
                      ? 'bg-rose-50 dark:bg-plum-800 border-rose-300 dark:border-rose-400/50 text-[var(--text-primary)]'
                      : 'bg-[var(--surface-subtle)]/70 border-transparent hover:border-[var(--surface-border)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatPrettyDate(c.startDate)}
                    {c.endDate ? ` – ${formatPrettyDate(c.endDate)}` : ' (ongoing)'}
                  </span>
                  <span className="capitalize">{c.flowSummary}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
