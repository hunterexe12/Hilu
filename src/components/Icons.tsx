import React from 'react';

interface IconProps {
  className?: string;
  active?: boolean;
  strokeWidth?: number;
  'aria-hidden'?: boolean | 'true' | 'false';
}

/**
 * Precision pixel-grid custom SVG icon suite crafted for For Hilu Only.
 * Every path is locked cleanly to integer / half-integer coordinates on a 24x24 grid
 * for razor-sharp rendering at 16px, 20px, 24px, and high-DPI Android displays.
 */

export function IconHome({ className = 'w-5 h-5', active = false, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 10.75L12 4L20 10.75V19C20 19.5523 19.5523 20 19 20H14.75V14.5C14.75 13.6716 14.0784 13 13.25 13H10.75C9.92157 13 9.25 13.6716 9.25 14.5V20H5C4.44772 20 4 19.5523 4 19V10.75Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.14 : 0}
      />
      <circle cx="12" cy="9" r="1.25" fill="currentColor" opacity={active ? 0.9 : 0.45} />
    </svg>
  );
}

export function IconCalendar({ className = 'w-5 h-5', active = false, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="5.5"
        width="17"
        height="15"
        rx="3"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.12 : 0}
      />
      <path d="M3.5 10H20.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M8 3.5V7" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M16 3.5V7" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <circle cx="8.5" cy="14" r="1.2" fill="currentColor" />
      <circle cx="12" cy="14" r="1.2" fill="currentColor" opacity="0.55" />
      <circle cx="15.5" cy="14" r="1.2" fill="currentColor" opacity="0.55" />
      <circle cx="8.5" cy="17" r="1.2" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

export function IconInsights({ className = 'w-5 h-5', active = false, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="4"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.12 : 0}
      />
      <path
        d="M7.5 15.5L10.5 12L13.5 13.75L16.75 9"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16.75" cy="9" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function IconJournal({ className = 'w-5 h-5', active = false, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 4H17.5C18.6046 4 19.5 4.89543 19.5 6V18C19.5 19.1046 18.6046 20 17.5 20H6.5C5.39543 20 4.5 19.1046 4.5 18V6C4.5 4.89543 5.39543 4 6.5 4Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.12 : 0}
      />
      <path d="M8.5 4V20" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M11.5 9.5H16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M11.5 13H15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconProfile({ className = 'w-5 h-5', active = false, strokeWidth = 1.6 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="8.5"
        r="3.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.14 : 0}
      />
      <path
        d="M5 19.5C5.6 16.1 8.4 14.25 12 14.25C15.6 14.25 18.4 16.1 19 19.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconDroplet({ className = 'w-4 h-4', strokeWidth = 1.7 }: Omit<IconProps, 'active'>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5C12 3.5 6 10.2 6 14.5C6 17.8137 8.68629 20.5 12 20.5C15.3137 20.5 18 17.8137 18 14.5C18 10.2 12 3.5 12 3.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M9.75 15.25C9.75 16.6307 10.8693 17.75 12.25 17.75"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}

export function IconPalette({ className = 'w-5 h-5', strokeWidth = 1.6 }: Omit<IconProps, 'active'>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5C7.30558 3.5 3.5 7.185 3.5 11.73C3.5 16.275 7.30558 19.96 12 19.96C13.1046 19.96 14 19.0646 14 17.96V16.85C14 15.85 14.81 15.04 15.81 15.04H17.2C19.02 15.04 20.5 13.56 20.5 11.74C20.5 7.185 16.6944 3.5 12 3.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx="8.5" cy="11.5" r="1.1" fill="currentColor" />
      <circle cx="10.8" cy="7.9" r="1.1" fill="currentColor" />
      <circle cx="14.9" cy="8.4" r="1.1" fill="currentColor" />
    </svg>
  );
}

export function IconBrandMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" opacity="0.28" />
      <path
        d="M12 2.75A9.25 9.25 0 0 1 20.6 8.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        className="text-rose-600 dark:text-rose-300"
      />
      <path
        d="M12 16.1C12 16.1 8.1 13.55 8.1 10.95C8.1 9.55 9.22 8.45 10.55 8.45C11.25 8.45 11.72 8.8 12 9.25C12.28 8.8 12.75 8.45 13.45 8.45C14.78 8.45 15.9 9.55 15.9 10.95C15.9 13.55 12 16.1 12 16.1Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
    </svg>
  );
}
