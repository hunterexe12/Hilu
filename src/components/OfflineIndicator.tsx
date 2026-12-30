import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 px-4 py-2 rounded-full bg-amber-600 text-white text-xs font-medium shadow-lg flex items-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Offline — using saved records</span>
    </div>
  );
}
