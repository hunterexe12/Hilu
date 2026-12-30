import { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { BRAND_IMAGES } from '../types';
import { useWellness } from '../context/WellnessContext';
import { PWAInstallButton } from './PWAInstallButton';
import { IconBrandMark } from './Icons';

export function WelcomeGate() {
  const { signInGoogle, enterLocalMode, errorBanner, clearError } = useWellness();
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    clearError();
    try {
      await signInGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] flex flex-col lg:grid lg:grid-cols-12">
      {/* Left editorial photography panel */}
      <div className="relative lg:col-span-7 min-h-[320px] lg:min-h-screen overflow-hidden bg-plum-900">
        <img
          src={BRAND_IMAGES.heroSanctuary}
          alt="Soft dried lavender stems, dusty rose silk ribbon, and warm cream ceramic tea cup in morning light"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-plum-950/85 via-plum-950/35 to-plum-950/15" />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 sm:p-12 lg:p-16 text-white">
          <div className="flex items-center gap-2.5">
            <IconBrandMark className="w-7 h-7 text-white" />
            <span className="font-display text-2xl tracking-tight text-white/95">
              For Hilu Only ♡
            </span>
          </div>

          <div className="max-w-lg mt-24 lg:mt-0">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.08] tracking-tight text-white mb-5">
              A little space dedicated to you.
            </h1>
            <p className="text-sm sm:text-base text-rose-100/90 leading-relaxed max-w-md">
              Understand your rhythm gently over time with thoughtful daily check-ins, private reflections, and cycle predictions that adapt strictly to your real history.
            </p>
          </div>
        </div>
      </div>

      {/* Right private entry panel */}
      <main className="lg:col-span-5 flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14 bg-[var(--surface-canvas)]">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8">
            <p className="text-xs font-medium text-rose-600 dark:text-rose-300 mb-2">
              Private wellness sanctuary
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[var(--text-primary)] mb-3">
              Welcome back, Hilu
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Your menstrual records, moods, check-ins, and journal belong solely to you. Sign in to keep everything encrypted and synced across your devices.
            </p>
          </div>

          {errorBanner && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 leading-relaxed"
            >
              {errorBanner}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:hover:bg-rose-300 text-white dark:text-plum-950 text-sm font-medium transition-colors flex items-center justify-center gap-3 disabled:opacity-60"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{signingIn ? 'Opening secure sign-in…' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={enterLocalMode}
              className="w-full min-h-[46px] px-6 py-2.5 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--surface-subtle)] transition-colors"
            >
              Continue privately on this device
            </button>

            <div className="pt-1 flex justify-center">
              <PWAInstallButton variant="subtle" label="Install on your Android phone" alwaysShowGuideTrigger />
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--surface-border)] space-y-3 text-xs text-[var(--text-muted)]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-sage-600 dark:text-sage-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                Protected by strict owner-only database rules and discreet lock-screen reminders. Never shared or sold.
              </p>
            </div>
            <p className="leading-relaxed">
              Cycle estimates are reflections of your logged data, not medical diagnoses or contraception.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
