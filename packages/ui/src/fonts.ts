import { Platform } from 'react-native';

export const googleFontsHref =
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=Syne:wght@700;800&display=swap';

/** Loads Syne and Plus Jakarta Sans and publishes the display/body CSS variables on web. */
export function installWebFonts(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  root.style.setProperty('--font-display', "'Syne', sans-serif");
  root.style.setProperty('--font-body', "'Plus Jakarta Sans', sans-serif");

  if (!document.getElementById('drop-font-preconnect-google')) {
    const google = document.createElement('link');
    google.id = 'drop-font-preconnect-google';
    google.rel = 'preconnect';
    google.href = 'https://fonts.googleapis.com';
    document.head.append(google);
  }

  if (!document.getElementById('drop-font-preconnect-gstatic')) {
    const gstatic = document.createElement('link');
    gstatic.id = 'drop-font-preconnect-gstatic';
    gstatic.rel = 'preconnect';
    gstatic.href = 'https://fonts.gstatic.com';
    gstatic.crossOrigin = 'anonymous';
    document.head.append(gstatic);
  }

  if (!document.getElementById('drop-google-fonts')) {
    const sheet = document.createElement('link');
    sheet.id = 'drop-google-fonts';
    sheet.rel = 'stylesheet';
    sheet.href = googleFontsHref;
    document.head.append(sheet);
  }

  if (document.body) {
    document.body.style.fontFamily = 'var(--font-body)';
  }
}
