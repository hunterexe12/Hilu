import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Star, Trash2 } from 'lucide-react';
import { BRAND_IMAGES, MOOD_OPTIONS, type JournalEntry } from '../types';
import { useWellness } from '../context/WellnessContext';
import { formatPrettyDate, todayIso } from '../utils/cycleEngine';
import { ModalShell } from './ModalShell';

interface JournalViewProps {
  openNewTrigger?: number;
}

export function JournalView({ openNewTrigger = 0 }: JournalViewProps) {
  const { data, saveJournalEntry, deleteJournalEntry } = useWellness();
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [date, setDate] = useState(todayIso());
  const [mood, setMood] = useState('calm');
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (openNewTrigger > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNewTrigger]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setDate(todayIso());
    setMood('calm');
    setIsFavorite(false);
    setError('');
    setEditorOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setBody(entry.body);
    setDate(entry.date);
    setMood(entry.mood || 'calm');
    setIsFavorite(entry.isFavorite);
    setError('');
    setEditorOpen(true);
  };

  const handleSave = async () => {
    setError('');
    if (!body.trim() && !title.trim()) {
      setError('Write even a single line before saving your note.');
      return;
    }
    setSaving(true);
    try {
      await saveJournalEntry({
        id: editing?.id,
        date,
        title: title.trim(),
        body: body.trim(),
        mood,
        isFavorite,
      });
      setEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...data.journal]
      .filter((e) => {
        if (favoritesOnly && !e.isFavorite) return false;
        if (moodFilter !== 'all' && e.mood !== moodFilter) return false;
        if (q) {
          const hay = `${e.title} ${e.body} ${e.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.journal, search, moodFilter, favoritesOnly]);

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-1">Personal diary</p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[var(--text-primary)] mb-3">
              Private Journal
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-xl leading-relaxed">
              A quiet corner for unfiltered thoughts, feelings, small joys, and reflections — kept private and never shared.
            </p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search journal entries"
                placeholder="Search memories, feelings, or dates…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <button
              type="button"
              onClick={openCreate}
              className="min-h-[44px] px-5 rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New entry</span>
            </button>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 rounded-3xl overflow-hidden border border-[var(--surface-border)] min-h-[170px] relative bg-rose-100">
          <img
            src={BRAND_IMAGES.journalCover}
            alt="Pressed dusty rose petals and dried lavender on textured cream cotton journal paper"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[var(--surface-border)]">
        <button
          type="button"
          onClick={() => setMoodFilter('all')}
          className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium transition-colors ${
            moodFilter === 'all'
              ? 'bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950'
              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          All moods
        </button>
        {MOOD_OPTIONS.slice(0, 5).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMoodFilter(moodFilter === m.id ? 'all' : m.id)}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium transition-colors ${
              moodFilter === m.id
                ? 'bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {m.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFavoritesOnly((prev) => !prev)}
          className={`ml-auto min-h-[36px] px-3.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors border ${
            favoritesOnly
              ? 'bg-rose-100 border-rose-300 text-rose-800 dark:bg-plum-800 dark:border-rose-400/50 dark:text-rose-200'
              : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Star className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Favorites</span>
        </button>
      </div>

      {/* Entries List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-10 text-center">
          <h2 className="font-display text-3xl text-[var(--text-primary)] mb-2">
            {data.journal.length === 0
              ? 'Your diary is waiting for its first page'
              : 'No matching entries found'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto mb-6">
            {data.journal.length === 0
              ? 'Capture a memory, note how your body felt today, or write a gentle letter to yourself.'
              : 'Try clearing your search or switching mood filters.'}
          </p>
          {data.journal.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[44px] px-6 rounded-full bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Write first entry
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 flex flex-col justify-between gap-4 hover:shadow-[0_12px_32px_-20px_rgba(53,36,52,0.18)] transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="text-xs text-[var(--text-muted)]">
                    <span>{formatPrettyDate(entry.date)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="capitalize">
                      {MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label || entry.mood || 'Reflection'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={entry.isFavorite ? 'Remove favorite' : 'Mark as favorite'}
                    onClick={() =>
                      void saveJournalEntry({ ...entry, isFavorite: !entry.isFavorite })
                    }
                    className={`min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center transition-colors ${
                      entry.isFavorite
                        ? 'text-rose-600 dark:text-rose-300'
                        : 'text-[var(--text-muted)] hover:text-rose-500'
                    }`}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={entry.isFavorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <h3 className="font-display text-2xl text-[var(--text-primary)] mb-2 leading-snug">
                  {entry.title || 'Quiet reflection'}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line line-clamp-5">
                  {entry.body}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--surface-border)] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => openEdit(entry)}
                  className="text-xs font-medium text-plum-700 dark:text-rose-300 underline underline-offset-4 hover:opacity-80"
                >
                  Open &amp; edit
                </button>
                <button
                  type="button"
                  aria-label={`Delete journal entry ${entry.title || entry.date}`}
                  onClick={() => void deleteJournalEntry(entry.id)}
                  className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Journal Editor Modal */}
      <ModalShell
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit reflection' : 'New journal entry'}
        subtitle="Write freely — everything stays strictly private to your account."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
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
              <label htmlFor="j-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Date
              </label>
              <input
                id="j-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="j-mood" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Mood
              </label>
              <select
                id="j-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
              >
                {MOOD_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="j-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Title (optional)
            </label>
            <input
              id="j-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A gentle evening note…"
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="j-body" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Your thoughts
            </label>
            <textarea
              id="j-body"
              rows={7}
              maxLength={6000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Dear diary…"
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-3 text-sm text-[var(--text-primary)] leading-relaxed resize-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="rounded accent-[#a65c6e]"
            />
            <span>Save to favorite memories</span>
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="w-full min-h-[46px] rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:text-plum-950 text-white text-sm font-medium transition-colors"
          >
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save entry'}
          </button>
        </div>
      </ModalShell>
    </div>
  );
}
