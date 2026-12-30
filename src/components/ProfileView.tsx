import { useRef, useState } from 'react';
import {
  Bell,
  Check,
  Download,
  ImagePlus,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BRAND_IMAGES,
  type DateFormatOption,
  type WallpaperId,
} from '../types';
import { useWellness } from '../context/WellnessContext';
import {
  ACCENT_PALETTES,
  CARD_STYLE_OPTIONS,
  OVERLAY_OPTIONS,
  WALLPAPER_PRESETS,
  compressWallpaperFile,
} from '../lib/appearance';
import {
  getBrowserNotificationPermission,
  requestNotificationPermission,
  sendDiscreetNotificationIfAllowed,
} from '../lib/notifications';
import { IconPalette } from './Icons';
import { ModalShell } from './ModalShell';
import { PWAInstallButton } from './PWAInstallButton';

export function ProfileView() {
  const {
    user,
    mode,
    data,
    customWallpaperUrl,
    updateProfile,
    setCustomWallpaper,
    updateNotifications,
    signInGoogle,
    signOutAccount,
    exportBackupJson,
    importBackupJson,
    deleteAllData,
    showToast,
  } = useWellness();

  const [displayName, setDisplayName] = useState(data.profile.displayName);
  const [greeting, setGreeting] = useState(data.profile.preferredGreeting);
  const [cycleLen, setCycleLen] = useState(String(data.profile.initialCycleLength));
  const [periodDur, setPeriodDur] = useState(String(data.profile.initialPeriodDuration));
  const [hydrationGoal, setHydrationGoal] = useState(String(data.profile.hydrationGoal));
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(data.profile.dateFormat);
  const [permState, setPermState] = useState(getBrowserNotificationPermission());
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async () => {
    await updateProfile({
      displayName: displayName.trim() || 'Hilu',
      preferredGreeting: greeting.trim(),
      initialCycleLength: Math.min(60, Math.max(18, Number(cycleLen) || 28)),
      initialPeriodDuration: Math.min(14, Math.max(1, Number(periodDur) || 5)),
      hydrationGoal: Math.min(20, Math.max(1, Number(hydrationGoal) || 8)),
      dateFormat,
    });
  };

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setPermState(result);
    if (result === 'granted') {
      await updateNotifications({ enabled: true });
      sendDiscreetNotificationIfAllowed(
        { ...data.notifications, enabled: true },
        'selfCare',
        data.profile.displayName || 'Hilu'
      );
    } else {
      await updateNotifications({ enabled: false });
      showToast('Browser notifications are blocked or unsupported.');
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([exportBackupJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `for-hilu-only-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Encrypted backup JSON downloaded');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
    } catch {
      showToast('Could not read that backup file.');
    }
    e.target.value = '';
  };

  const handleWallpaperUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingWallpaper(true);
    try {
      const dataUrl = await compressWallpaperFile(file);
      await setCustomWallpaper(dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not set custom wallpaper.');
    } finally {
      setUploadingWallpaper(false);
      e.target.value = '';
    }
  };

  const activeWallpaperId: WallpaperId = data.profile.wallpaperId || 'none';
  const showOverlayControls =
    activeWallpaperId === 'botanical' ||
    activeWallpaperId === 'morning' ||
    activeWallpaperId === 'evening' ||
    activeWallpaperId === 'journal' ||
    (activeWallpaperId === 'custom' && Boolean(customWallpaperUrl));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Card */}
      <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <img
            src={BRAND_IMAGES.profileAvatar}
            alt="Delicate dusty rose and lavender botanical portrait"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border border-[var(--surface-border)] shrink-0"
          />
          <div>
            <p className="text-xs text-[var(--text-muted)] mb-0.5">
              {mode === 'cloud' ? 'Private cloud sync active' : 'Private local storage on this device'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] leading-tight">
              {data.profile.displayName || 'Hilu'} ♡
            </h1>
            {user?.email && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{user.email}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              void updateProfile({
                theme: data.profile.theme === 'dark' ? 'light' : 'dark',
              })
            }
            className="min-h-[42px] px-4 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-2 hover:opacity-85 transition-opacity"
          >
            {data.profile.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-plum-600" aria-hidden="true" />
                <span>Dark mode</span>
              </>
            )}
          </button>

          {mode === 'local' ? (
            <button
              type="button"
              onClick={() => void signInGoogle()}
              className="min-h-[42px] px-5 rounded-full bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950 text-xs font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign in to sync</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signOutAccount()}
              className="min-h-[42px] px-4 rounded-full border border-[var(--surface-border)] text-[var(--text-secondary)] text-xs font-medium flex items-center gap-2 hover:text-[var(--text-primary)] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </section>

      {/* Wallpaper & Appearance Studio */}
      <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
              Wallpaper &amp; appearance
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Personalize your sanctuary backdrop, card finish, and accent palette. Built-in choices sync across your signed-in devices; custom photos stay privately on this phone.
            </p>
          </div>
          <IconPalette className="w-5 h-5 accent-text shrink-0 mt-1" />
        </div>

        {/* Wallpaper Gallery */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Background wallpaper
            </p>
            {customWallpaperUrl && (
              <button
                type="button"
                onClick={() => void setCustomWallpaper(null)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove photo</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
            {WALLPAPER_PRESETS.map((preset) => {
              const selected = activeWallpaperId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => void updateProfile({ wallpaperId: preset.id })}
                  aria-pressed={selected}
                  className={`group text-left rounded-2xl overflow-hidden border-2 transition-all focus-visible:outline-none ${
                    selected
                      ? 'accent-border shadow-md scale-[1.02]'
                      : 'border-[var(--surface-border)] hover:border-[var(--text-muted)]/40'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    {preset.kind === 'image' && preset.imageUrl ? (
                      <img
                        src={preset.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : preset.kind === 'gradient' ? (
                      <div className={`w-full h-full wp-preview-${preset.id}`} />
                    ) : (
                      <div className="w-full h-full wp-preview-none" />
                    )}
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full accent-btn flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <p className="px-1.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] truncate text-center bg-[var(--surface-card)]">
                    {preset.label}
                  </p>
                </button>
              );
            })}

            {/* Custom Photo Upload Tile */}
            <button
              type="button"
              disabled={uploadingWallpaper}
              onClick={() => {
                if (customWallpaperUrl && activeWallpaperId !== 'custom') {
                  void updateProfile({ wallpaperId: 'custom' });
                } else {
                  wallpaperInputRef.current?.click();
                }
              }}
              aria-pressed={activeWallpaperId === 'custom'}
              className={`group text-left rounded-2xl overflow-hidden border-2 border-dashed transition-all ${
                activeWallpaperId === 'custom'
                  ? 'accent-border border-solid shadow-md scale-[1.02]'
                  : 'border-[var(--surface-border)] hover:border-[var(--text-muted)]/50'
              }`}
            >
              <div className="relative aspect-[3/4] w-full bg-[var(--surface-subtle)] flex flex-col items-center justify-center overflow-hidden">
                {customWallpaperUrl ? (
                  <>
                    <img
                      src={customWallpaperUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    {activeWallpaperId === 'custom' && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full accent-btn flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-5 h-5 text-[var(--text-muted)] mb-1" aria-hidden="true" />
                    <span className="text-[10px] font-medium text-[var(--text-muted)] px-1 text-center">
                      {uploadingWallpaper ? 'Saving…' : 'Upload'}
                    </span>
                  </>
                )}
              </div>
              <p className="px-1.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] truncate text-center bg-[var(--surface-card)]">
                {customWallpaperUrl ? 'My photo' : 'Your photo'}
              </p>
            </button>

            <input
              ref={wallpaperInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleWallpaperUpload(e)}
            />
          </div>

          {customWallpaperUrl && (
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                onClick={() => wallpaperInputRef.current?.click()}
                className="text-xs accent-text font-medium underline underline-offset-4 hover:opacity-80"
              >
                Choose a different photo
              </button>
            </div>
          )}
        </div>

        {/* Fine-Tuning Row: Accent Palette, Card Finish, Overlay Softness */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-5 border-t border-[var(--surface-border)]">
          {/* Accent Palette */}
          <div className={showOverlayControls ? 'md:col-span-5' : 'md:col-span-7'}>
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
              Accent palette
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ACCENT_PALETTES.map((palette) => {
                const selected = (data.profile.accentPalette || 'plum') === palette.id;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => void updateProfile({ accentPalette: palette.id })}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-colors flex items-center gap-2 ${
                      selected
                        ? 'accent-border bg-[var(--surface-subtle)]'
                        : 'border-[var(--surface-border)] hover:bg-[var(--surface-subtle)]/70'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full shrink-0 swatch-${palette.id} ring-2 ring-white/50 dark:ring-black/30`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate capitalize">
                      {palette.label.split(' ')[1] || palette.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Finish */}
          <div className={showOverlayControls ? 'md:col-span-4' : 'md:col-span-5'}>
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
              Card finish
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CARD_STYLE_OPTIONS.map((opt) => {
                const selected = (data.profile.cardStyle || 'solid') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void updateProfile({ cardStyle: opt.id })}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                      selected
                        ? 'accent-border bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                        : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo Overlay Softness */}
          {showOverlayControls && (
            <div className="md:col-span-3">
              <p className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
                Photo veil
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {OVERLAY_OPTIONS.map((opt) => {
                  const selected = (data.profile.wallpaperOverlay || 'balanced') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void updateProfile({ wallpaperOverlay: opt.id })}
                      aria-pressed={selected}
                      className={`min-h-[44px] px-2 py-2 rounded-xl border text-[11px] font-medium transition-colors ${
                        selected
                          ? 'accent-border bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                          : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.id === 'deep' ? 'Deep' : opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personalization */}
        <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
              Personalization
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Initial estimates guide your dashboard until enough cycles are confirmed.
            </p>
          </div>

          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Preferred name
            </label>
            <input
              id="prof-name"
              type="text"
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="prof-greeting" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Tagline / greeting
            </label>
            <input
              id="prof-greeting"
              type="text"
              maxLength={120}
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-cycle" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Initial cycle length
              </label>
              <input
                id="prof-cycle"
                type="number"
                min={18}
                max={60}
                value={cycleLen}
                onChange={(e) => setCycleLen(e.target.value)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="prof-dur" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Initial period days
              </label>
              <input
                id="prof-dur"
                type="number"
                min={1}
                max={14}
                value={periodDur}
                onChange={(e) => setPeriodDur(e.target.value)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-hydro" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Daily hydration goal
              </label>
              <input
                id="prof-hydro"
                type="number"
                min={1}
                max={20}
                value={hydrationGoal}
                onChange={(e) => setHydrationGoal(e.target.value)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="prof-fmt" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Date format
              </label>
              <select
                id="prof-fmt"
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
              >
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveProfile()}
            className="accent-btn w-full min-h-[44px] rounded-full text-sm font-medium"
          >
            Save preferences
          </button>
        </section>

        {/* Smart Notifications & Reminders */}
        <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
                Reminders &amp; check-ins
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Never sent without your permission. Discreet text hides sensitive words on locked screens.
              </p>
            </div>
            <Bell className="w-5 h-5 text-lavender-600 dark:text-lavender-300 shrink-0 mt-1" aria-hidden="true" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-[var(--surface-border)]">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Notification permission
              </p>
              <p className="text-xs text-[var(--text-muted)] capitalize">
                Current status: {permState === 'default' ? 'Not requested yet' : permState}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="min-h-[40px] px-4 rounded-full bg-lavender-100 hover:bg-lavender-200 dark:bg-plum-800 text-lavender-700 dark:text-lavender-200 text-xs font-medium transition-colors"
            >
              {permState === 'granted' ? 'Send gentle test' : 'Enable reminders'}
            </button>
          </div>

          <div className="space-y-3.5 text-sm">
            {[
              {
                label: 'Morning check-in',
                checked: data.notifications.morningCheckIn,
                onToggle: () =>
                  void updateNotifications({
                    morningCheckIn: !data.notifications.morningCheckIn,
                  }),
                timeVal: data.notifications.morningTime,
                onTime: (v: string) => void updateNotifications({ morningTime: v }),
              },
              {
                label: 'Evening check-in',
                checked: data.notifications.eveningCheckIn,
                onToggle: () =>
                  void updateNotifications({
                    eveningCheckIn: !data.notifications.eveningCheckIn,
                  }),
                timeVal: data.notifications.eveningTime,
                onTime: (v: string) => void updateNotifications({ eveningTime: v }),
              },
              {
                label: 'Medication reminder (optional)',
                checked: data.notifications.medicationReminder,
                onToggle: () =>
                  void updateNotifications({
                    medicationReminder: !data.notifications.medicationReminder,
                  }),
                timeVal: data.notifications.medicationTime,
                onTime: (v: string) => void updateNotifications({ medicationTime: v }),
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.checked}
                    onChange={row.onToggle}
                    className="rounded accent-[#776a96]"
                  />
                  <span>{row.label}</span>
                </label>
                <input
                  type="time"
                  aria-label={`${row.label} time`}
                  value={row.timeVal}
                  onChange={(e) => row.onTime(e.target.value)}
                  className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-2.5 py-1 text-xs text-[var(--text-primary)] tabular-nums"
                />
              </div>
            ))}

            {[
              {
                key: 'periodApproaching' as const,
                label: 'Expected period approaching notice',
              },
              {
                key: 'hydrationReminder' as const,
                label: 'Daily hydration reminders',
              },
              {
                key: 'selfCareReminder' as const,
                label: 'Personal wellness & self-care reminders',
              },
              {
                key: 'discreetLockScreen' as const,
                label: 'Discreet lock-screen wording (privacy mode)',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-primary)] cursor-pointer pt-1"
              >
                <input
                  type="checkbox"
                  checked={data.notifications[item.key]}
                  onChange={() =>
                    void updateNotifications({
                      [item.key]: !data.notifications[item.key],
                    })
                  }
                  className="rounded accent-[#776a96]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Install App on Phone */}
      <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
            Install on your phone
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed max-w-xl">
            Add <strong>For Hilu</strong> directly to your Android home screen so it opens full-screen without browser bars and works smoothly even offline.
          </p>
        </div>
        <PWAInstallButton variant="primary" alwaysShowGuideTrigger />
      </section>

      {/* Privacy & Data Management */}
      <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-sage-600 dark:text-sage-400 shrink-0 mt-1" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)]">
              Privacy &amp; data management
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Your reproductive records are protected with owner-only database access controls. Export a backup anytime, restore from a saved file, or permanently delete all your data.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[var(--text-primary)] cursor-pointer py-2 border-y border-[var(--surface-border)]">
          <input
            type="checkbox"
            checked={data.profile.hidePreviewDetails}
            onChange={() =>
              void updateProfile({
                hidePreviewDetails: !data.profile.hidePreviewDetails,
              })
            }
            className="rounded accent-[#a65c6e]"
          />
          <span>Hide cycle phase &amp; prediction dates on the home dashboard (discreet view)</span>
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[42px] px-5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-2 hover:opacity-85 transition-opacity"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export backup (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[42px] px-5 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-2 hover:opacity-85 transition-opacity"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Restore backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleRestoreFile(e)}
          />

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="min-h-[42px] px-5 rounded-full border border-rose-300 dark:border-rose-700/70 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors sm:ml-auto"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete all data</span>
          </button>
        </div>
      </section>

      <ModalShell
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete all personal data?"
        subtitle="This permanently removes your cycles, symptoms, check-ins, journal entries, and settings."
      >
        <div className="space-y-5">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Consider downloading a JSON backup first if you might want to keep a personal copy. Once deleted, records cannot be recovered.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={async () => {
                setConfirmDeleteOpen(false);
                await deleteAllData();
              }}
              className="flex-1 min-h-[44px] rounded-full bg-rose-700 text-white text-sm font-medium hover:bg-rose-800 transition-colors"
            >
              Yes, delete everything
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="min-h-[44px] px-6 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
