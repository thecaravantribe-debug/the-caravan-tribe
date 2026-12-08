import type { CapacitorConfig } from '@capacitor/cli';

// The Android app wraps the same web build (web/dist) as the website.
const config: CapacitorConfig = {
  appId: 'com.rawexpeditions.caravantribe',
  appName: 'Caravan Tribe',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F1E7',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      launchAutoHide: true,
      backgroundColor: '#F6F1E7',
      showSpinner: false,
    },
    // Capacitor 9 default: the app draws edge to edge and the CSS uses env(safe-area-inset-*).
    SystemBars: { insetsHandling: 'native' },
  },
};

export default config;
