import type { NotificationPreferences } from '../types';

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function getReminderCopy(
  kind: 'morning' | 'evening' | 'periodApproaching' | 'hydration' | 'selfCare',
  name: string,
  discreet: boolean
): { title: string; body: string } {
  if (discreet) {
    if (kind === 'morning') {
      return {
        title: `Good morning, ${name}`,
        body: 'Your gentle morning note is waiting for you.',
      };
    }
    if (kind === 'evening') {
      return {
        title: `Good evening, ${name}`,
        body: 'Take a quiet moment to unwind and check in.',
      };
    }
    if (kind === 'periodApproaching') {
      return {
        title: 'A gentle reminder',
        body: 'An upcoming wellness window is approaching soon.',
      };
    }
    if (kind === 'hydration') {
      return {
        title: 'Hydration pause',
        body: 'A quick glass of water can make the afternoon softer.',
      };
    }
    return {
      title: 'Care reminder',
      body: 'Take a slow breath and care for yourself today.',
    };
  }

  if (kind === 'morning') {
    return {
      title: `Good morning, ${name} ♡`,
      body: 'How did you sleep? How are you feeling today?',
    };
  }
  if (kind === 'evening') {
    return {
      title: `Hey ${name} ♡`,
      body: "Before you end your day, let's check in with you.",
    };
  }
  if (kind === 'periodApproaching') {
    return {
      title: 'Your next period is approaching',
      body: 'It might be a comforting time to prepare and rest lightly.',
    };
  }
  if (kind === 'hydration') {
    return {
      title: 'Hydration reminder',
      body: 'Don’t forget to sip some water today.',
    };
  }
  return {
    title: 'Self-care moment',
    body: 'A little reminder that taking care of yourself matters.',
  };
}

export function sendDiscreetNotificationIfAllowed(
  prefs: NotificationPreferences,
  kind: 'morning' | 'evening' | 'periodApproaching' | 'hydration' | 'selfCare',
  name: string
): boolean {
  if (!prefs.enabled) return false;
  if (getBrowserNotificationPermission() !== 'granted') return false;
  const copy = getReminderCopy(kind, name, prefs.discreetLockScreen);
  try {
    new Notification(copy.title, {
      body: copy.body,
      silent: false,
    });
    return true;
  } catch {
    return false;
  }
}
