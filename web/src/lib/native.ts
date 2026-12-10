// Native glue for the Android app (Capacitor). Does nothing in a normal browser.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { setNativeHaptics } from './prefs';

export const isNative = Capacitor.isNativePlatform();
export const APK_URL = 'https://github.com/thecaravantribe-debug/the-caravan-tribe/releases/latest/download/caravan-tribe.apk';
export const isAndroidBrowser = !isNative && /Android/i.test(navigator.userAgent);
// iPhone/iPad in a browser, not already opened from the home screen
export const isIosBrowser = !isNative && /iPhone|iPad|iPod/i.test(navigator.userAgent) && !(navigator as any).standalone;

export function initNative() {
  if (!isNative) return;
  document.documentElement.classList.add('native');

  // Android back button: close an open sheet, else go back, else leave the app from Home.
  App.addListener('backButton', () => {
    if (document.querySelector('.sheet-wrap')) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return; }
    const atHome = !location.hash || location.hash === '#/' || location.hash === '#';
    if (atHome) App.exitApp(); else history.back();
  });

  // Status bar icons: light over the dark home picture and in the dark theme, dark otherwise.
  let dark = document.documentElement.dataset.theme === 'night';
  let overHero = false;
  const paint = () => { SystemBars.setStyle({ style: dark || overHero ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}); };
  window.addEventListener('tct-theme', e => { dark = (e as CustomEvent).detail === 'night'; paint(); });
  window.addEventListener('tct-hero', e => { overHero = !!(e as CustomEvent).detail; paint(); });
  paint();

  setNativeHaptics(kind => {
    if (kind === 'tap') Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    else Haptics.notification({ type: kind === 'success' ? NotificationType.Success : NotificationType.Warning }).catch(() => {});
  });
}
