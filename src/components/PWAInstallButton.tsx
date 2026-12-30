import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ModalShell } from './ModalShell';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
  label?: string;
  alwaysShowGuideTrigger?: boolean;
}

export function PWAInstallButton({
  variant = 'subtle',
  label,
  alwaysShowGuideTrigger = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonText =
    label ||
    (isInstallable
      ? 'Install app'
      : isIOS
      ? 'Add to iPhone'
      : 'Install on Android');

  const btnClasses =
    variant === 'primary'
      ? 'min-h-[44px] px-5 py-2.5 rounded-full bg-plum-700 hover:bg-plum-800 dark:bg-rose-400 dark:hover:bg-rose-300 text-white dark:text-plum-950 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0'
      : 'min-h-[42px] px-4 py-2 rounded-full bg-[var(--surface-subtle)] hover:bg-rose-100 dark:hover:bg-plum-700 text-[var(--text-primary)] text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (!isInstallable && !isIOS && !isAndroid && !alwaysShowGuideTrigger) {
    return null;
  }

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={btnClasses}>
        {isInstallable ? (
          <Download className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Smartphone className="w-4 h-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
        )}
        <span>{buttonText}</span>
      </button>

      <ModalShell
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title={isIOS ? 'Install on iPhone or iPad' : 'Install on your Android phone'}
        subtitle="Use For Hilu Only ♡ full-screen like a native app right from your home screen."
      >
        <div className="space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
          {isIOS ? (
            <ol className="list-decimal list-inside space-y-2.5 text-[var(--text-primary)]">
              <li>Open this app in <strong>Safari</strong>.</li>
              <li>Tap the <strong>Share</strong> icon in the toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> in the top corner.</li>
            </ol>
          ) : (
            <ol className="list-decimal list-inside space-y-2.5 text-[var(--text-primary)]">
              <li>Open this app link in <strong>Google Chrome</strong> on your Android phone.</li>
              <li>Tap the <strong>⋮ menu</strong> button in the top-right corner.</li>
              <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              <li>Tap <strong>Install</strong> to place the For Hilu icon on your home screen.</li>
            </ol>
          )}
          <p className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--surface-border)]">
            Once installed, it opens without the browser bar and caches the app so it feels smooth even when your connection is weak.
          </p>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full min-h-[44px] rounded-full bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950 text-sm font-medium"
          >
            Got it
          </button>
        </div>
      </ModalShell>
    </>
  );
}
