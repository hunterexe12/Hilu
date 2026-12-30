import {
  BRAND_IMAGES,
  type AccentPalette,
  type CardStyle,
  type WallpaperId,
  type WallpaperOverlay,
} from '../types';

export const CUSTOM_WALLPAPER_KEY = 'for-hilu-only-custom-wallpaper-v1';

export interface WallpaperPreset {
  id: Exclude<WallpaperId, 'custom'>;
  label: string;
  kind: 'none' | 'image' | 'gradient';
  imageUrl?: string;
  lightGradient?: string;
  darkGradient?: string;
  previewStyle?: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'none',
    label: 'Clean canvas',
    kind: 'none',
    previewStyle:
      'linear-gradient(135deg, #faf7f5 0%, #f1e9e5 100%)',
  },
  {
    id: 'botanical',
    label: 'Botanical',
    kind: 'image',
    imageUrl: BRAND_IMAGES.heroSanctuary,
  },
  {
    id: 'morning',
    label: 'Morning light',
    kind: 'image',
    imageUrl: BRAND_IMAGES.morningLight,
  },
  {
    id: 'evening',
    label: 'Evening calm',
    kind: 'image',
    imageUrl: BRAND_IMAGES.eveningCalm,
  },
  {
    id: 'journal',
    label: 'Linen pages',
    kind: 'image',
    imageUrl: BRAND_IMAGES.journalCover,
  },
  {
    id: 'lavender-mist',
    label: 'Lavender mist',
    kind: 'gradient',
    lightGradient:
      'radial-gradient(at 15% 15%, #ece7f6 0%, transparent 55%), radial-gradient(at 85% 20%, #f7e6ec 0%, transparent 52%), radial-gradient(at 50% 88%, #e4eef2 0%, #faf7f5 70%)',
    darkGradient:
      'radial-gradient(at 15% 15%, #2f2642 0%, transparent 55%), radial-gradient(at 85% 20%, #3a222d 0%, transparent 52%), radial-gradient(at 50% 88%, #1e2730 0%, #161016 72%)',
    previewStyle:
      'radial-gradient(at 20% 20%, #dcd2ee 0%, transparent 55%), radial-gradient(at 85% 25%, #f0d2dc 0%, transparent 55%), linear-gradient(160deg, #f3eef9 0%, #e7eef2 100%)',
  },
  {
    id: 'rose-silk',
    label: 'Rose silk',
    kind: 'gradient',
    lightGradient:
      'radial-gradient(at 20% 10%, #f7e2e7 0%, transparent 54%), radial-gradient(at 80% 30%, #f8efe6 0%, transparent 52%), radial-gradient(at 45% 90%, #eee2ec 0%, #faf7f5 70%)',
    darkGradient:
      'radial-gradient(at 20% 10%, #44232d 0%, transparent 54%), radial-gradient(at 80% 30%, #382522 0%, transparent 52%), radial-gradient(at 45% 90%, #2c1d2b 0%, #161016 72%)',
    previewStyle:
      'radial-gradient(at 20% 15%, #ecc7d0 0%, transparent 55%), radial-gradient(at 80% 35%, #f1dfd0 0%, transparent 55%), linear-gradient(160deg, #f9edf0 0%, #e9dae7 100%)',
  },
  {
    id: 'warm-dusk',
    label: 'Warm dusk',
    kind: 'gradient',
    lightGradient:
      'radial-gradient(at 15% 20%, #f5e6d8 0%, transparent 55%), radial-gradient(at 82% 18%, #e8e0f0 0%, transparent 52%), radial-gradient(at 55% 85%, #e3ede8 0%, #faf7f5 70%)',
    darkGradient:
      'radial-gradient(at 15% 20%, #3a2a20 0%, transparent 55%), radial-gradient(at 82% 18%, #2a2138 0%, transparent 52%), radial-gradient(at 55% 85%, #1c2924 0%, #161016 72%)',
    previewStyle:
      'radial-gradient(at 20% 20%, #ebd2bc 0%, transparent 55%), radial-gradient(at 80% 25%, #d6cae6 0%, transparent 55%), linear-gradient(160deg, #f6ece3 0%, #dce8e2 100%)',
  },
];

export const ACCENT_PALETTES: {
  id: AccentPalette;
  label: string;
  swatchLight: string;
  swatchDark: string;
  description: string;
}[] = [
  {
    id: 'plum',
    label: 'Deep plum',
    swatchLight: '#4c334a',
    swatchDark: '#d196a3',
    description: 'Signature velvet tone',
  },
  {
    id: 'lavender',
    label: 'Soft lavender',
    swatchLight: '#6c5d91',
    swatchDark: '#c0b5dc',
    description: 'Calm botanical violet',
  },
  {
    id: 'blush',
    label: 'Dusty rose',
    swatchLight: '#9e5365',
    swatchDark: '#e0a5b3',
    description: 'Warm blush warmth',
  },
  {
    id: 'sage',
    label: 'Quiet sage',
    swatchLight: '#4e6c5e',
    swatchDark: '#a8c6b7',
    description: 'Restful herbal green',
  },
];

export const CARD_STYLE_OPTIONS: { id: CardStyle; label: string; detail: string }[] = [
  { id: 'solid', label: 'Solid cream', detail: 'Crisp opaque cards' },
  { id: 'glass', label: 'Frosted glass', detail: 'Soft blurred translucency' },
];

export const OVERLAY_OPTIONS: { id: WallpaperOverlay; label: string }[] = [
  { id: 'soft', label: 'Soft' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'deep', label: 'Calm & deep' },
];

export function sanitizeWallpaperId(val: unknown): WallpaperId {
  const valid: WallpaperId[] = [
    'none',
    'botanical',
    'morning',
    'evening',
    'journal',
    'lavender-mist',
    'rose-silk',
    'warm-dusk',
    'custom',
  ];
  return typeof val === 'string' && valid.includes(val as WallpaperId)
    ? (val as WallpaperId)
    : 'none';
}

export function sanitizeAccentPalette(val: unknown): AccentPalette {
  return val === 'lavender' || val === 'blush' || val === 'sage' ? val : 'plum';
}

export function sanitizeCardStyle(val: unknown): CardStyle {
  return val === 'glass' ? 'glass' : 'solid';
}

export function sanitizeWallpaperOverlay(val: unknown): WallpaperOverlay {
  return val === 'soft' || val === 'deep' ? val : 'balanced';
}

export function loadCustomWallpaper(): string | null {
  try {
    const val = localStorage.getItem(CUSTOM_WALLPAPER_KEY);
    if (val && val.startsWith('data:image/')) return val;
    return null;
  } catch {
    return null;
  }
}

export function saveCustomWallpaper(dataUrl: string): boolean {
  try {
    localStorage.setItem(CUSTOM_WALLPAPER_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function clearCustomWallpaper(): void {
  try {
    localStorage.removeItem(CUSTOM_WALLPAPER_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Validates and compresses a user-selected photo so it renders crisply on
 * phone and desktop viewports while staying safely under localStorage quotas.
 */
export function compressWallpaperFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a JPG, PNG, or WebP image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const maxDim = 1440;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
